import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import * as cheerio from 'cheerio';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { SITE_CONFIG } from './src/config/siteConfig';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_IMPORT_LOGS, SEED_TAGS } from './src/data/seedCatalog';
import type { AnalyticsSummary, Book, Category, Course, ImportLog, Tag } from './src/types/models';
import { buildAmazonAffiliateUrl, buildCourseAffiliateUrl } from './src/utils/affiliate';
import { deduplicateCourses, normalizePrice, parseDurationHours, sanitizePlainText, slugify } from './src/utils/catalog';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');

interface PersistedCatalog {
  categories: Category[];
  tags: Tag[];
  courses: Course[];
  books: Book[];
  importLogs: ImportLog[];
  newsletterCount: number;
}

interface AdminCredentialStore {
  passwordHash: string;
  salt: string;
  claimedAt: string;
}

interface AnalyticsStore {
  pageViews: number;
  searches: number;
  affiliateCourseClicks: number;
  affiliateBookClicks: number;
  categoryCounts: Record<string, number>;
  searchCounts: Record<string, number>;
}

// Ephemeral in-memory session signing secret if not configured via env
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const activeSessions = new Map<string, { createdAt: number; expiresAt: number }>();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, payload: unknown) {
  ensureDataDir();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function loadCatalog(): PersistedCatalog {
  const fallback: PersistedCatalog = {
    categories: SEED_CATEGORIES,
    tags: SEED_TAGS,
    courses: SEED_COURSES,
    books: SEED_BOOKS,
    importLogs: SEED_IMPORT_LOGS,
    newsletterCount: 0,
  };
  const loaded = readJsonFile<PersistedCatalog>(CATALOG_FILE, fallback);
  if (!fs.existsSync(CATALOG_FILE)) {
    writeJsonFile(CATALOG_FILE, loaded);
  }
  return loaded;
}

function loadAnalytics(): AnalyticsStore {
  return readJsonFile<AnalyticsStore>(ANALYTICS_FILE, {
    pageViews: 0,
    searches: 0,
    affiliateCourseClicks: 0,
    affiliateBookClicks: 0,
    categoryCounts: {},
    searchCounts: {},
  });
}

let catalogState: PersistedCatalog = loadCatalog();
let analyticsState: AnalyticsStore = loadAnalytics();

// --- Security Helpers ---

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPasswordHash(password: string, expectedHash: string, salt: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function verifyEnvPassword(candidate: string, envPassword: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

function getAdminAuthMode(): { configuredViaEnv: boolean; claimed: boolean } {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    return { configuredViaEnv: true, claimed: true };
  }
  const stored = readJsonFile<AdminCredentialStore | null>(ADMIN_FILE, null);
  return { configuredViaEnv: false, claimed: Boolean(stored?.passwordHash) };
}

function issueSessionToken(): string {
  const raw = crypto.randomBytes(32).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('hex');
  const token = `${raw}.${sig}`;
  const now = Date.now();
  activeSessions.set(token, { createdAt: now, expiresAt: now + 1000 * 60 * 60 * 8 });
  return token;
}

function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const session = activeSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(parts[0]).digest('hex');
  const a = Buffer.from(parts[1], 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1];
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Autenticazione amministratore richiesta.' });
    return;
  }
  next();
}

// Sliding window rate limiter
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Troppe richieste. Attendi qualche secondo prima di riprovare.' });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

// SSRF protection for ethical URL importer
const ALLOWED_SCRAPE_HOSTS = new Set([
  'www.corsi.it',
  'corsi.it',
  'www.lezione-online.it',
  'lezione-online.it',
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
  }
  return true;
}

async function assertAllowedPublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('URL non valido.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Sono consentiti esclusivamente URL HTTPS.');
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_SCRAPE_HOSTS.has(host)) {
    throw new Error('Dominio non autorizzato: sono ammessi solo corsi.it e lezione-online.it.');
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('Indirizzo di destinazione non consentito.');
  }
  return parsed;
}

async function checkRobotsAllowed(targetUrl: URL): Promise<{ allowed: boolean; note: string }> {
  try {
    const robotsUrl = new URL('/robots.txt', targetUrl.origin);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(robotsUrl.toString(), {
      headers: { 'User-Agent': 'DigitalAcademyHubBot/1.0 (+editorial-catalog-checker)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) {
      return { allowed: true, note: 'robots.txt non trovato o non restrittivo.' };
    }
    const text = await response.text();
    const lines = text.split(/\r?\n/);
    let inWildcardAgent = false;
    for (const rawLine of lines) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;
      const lower = line.toLowerCase();
      if (lower.startsWith('user-agent:')) {
        const agent = lower.slice('user-agent:'.length).trim();
        inWildcardAgent = agent === '*';
      } else if (inWildcardAgent && lower.startsWith('disallow:')) {
        const rule = line.slice('disallow:'.length).trim();
        if (rule === '/' || (rule.length > 0 && targetUrl.pathname.startsWith(rule))) {
          return {
            allowed: false,
            note: `Percorso vietato da robots.txt (regola: Disallow: ${rule}). Usa l’importazione manuale o un feed autorizzato.`,
          };
        }
      }
    }
    return { allowed: true, note: 'Verifica robots.txt superata.' };
  } catch {
    return {
      allowed: false,
      note: 'Impossibile verificare robots.txt della fonte in questo ambiente: usa l’importazione manuale strutturata.',
    };
  }
}

// --- Zod Validation Schemas ---

const courseInputSchema = z.object({
  title: z.string().trim().min(4).max(200),
  source: z.enum(['corsi-it', 'lezione-online']),
  originalUrl: z.string().trim().url(),
  imageUrl: z.string().trim().max(500).optional().default(''),
  videoUrl: z.string().trim().max(500).nullable().optional().default(null),
  originalDescription: z.string().trim().max(3000).optional().default(''),
  rewrittenDescription: z.string().trim().min(20).max(3000),
  price: z.union([z.number(), z.string(), z.null()]).optional().default(null),
  duration: z.string().trim().max(80).nullable().optional().default(null),
  level: z.enum(['Base', 'Intermedio', 'Avanzato', 'Tutti i livelli']).nullable().optional().default(null),
  format: z
    .enum(['Video on-demand', 'Live online', 'Misto (Video + Live)', 'Testo e risorse'])
    .nullable()
    .optional()
    .default('Video on-demand'),
  language: z.enum(['Italiano', 'Inglese']).optional().default('Italiano'),
  instructor: z.string().trim().max(120).nullable().optional().default(null),
  certificate: z.boolean().nullable().optional().default(null),
  syllabus: z.array(z.string().trim().min(2).max(200)).max(25).optional().default([]),
  learningObjectives: z.array(z.string().trim().min(2).max(200)).max(15).optional().default([]),
  targetAudience: z.array(z.string().trim().min(2).max(200)).max(15).optional().default([]),
  categoryIds: z.array(z.string().trim().min(1)).min(1).max(6),
  subcategoryIds: z.array(z.string().trim()).max(10).optional().default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isRecommended: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  isDemo: z.boolean().optional().default(false),
});

const bookInputSchema = z.object({
  asin: z.string().trim().regex(/^[A-Za-z0-9]{10}$/, 'ASIN deve essere di 10 caratteri alfanumerici'),
  title: z.string().trim().min(3).max(200),
  author: z.string().trim().min(2).max(140),
  publisher: z.string().trim().max(140).nullable().optional().default(null),
  imageUrl: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().min(15).max(2000),
  categoryIds: z.array(z.string().trim().min(1)).min(1).max(5),
  publicationDate: z.string().trim().max(30).nullable().optional().default(null),
  format: z.string().trim().max(80).nullable().optional().default(null),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  isDemo: z.boolean().optional().default(false),
});

const analyticsEventSchema = z.object({
  type: z.enum(['page_view', 'search', 'affiliate_course_click', 'affiliate_book_click', 'category_view']),
  targetId: z.string().trim().max(120).optional(),
  query: z.string().trim().max(120).optional(),
  categorySlug: z.string().trim().max(120).optional(),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Inserisci un indirizzo email valido.'),
  consent: z.literal(true, {
    message: 'È necessario accettare l’informativa privacy per iscriversi.',
  }),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const generalApiLimiter = createRateLimiter(120, 60_000);
  const authLimiter = createRateLimiter(15, 60_000);
  const scrapeLimiter = createRateLimiter(10, 60_000);

  // Basic security headers (avoid X-Frame-Options because preview runs inside AI Studio iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- SEO Endpoints: robots.txt & sitemap.xml ---
  app.get('/robots.txt', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    const staticPaths = [
      '/',
      '/corsi',
      '/guide-e-manuali',
      '/come-scegliere',
      '/editoriale',
      '/preferiti',
      '/confronta',
      '/privacy',
      '/cookie-policy',
      '/termini',
      '/disclaimer-affiliazioni',
      '/contatti',
    ];
    const categoryPaths = catalogState.categories
      .filter((c) => c.isActive && c.parentId === null)
      .map((c) => `/categorie/${c.slug}`);
    const coursePaths = catalogState.courses
      .filter((c) => c.isActive)
      .map((c) => `/corsi/${c.slug}`);

    const urls = [...staticPaths, ...categoryPaths, ...coursePaths]
      .map(
        (u) =>
          `  <url>\n    <loc>${baseUrl}${u}</loc>\n    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>\n  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
      );
  });

  // --- Public API Routes ---
  app.get('/api/catalog', generalApiLimiter, (_req, res) => {
    res.json({
      categories: catalogState.categories,
      tags: catalogState.tags,
      courses: catalogState.courses.filter((c) => c.isActive),
      books: catalogState.books.filter((b) => b.isActive),
    });
  });

  app.get('/api/courses/:slug', generalApiLimiter, (req, res) => {
    const course = catalogState.courses.find((c) => c.slug === req.params.slug && c.isActive);
    if (!course) {
      res.status(404).json({ error: 'Corso non trovato o non più attivo.' });
      return;
    }
    res.json({ course });
  });

  // Resolves fresh official preview video URLs for Corsi.it courses (short-lived signed MP4 URLs cached 3h)
  const previewVideoCache = new Map<string, { mp4Url: string; posterUrl: string | null; expiresAt: number }>();

  app.get('/api/courses/:slug/preview-video', generalApiLimiter, async (req, res) => {
    const course = catalogState.courses.find((c) => c.slug === req.params.slug && c.isActive);
    if (!course || course.source !== 'corsi-it') {
      res.status(404).json({ error: 'Anteprima video non disponibile per questo corso.' });
      return;
    }

    const cached = previewVideoCache.get(course.slug);
    if (cached && Date.now() < cached.expiresAt) {
      res.json({ mp4Url: cached.mp4Url, posterUrl: cached.posterUrl });
      return;
    }

    try {
      const targetUrl = await assertAllowedPublicUrl(course.originalUrl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DigitalAcademyHub/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(404).json({ error: 'Anteprima video momentaneamente non disponibile.' });
        return;
      }

      const html = (await response.text()).slice(0, 600_000);
      const $ = cheerio.load(html);
      const mp4Url = $('#course-player').attr('data-src')?.trim() || null;
      const posterUrl = $('#course-player').attr('poster')?.trim() || course.imageUrl || null;

      if (!mp4Url || !mp4Url.startsWith('https://')) {
        res.status(404).json({ error: 'Nessun video di anteprima trovato sulla pagina ufficiale.' });
        return;
      }

      previewVideoCache.set(course.slug, {
        mp4Url,
        posterUrl,
        expiresAt: Date.now() + 1000 * 60 * 60 * 3, // 3 hours (signed URLs last 5 hours)
      });
      res.json({ mp4Url, posterUrl });
    } catch {
      res.status(502).json({ error: 'Impossibile recuperare l’anteprima video dalla fonte.' });
    }
  });

  app.post('/api/analytics/event', generalApiLimiter, (req, res) => {
    const parsed = analyticsEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Evento non valido.' });
      return;
    }
    const { type, targetId, query, categorySlug } = parsed.data;
    if (type === 'page_view') analyticsState.pageViews += 1;
    if (type === 'search') {
      analyticsState.searches += 1;
      if (query) {
        const key = query.toLowerCase();
        analyticsState.searchCounts[key] = (analyticsState.searchCounts[key] ?? 0) + 1;
      }
    }
    if (type === 'category_view' && categorySlug) {
      analyticsState.categoryCounts[categorySlug] = (analyticsState.categoryCounts[categorySlug] ?? 0) + 1;
    }
    if (type === 'affiliate_course_click') {
      analyticsState.affiliateCourseClicks += 1;
      if (targetId) {
        const found = catalogState.courses.find((c) => c.id === targetId);
        if (found) {
          found.clickCount += 1;
          writeJsonFile(CATALOG_FILE, catalogState);
        }
      }
    }
    if (type === 'affiliate_book_click') {
      analyticsState.affiliateBookClicks += 1;
      if (targetId) {
        const found = catalogState.books.find((b) => b.id === targetId);
        if (found) {
          found.clickCount += 1;
          writeJsonFile(CATALOG_FILE, catalogState);
        }
      }
    }
    writeJsonFile(ANALYTICS_FILE, analyticsState);
    res.json({ ok: true });
  });

  app.post('/api/newsletter', generalApiLimiter, (req, res) => {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Dati non validi.' });
      return;
    }
    // Privacy-first demo subscription: records aggregate confirmation without storing PII in plaintext
    catalogState.newsletterCount += 1;
    writeJsonFile(CATALOG_FILE, catalogState);
    res.json({
      ok: true,
      message: 'Richiesta registrata in modalità dimostrativa. Nessun invio commerciale verrà effettuato.',
    });
  });

  // --- Admin Auth Routes ---
  app.get('/api/admin/status', authLimiter, (req, res) => {
    const mode = getAdminAuthMode();
    const authHeader = req.headers.authorization || '';
    const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
    res.json({
      configuredViaEnv: mode.configuredViaEnv,
      claimed: mode.claimed,
      authenticated: verifySessionToken(token),
    });
  });

  app.post('/api/admin/claim', authLimiter, (req, res) => {
    const mode = getAdminAuthMode();
    if (mode.configuredViaEnv || mode.claimed) {
      res.status(409).json({ error: 'Accesso amministratore già configurato.' });
      return;
    }
    const schema = z.object({
      password: z.string().min(8, 'La password deve contenere almeno 8 caratteri.').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Password non valida.' });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.password);
    const store: AdminCredentialStore = {
      passwordHash: hash,
      salt,
      claimedAt: new Date().toISOString(),
    };
    writeJsonFile(ADMIN_FILE, store);
    const token = issueSessionToken();
    res.json({ token, claimed: true });
  });

  app.post('/api/admin/login', authLimiter, (req, res) => {
    const schema = z.object({ password: z.string().min(1).max(128) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Inserisci la password amministratore.' });
      return;
    }
    const envPass = process.env.ADMIN_PASSWORD?.trim();
    let valid = false;
    if (envPass && envPass.length > 0) {
      valid = verifyEnvPassword(parsed.data.password, envPass);
    } else {
      const stored = readJsonFile<AdminCredentialStore | null>(ADMIN_FILE, null);
      if (!stored) {
        res.status(409).json({ error: 'Configura prima la password iniziale amministratore.' });
        return;
      }
      valid = verifyPasswordHash(parsed.data.password, stored.passwordHash, stored.salt);
    }

    if (!valid) {
      res.status(401).json({ error: 'Password non corretta.' });
      return;
    }
    const token = issueSessionToken();
    res.json({ token });
  });

  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const token = (req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // --- Protected Admin Data Routes ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const topCategories = Object.entries(analyticsState.categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([slug, count]) => ({ slug, count }));
    const topSearches = Object.entries(analyticsState.searchCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([query, count]) => ({ query, count }));

    const analytics: AnalyticsSummary = {
      pageViews: analyticsState.pageViews,
      searches: analyticsState.searches,
      affiliateCourseClicks: analyticsState.affiliateCourseClicks,
      affiliateBookClicks: analyticsState.affiliateBookClicks,
      topCategories,
      topSearches,
    };

    res.json({
      courses: catalogState.courses,
      books: catalogState.books,
      categories: catalogState.categories,
      importLogs: catalogState.importLogs,
      analytics,
    });
  });

  app.post('/api/admin/courses', requireAdmin, (req, res) => {
    const parsed = courseInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Campi corso non validi.' });
      return;
    }
    const data = parsed.data;
    const affiliate = buildCourseAffiliateUrl(data.originalUrl, data.source);
    if (!affiliate.valid || !affiliate.affiliateUrl) {
      res.status(400).json({ error: affiliate.error ?? 'URL corso non conforme.' });
      return;
    }

    const now = new Date().toISOString();
    const newCourse: Course = {
      id: `course-${crypto.randomUUID().slice(0, 8)}`,
      title: sanitizePlainText(data.title),
      slug: slugify(data.title),
      source: data.source,
      sourceName: data.source === 'corsi-it' ? 'Corsi.it' : 'Lezione Online',
      originalUrl: affiliate.originalUrl,
      affiliateUrl: affiliate.affiliateUrl,
      imageUrl: data.imageUrl || '/src/assets/images/course_seo_analytics_1795772185334.jpg',
      videoUrl: data.videoUrl || null,
      originalDescription: sanitizePlainText(data.originalDescription),
      rewrittenDescription: sanitizePlainText(data.rewrittenDescription),
      price: normalizePrice(data.price),
      previousPrice: null,
      currency: 'EUR',
      duration: data.duration ? sanitizePlainText(data.duration) : null,
      durationHours: parseDurationHours(data.duration),
      level: data.level,
      format: data.format,
      language: data.language,
      instructor: data.instructor ? sanitizePlainText(data.instructor) : null,
      certificate: data.certificate,
      rating: null,
      reviewCount: null,
      syllabus: data.syllabus.map(sanitizePlainText),
      learningObjectives: data.learningObjectives.map(sanitizePlainText),
      targetAudience: data.targetAudience.map(sanitizePlainText),
      categoryIds: data.categoryIds,
      subcategoryIds: data.subcategoryIds,
      tags: data.tags.map(sanitizePlainText),
      badges: ['Nuovo'],
      isFeatured: data.isFeatured,
      isRecommended: data.isRecommended,
      isActive: data.isActive,
      isDemo: data.isDemo,
      clickCount: 0,
      lastCheckedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const beforeCount = catalogState.courses.length;
    catalogState.courses = deduplicateCourses([newCourse, ...catalogState.courses]);
    const isUpdate = catalogState.courses.length === beforeCount;
    catalogState.importLogs.unshift({
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      source: data.source,
      mode: 'manual-json',
      startedAt: now,
      completedAt: now,
      importedItems: isUpdate ? 0 : 1,
      updatedItems: isUpdate ? 1 : 0,
      skippedItems: 0,
      failedItems: 0,
      errors: [],
    });
    writeJsonFile(CATALOG_FILE, catalogState);
    res.status(201).json({ course: newCourse, updatedExisting: isUpdate });
  });

  app.patch('/api/admin/courses/:id', requireAdmin, (req, res) => {
    const idx = catalogState.courses.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Corso non trovato.' });
      return;
    }
    const patchSchema = z.object({
      rewrittenDescription: z.string().trim().min(20).max(3000).optional(),
      isActive: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
      isRecommended: z.boolean().optional(),
      price: z.union([z.number(), z.string(), z.null()]).optional(),
      duration: z.string().trim().max(80).nullable().optional(),
      level: z.enum(['Base', 'Intermedio', 'Avanzato', 'Tutti i livelli']).nullable().optional(),
    });
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Aggiornamento non valido.' });
      return;
    }

    const current = catalogState.courses[idx];
    const p = parsed.data;
    const updated: Course = {
      ...current,
      rewrittenDescription:
        p.rewrittenDescription !== undefined
          ? sanitizePlainText(p.rewrittenDescription)
          : current.rewrittenDescription,
      isActive: p.isActive ?? current.isActive,
      isFeatured: p.isFeatured ?? current.isFeatured,
      isRecommended: p.isRecommended ?? current.isRecommended,
      price: p.price !== undefined ? normalizePrice(p.price) : current.price,
      duration: p.duration !== undefined ? (p.duration ? sanitizePlainText(p.duration) : null) : current.duration,
      durationHours:
        p.duration !== undefined ? parseDurationHours(p.duration) : current.durationHours,
      level: p.level !== undefined ? p.level : current.level,
      updatedAt: new Date().toISOString(),
    };

    catalogState.courses[idx] = updated;
    writeJsonFile(CATALOG_FILE, catalogState);
    res.json({ course: updated });
  });

  app.delete('/api/admin/courses/:id', requireAdmin, (req, res) => {
    const before = catalogState.courses.length;
    catalogState.courses = catalogState.courses.filter((c) => c.id !== req.params.id);
    if (catalogState.courses.length === before) {
      res.status(404).json({ error: 'Corso non trovato.' });
      return;
    }
    writeJsonFile(CATALOG_FILE, catalogState);
    res.json({ ok: true });
  });

  app.post('/api/admin/books', requireAdmin, (req, res) => {
    const parsed = bookInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Dati libro non validi.' });
      return;
    }
    const data = parsed.data;
    const built = buildAmazonAffiliateUrl(data.asin);
    if (!built.valid || !built.affiliateUrl) {
      res.status(400).json({ error: built.error ?? 'ASIN non valido.' });
      return;
    }
    const now = new Date().toISOString();
    const newBook: Book = {
      id: `book-${crypto.randomUUID().slice(0, 8)}`,
      asin: data.asin.toUpperCase(),
      title: sanitizePlainText(data.title),
      slug: slugify(data.title),
      author: sanitizePlainText(data.author),
      publisher: data.publisher ? sanitizePlainText(data.publisher) : null,
      imageUrl: data.imageUrl || '/src/assets/images/book_digital_marketing_1795772181544.jpg',
      originalUrl: built.originalUrl,
      affiliateUrl: built.affiliateUrl,
      description: sanitizePlainText(data.description),
      categoryIds: data.categoryIds,
      publicationDate: data.publicationDate,
      format: data.format,
      price: null,
      rating: null,
      isFeatured: data.isFeatured,
      isActive: data.isActive,
      isDemo: data.isDemo,
      clickCount: 0,
      lastCheckedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    catalogState.books.unshift(newBook);
    writeJsonFile(CATALOG_FILE, catalogState);
    res.status(201).json({ book: newBook });
  });

  // --- Ethical Server-Side URL Inspector (Cheerio + robots.txt + SSRF Guard) ---
  app.post('/api/admin/import/inspect', requireAdmin, scrapeLimiter, async (req, res) => {
    const schema = z.object({
      url: z.string().trim().url(),
      source: z.enum(['corsi-it', 'lezione-online']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Inserisci un URL HTTPS valido e seleziona la piattaforma.' });
      return;
    }

    const startedAt = new Date().toISOString();
    const affiliate = buildCourseAffiliateUrl(parsed.data.url, parsed.data.source);
    if (!affiliate.valid || !affiliate.affiliateUrl) {
      res.status(400).json({ error: affiliate.error ?? 'URL non conforme alle regole della piattaforma.' });
      return;
    }

    try {
      const targetUrl = await assertAllowedPublicUrl(affiliate.originalUrl);
      const robots = await checkRobotsAllowed(targetUrl);
      if (!robots.allowed) {
        catalogState.importLogs.unshift({
          id: `log-${crypto.randomUUID().slice(0, 8)}`,
          source: parsed.data.source,
          mode: 'single-url',
          startedAt,
          completedAt: new Date().toISOString(),
          importedItems: 0,
          updatedItems: 0,
          skippedItems: 1,
          failedItems: 0,
          errors: [robots.note],
        });
        writeJsonFile(CATALOG_FILE, catalogState);
        res.status(403).json({
          error: robots.note,
          robotsAllowed: false,
          fallbackAffiliateUrl: affiliate.affiliateUrl,
        });
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent': 'DigitalAcademyHubBot/1.0 (+editorial-catalog-checker)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const msg = `La fonte ha risposto con stato HTTP ${response.status}. Usa l’importazione manuale se la pagina richiede accesso diretto.`;
        catalogState.importLogs.unshift({
          id: `log-${crypto.randomUUID().slice(0, 8)}`,
          source: parsed.data.source,
          mode: 'single-url',
          startedAt,
          completedAt: new Date().toISOString(),
          importedItems: 0,
          updatedItems: 0,
          skippedItems: 0,
          failedItems: 1,
          errors: [msg],
        });
        writeJsonFile(CATALOG_FILE, catalogState);
        res.status(502).json({ error: msg, fallbackAffiliateUrl: affiliate.affiliateUrl });
        return;
      }

      const html = (await response.text()).slice(0, 500_000);
      const $ = cheerio.load(html);
      const rawTitle =
        $('h1').first().text().trim() ||
        $('meta[property="og:title"]').attr('content')?.trim() ||
        $('title').text().trim();
      const rawDesc =
        $('meta[name="description"]').attr('content')?.trim() ||
        $('meta[property="og:description"]').attr('content')?.trim() ||
        '';

      const extracted = {
        title: sanitizePlainText(rawTitle),
        originalDescription: sanitizePlainText(rawDesc),
        originalUrl: affiliate.originalUrl,
        affiliateUrl: affiliate.affiliateUrl,
        source: parsed.data.source,
        robotsNote: robots.note,
      };

      catalogState.importLogs.unshift({
        id: `log-${crypto.randomUUID().slice(0, 8)}`,
        source: parsed.data.source,
        mode: 'single-url',
        startedAt,
        completedAt: new Date().toISOString(),
        importedItems: 0,
        updatedItems: 0,
        skippedItems: 0,
        failedItems: 0,
        errors: [],
      });
      writeJsonFile(CATALOG_FILE, catalogState);
      res.json({ extracted });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossibile leggere la pagina remota. Procedi con l’importazione manuale strutturata.';
      catalogState.importLogs.unshift({
        id: `log-${crypto.randomUUID().slice(0, 8)}`,
        source: parsed.data.source,
        mode: 'single-url',
        startedAt,
        completedAt: new Date().toISOString(),
        importedItems: 0,
        updatedItems: 0,
        skippedItems: 0,
        failedItems: 1,
        errors: [msg],
      });
      writeJsonFile(CATALOG_FILE, catalogState);
      res.status(400).json({ error: msg, fallbackAffiliateUrl: affiliate.affiliateUrl });
    }
  });

  // --- Link Integrity Audit (checks affiliate formatting across all stored courses & books) ---
  app.post('/api/admin/audit-links', requireAdmin, (_req, res) => {
    const startedAt = new Date().toISOString();
    const issues: string[] = [];
    let checked = 0;

    for (const c of catalogState.courses) {
      checked += 1;
      const check = buildCourseAffiliateUrl(c.originalUrl, c.source);
      if (!check.valid || check.affiliateUrl !== c.affiliateUrl) {
        issues.push(`Corso "${c.title}": ${check.error ?? 'URL affiliato non allineato.'}`);
      }
    }
    for (const b of catalogState.books) {
      checked += 1;
      const check = buildAmazonAffiliateUrl(b.asin, b.originalUrl);
      if (!check.valid || check.affiliateUrl !== b.affiliateUrl) {
        issues.push(`Libro "${b.title}": ${check.error ?? 'URL Amazon non allineato.'}`);
      }
    }

    const log: ImportLog = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      source: 'manual-json',
      mode: 'link-check',
      startedAt,
      completedAt: new Date().toISOString(),
      importedItems: 0,
      updatedItems: checked,
      skippedItems: 0,
      failedItems: issues.length,
      errors: issues,
    };
    catalogState.importLogs.unshift(log);
    writeJsonFile(CATALOG_FILE, catalogState);
    res.json({ checked, issues, log });
  });

  // --- Frontend Serving (Vite Middleware in dev, static dist in production) ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${SITE_CONFIG.name} server attivo su http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Errore avvio server:', err);
  process.exit(1);
});
