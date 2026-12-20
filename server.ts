import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dns from 'dns/promises';
import * as cheerio from 'cheerio';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { SITE_CONFIG } from './src/config/siteConfig';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_IMPORT_LOGS, SEED_TAGS } from './src/data/seedCatalog';
import type {
  AnalyticsSummary,
  Book,
  Category,
  Course,
  CourseSource,
  ImportLog,
  NewsletterAdminOverview,
  NewsletterDigestConfig,
  NewsletterDigestRun,
  NewsletterSubscriber,
  Tag,
  WeeklySyncConfig,
  WeeklySyncStatus,
  WeeklySyncSummary,
} from './src/types/models';
import {
  buildAmazonAffiliateUrl,
  buildCourseAffiliateUrl,
  getSafeVideoMedia,
  isSafeExternalHref,
} from './src/utils/affiliate';
import { deduplicateCourses, normalizePrice, parseDurationHours, sanitizePlainText, slugify } from './src/utils/catalog';
import {
  ALLOWED_DIGITAL_MARKETING_TOPICS,
  buildPersuasiveItalianDescription,
  computeNextWeeklyRun,
  DEFAULT_WEEKLY_SYNC_CONFIG,
  evaluateDigitalMarketingRelevance,
  extractCourseMetadataFromHtml,
  isWeeklySyncDue,
  sanitizeWeeklySyncSources,
} from './src/utils/courseDiscovery';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildRssFeedXml,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolveRouteSeo,
} from './src/utils/seoEngine';
import {
  isForbiddenObjectKey,
  isPrivateOrReservedIp,
  isSafeImageUrl,
  sanitizeOriginHeader,
} from './src/utils/serverSecurity';
import {
  buildMonthlyDigestEmail,
  buildSubscriptionAlertEmail,
  computeNextMonthlyRun,
  isMonthlyDigestDue,
  normalizeSubscriberEmail,
  selectRecentNewsletterItems,
} from './src/utils/newsletter';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');
const SCHEDULER_FILE = path.join(DATA_DIR, 'scheduler.json');
const NEWSLETTER_FILE = path.join(DATA_DIR, 'newsletter.json');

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

const PUBLIC_SITEMAP_FILE = path.resolve(process.cwd(), 'public/sitemap.xml');
const PUBLIC_RSS_FILE = path.resolve(process.cwd(), 'public/rss.xml');
const CANONICAL_SITEMAP_ORIGIN = 'https://corsidigitalmarketing.com';

function writePublicFileIfChanged(targetPath: string, content: string) {
  const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf-8') : null;
  if (existing !== content) {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.tmp`;
    fs.writeFileSync(tmpPath, content, 'utf-8');
    fs.renameSync(tmpPath, targetPath);
  }
}

function syncPublicSitemapFile(catalog: PersistedCatalog) {
  try {
    writePublicFileIfChanged(
      PUBLIC_SITEMAP_FILE,
      buildSitemapXml(CANONICAL_SITEMAP_ORIGIN, catalog)
    );
    writePublicFileIfChanged(
      PUBLIC_RSS_FILE,
      buildRssFeedXml(CANONICAL_SITEMAP_ORIGIN, catalog)
    );
  } catch {
    // Non-blocking: live /sitemap.xml and /rss.xml endpoints always serve dynamic XML directly
  }
}

function writeJsonFile(filePath: string, payload: unknown, mode?: number) {
  ensureDataDir();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(
    tmpPath,
    JSON.stringify(payload, null, 2),
    mode !== undefined ? { encoding: 'utf-8', mode } : 'utf-8'
  );
  if (mode !== undefined) {
    fs.chmodSync(tmpPath, mode);
  }
  fs.renameSync(tmpPath, filePath);
  if (filePath === CATALOG_FILE && payload && typeof payload === 'object' && 'courses' in payload) {
    syncPublicSitemapFile(payload as PersistedCatalog);
  }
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
  let dirty = !fs.existsSync(CATALOG_FILE);

  // Merge any newly added SEED_CATEGORIES (matched by ID or slug) into existing catalog.json
  const existingCatIds = new Set(loaded.categories.map((c) => c.id));
  const existingCatSlugs = new Set(loaded.categories.map((c) => c.slug.toLowerCase()));
  const missingSeedCategories = SEED_CATEGORIES.filter(
    (seedCat) => !existingCatIds.has(seedCat.id) && !existingCatSlugs.has(seedCat.slug.toLowerCase())
  );
  if (missingSeedCategories.length > 0) {
    loaded.categories = [...loaded.categories, ...missingSeedCategories].sort((a, b) => a.order - b.order);
    dirty = true;
  }

  // Merge any newly added SEED_TAGS (matched by ID or slug) into existing catalog.json
  const existingTagIds = new Set(loaded.tags.map((t) => t.id));
  const existingTagSlugs = new Set(loaded.tags.map((t) => t.slug.toLowerCase()));
  const missingSeedTags = SEED_TAGS.filter(
    (seedTag) => !existingTagIds.has(seedTag.id) && !existingTagSlugs.has(seedTag.slug.toLowerCase())
  );
  if (missingSeedTags.length > 0) {
    loaded.tags = [...loaded.tags, ...missingSeedTags];
    dirty = true;
  }

  // Merge any newly curated SEED_BOOKS (matched by ASIN or ID) into existing catalog.json
  // without touching existing courses (including weekly-synced courses).
  const existingAsins = new Set(loaded.books.map((b) => b.asin.toUpperCase()));
  const existingIds = new Set(loaded.books.map((b) => b.id));
  const missingSeedBooks = SEED_BOOKS.filter(
    (seedBook) => !existingAsins.has(seedBook.asin.toUpperCase()) && !existingIds.has(seedBook.id)
  );
  if (missingSeedBooks.length > 0) {
    loaded.books = [...loaded.books, ...missingSeedBooks];
    const seedAmazonLog = SEED_IMPORT_LOGS.find((l) => l.id === 'log-import-amazon-it-01');
    if (seedAmazonLog) {
      const idx = loaded.importLogs.findIndex((l) => l.id === 'log-import-amazon-it-01');
      if (idx >= 0) {
        loaded.importLogs[idx] = { ...seedAmazonLog };
      } else {
        loaded.importLogs.push({ ...seedAmazonLog });
      }
    }
    dirty = true;
  }

  // Merge any newly curated SEED_COURSES (e.g. Udemy batch) matched by ID or slug
  // while preserving all existing courses (including weekly-synced courses).
  const existingCourseIds = new Set(loaded.courses.map((c) => c.id));
  const existingCourseSlugs = new Set(loaded.courses.map((c) => c.slug.toLowerCase()));
  const missingSeedCourses = SEED_COURSES.filter(
    (seedCourse) =>
      !existingCourseIds.has(seedCourse.id) &&
      !existingCourseSlugs.has(seedCourse.slug.toLowerCase())
  );
  if (missingSeedCourses.length > 0) {
    loaded.courses = [...loaded.courses, ...missingSeedCourses];
    const seedUdemyLog = SEED_IMPORT_LOGS.find((l) => l.id === 'log-import-udemy-01');
    if (seedUdemyLog) {
      const idx = loaded.importLogs.findIndex((l) => l.id === 'log-import-udemy-01');
      if (idx >= 0) {
        loaded.importLogs[idx] = { ...seedUdemyLog };
      } else {
        loaded.importLogs.push({ ...seedUdemyLog });
      }
    }
    dirty = true;
  }

  // Normalize any legacy brand references or local .jpg asset paths in persisted courses
  for (const course of loaded.courses) {
    if (course.editorialNote && course.editorialNote.includes('Digital Academy Hub')) {
      course.editorialNote = course.editorialNote.replace(/Digital Academy Hub/g, SITE_CONFIG.name);
      dirty = true;
    }
    if (course.imageUrl && /^\/src\/assets\/images\/.+\.jpg$/i.test(course.imageUrl)) {
      course.imageUrl = course.imageUrl.replace(/\.jpg$/i, '.webp');
      dirty = true;
    }
  }

  if (dirty) {
    writeJsonFile(CATALOG_FILE, loaded);
  } else {
    syncPublicSitemapFile(loaded);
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

interface PersistedSchedulerState {
  config: WeeklySyncConfig;
  lastRunAt: string | null;
  lastSummary: WeeklySyncSummary | null;
}

function loadSchedulerState(): PersistedSchedulerState {
  const nowIso = new Date().toISOString();
  const fallback: PersistedSchedulerState = {
    config: { ...DEFAULT_WEEKLY_SYNC_CONFIG },
    lastRunAt: nowIso,
    lastSummary: null,
  };
  const loaded = readJsonFile<PersistedSchedulerState>(SCHEDULER_FILE, fallback);
  loaded.config = {
    ...DEFAULT_WEEKLY_SYNC_CONFIG,
    ...loaded.config,
    sources: sanitizeWeeklySyncSources(loaded.config?.sources),
  };
  if (!fs.existsSync(SCHEDULER_FILE)) {
    writeJsonFile(SCHEDULER_FILE, loaded);
  }
  return loaded;
}

interface StoredNewsletterSubscriber extends NewsletterSubscriber {
  unsubscribeToken: string;
}

interface PersistedNewsletterState {
  subscribers: StoredNewsletterSubscriber[];
  config: NewsletterDigestConfig;
  lastRunAt: string | null;
  recentRuns: NewsletterDigestRun[];
}

const DEFAULT_NEWSLETTER_CONFIG: NewsletterDigestConfig = {
  enabled: true,
  intervalDays: SITE_CONFIG.newsletter.digestIntervalDays,
  windowDays: SITE_CONFIG.newsletter.recencyWindowDays,
};

function loadNewsletterState(): PersistedNewsletterState {
  const nowIso = new Date().toISOString();
  const fallback: PersistedNewsletterState = {
    subscribers: [],
    config: { ...DEFAULT_NEWSLETTER_CONFIG },
    lastRunAt: nowIso,
    recentRuns: [],
  };
  const loaded = readJsonFile<PersistedNewsletterState>(NEWSLETTER_FILE, fallback);
  const normalized: PersistedNewsletterState = {
    subscribers: Array.isArray(loaded.subscribers) ? loaded.subscribers : [],
    config: {
      ...DEFAULT_NEWSLETTER_CONFIG,
      ...(loaded.config ?? {}),
    },
    lastRunAt: loaded.lastRunAt ?? nowIso,
    recentRuns: Array.isArray(loaded.recentRuns) ? loaded.recentRuns.slice(0, 25) : [],
  };
  if (!fs.existsSync(NEWSLETTER_FILE)) {
    writeJsonFile(NEWSLETTER_FILE, normalized, 0o600);
  }
  return normalized;
}

let catalogState: PersistedCatalog = loadCatalog();
let analyticsState: AnalyticsStore = loadAnalytics();
let schedulerState: PersistedSchedulerState = loadSchedulerState();
let newsletterState: PersistedNewsletterState = loadNewsletterState();
let isWeeklySyncRunning = false;
let isNewsletterDigestRunning = false;

function getNewsletterAlertRecipient(): string {
  const envEmail = normalizeSubscriberEmail(process.env.NEWSLETTER_ALERT_EMAIL ?? '');
  return envEmail ?? SITE_CONFIG.newsletter.alertRecipient;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function createSmtpTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function getSmtpFromAddress(): string {
  const from = process.env.SMTP_FROM?.trim();
  if (from && !/[\r\n]/.test(from)) return from;
  const user = process.env.SMTP_USER?.trim();
  if (user && !/[\r\n]/.test(user)) return `${SITE_CONFIG.name} <${user}>`;
  return `${SITE_CONFIG.name} <noreply@corsidigitalmarketing.com>`;
}

async function sendAdminSubscriptionAlert(params: {
  subscriberEmail: string;
  subscribedAt: string;
  totalActiveSubscribers: number;
  siteOrigin: string;
}): Promise<{ delivered: boolean; channel: 'smtp' | 'formsubmit' | 'failed' }> {
  const recipient = getNewsletterAlertRecipient();
  const composed = buildSubscriptionAlertEmail(params);

  // 1. Prefer configured SMTP transport when available
  const transport = createSmtpTransport();
  if (transport) {
    try {
      await transport.sendMail({
        from: getSmtpFromAddress(),
        to: recipient,
        subject: composed.subject,
        text: composed.text,
        html: composed.html,
      });
      return { delivered: true, channel: 'smtp' };
    } catch (err) {
      console.error('Errore invio alert newsletter via SMTP:', err);
    }
  }

  // 2. Fallback to FormSubmit AJAX endpoint so alert reaches close2me@tiscali.it even before SMTP setup
  try {
    const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: composed.subject,
        _template: 'table',
        _captcha: 'false',
        email_iscritto: params.subscriberEmail,
        data_iscrizione: new Date(params.subscribedAt).toLocaleString('it-IT'),
        iscritti_attivi: String(params.totalActiveSubscribers),
        sito: params.siteOrigin,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      return { delivered: true, channel: 'formsubmit' };
    }
  } catch (err) {
    console.error('Errore invio alert newsletter via FormSubmit:', err);
  }

  return { delivered: false, channel: 'failed' };
}

function getNewsletterAdminOverview(siteOrigin: string): NewsletterAdminOverview {
  const publicSubscribers: NewsletterSubscriber[] = newsletterState.subscribers.map(
    ({ unsubscribeToken: _hidden, ...pub }) => pub
  );
  const activeCount = publicSubscribers.filter((s) => s.status === 'active').length;
  const unsubscribedCount = publicSubscribers.filter((s) => s.status === 'unsubscribed').length;
  const preview = selectRecentNewsletterItems(
    catalogState.courses,
    catalogState.books,
    catalogState.categories,
    siteOrigin,
    { windowDays: newsletterState.config.windowDays }
  );
  const nextRunAt = newsletterState.config.enabled
    ? computeNextMonthlyRun(newsletterState.lastRunAt, newsletterState.config.intervalDays)
    : null;

  return {
    subscribers: publicSubscribers,
    activeCount,
    unsubscribedCount,
    config: newsletterState.config,
    smtpConfigured: isSmtpConfigured(),
    alertRecipient: getNewsletterAlertRecipient(),
    lastRunAt: newsletterState.lastRunAt,
    nextRunAt,
    previewItems: preview.items,
    recentRuns: newsletterState.recentRuns,
  };
}

async function runMonthlyNewsletterDigest(
  trigger: 'scheduled' | 'manual' | 'cron-webhook',
  siteOrigin: string
): Promise<NewsletterDigestRun> {
  if (isNewsletterDigestRunning) {
    throw new Error('Invio newsletter mensile già in corso.');
  }
  isNewsletterDigestRunning = true;
  const runAt = new Date().toISOString();

  try {
    const activeSubscribers = newsletterState.subscribers.filter((s) => s.status === 'active');
    const selection = selectRecentNewsletterItems(
      catalogState.courses,
      catalogState.books,
      catalogState.categories,
      siteOrigin,
      { windowDays: newsletterState.config.windowDays }
    );

    const recordRun = (run: NewsletterDigestRun, updateLastRun: boolean): NewsletterDigestRun => {
      if (updateLastRun) {
        newsletterState.lastRunAt = runAt;
      }
      newsletterState.recentRuns = [run, ...newsletterState.recentRuns].slice(0, 25);
      writeJsonFile(NEWSLETTER_FILE, newsletterState, 0o600);
      return run;
    };

    // Strict rule: if no new courses or manuals were added in the last 14 days, do NOT send anything
    if (!selection.shouldSend) {
      return recordRun(
        {
          id: `nl-run-${crypto.randomUUID().slice(0, 8)}`,
          runAt,
          trigger,
          status: 'skipped-no-new-items',
          subject: SITE_CONFIG.newsletter.digestSubject,
          itemCount: 0,
          recipientCount: activeSubscribers.length,
          sentCount: 0,
          failedCount: 0,
          note: `Nessun nuovo corso o manuale aggiunto negli ultimi ${newsletterState.config.windowDays} giorni: invio evitato come richiesto.`,
        },
        trigger !== 'manual'
      );
    }

    if (activeSubscribers.length === 0) {
      return recordRun(
        {
          id: `nl-run-${crypto.randomUUID().slice(0, 8)}`,
          runAt,
          trigger,
          status: 'skipped-no-subscribers',
          subject: SITE_CONFIG.newsletter.digestSubject,
          itemCount: selection.items.length,
          recipientCount: 0,
          sentCount: 0,
          failedCount: 0,
          note: 'Nessun iscritto attivo in lista: nessuna email inviata.',
        },
        trigger !== 'manual'
      );
    }

    const transport = createSmtpTransport();
    if (!transport) {
      return recordRun(
        {
          id: `nl-run-${crypto.randomUUID().slice(0, 8)}`,
          runAt,
          trigger,
          status: 'skipped-smtp-unconfigured',
          subject: SITE_CONFIG.newsletter.digestSubject,
          itemCount: selection.items.length,
          recipientCount: activeSubscribers.length,
          sentCount: 0,
          failedCount: 0,
          note: `Pronte ${selection.items.length} novità per ${activeSubscribers.length} iscritti, ma SMTP non è configurato sul server (imposta SMTP_HOST, SMTP_USER e SMTP_PASS).`,
        },
        false
      );
    }

    let sentCount = 0;
    let failedCount = 0;
    const fromAddr = getSmtpFromAddress();

    for (const subscriber of activeSubscribers) {
      const unsubscribeUrl = `${siteOrigin.replace(/\/+$/, '')}/api/newsletter/unsubscribe?token=${encodeURIComponent(
        subscriber.unsubscribeToken
      )}`;
      const composed = buildMonthlyDigestEmail({
        items: selection.items,
        siteOrigin,
        unsubscribeUrl,
      });

      try {
        await transport.sendMail({
          from: fromAddr,
          to: subscriber.email,
          subject: composed.subject,
          text: composed.text,
          html: composed.html,
          headers: {
            'List-Unsubscribe': `<${unsubscribeUrl}>`,
          },
        });
        subscriber.lastDigestSentAt = runAt;
        sentCount += 1;
      } catch (err) {
        failedCount += 1;
        console.error('Errore invio newsletter a iscritto:', err);
      }
    }

    return recordRun(
      {
        id: `nl-run-${crypto.randomUUID().slice(0, 8)}`,
        runAt,
        trigger,
        status: failedCount === 0 ? 'sent' : 'partial-error',
        subject: SITE_CONFIG.newsletter.digestSubject,
        itemCount: selection.items.length,
        recipientCount: activeSubscribers.length,
        sentCount,
        failedCount,
        note:
          failedCount === 0
            ? `Inviate ${sentCount} email con ${selection.items.length} novità aggiunte negli ultimi ${newsletterState.config.windowDays} giorni.`
            : `Inviate ${sentCount} email su ${activeSubscribers.length} (${failedCount} errori di recapito).`,
      },
      sentCount > 0
    );
  } finally {
    isNewsletterDigestRunning = false;
  }
}

function getWeeklySyncStatus(): WeeklySyncStatus {
  const nextRunAt = schedulerState.config.enabled
    ? computeNextWeeklyRun(schedulerState.lastRunAt, schedulerState.config.intervalDays)
    : null;
  return {
    config: schedulerState.config,
    isRunning: isWeeklySyncRunning,
    lastRunAt: schedulerState.lastRunAt,
    nextRunAt,
    lastSummary: schedulerState.lastSummary,
    allowedTopics: ALLOWED_DIGITAL_MARKETING_TOPICS,
  };
}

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
  const now = Date.now();
  // Prune expired sessions and cap active in-memory sessions to avoid unbounded growth
  for (const [existingToken, meta] of activeSessions.entries()) {
    if (now > meta.expiresAt) {
      activeSessions.delete(existingToken);
    }
  }
  if (activeSessions.size >= 100) {
    const oldestKey = activeSessions.keys().next().value;
    if (oldestKey) activeSessions.delete(oldestKey);
  }
  const raw = crypto.randomBytes(32).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('hex');
  const token = `${raw}.${sig}`;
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

// Sliding window rate limiter with bounded memory pruning
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    if (hits.size > 1000) {
      for (const [storedKey, timestamps] of hits.entries()) {
        const active = timestamps.filter((ts) => now - ts < windowMs);
        if (active.length === 0) {
          hits.delete(storedKey);
        } else {
          hits.set(storedKey, active);
        }
      }
    }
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

/**
 * Fetches an allowlisted HTTPS URL while manually re-validating every HTTP redirect hop
 * against the host allowlist and private/reserved IP blocklist (blocks redirect-based SSRF).
 */
async function fetchWithValidatedRedirects(
  rawUrl: string,
  headers: Record<string, string>,
  timeoutMs = 8000,
  maxRedirects = 3
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = await assertAllowedPublicUrl(rawUrl);

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(currentUrl.toString(), {
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || hop === maxRedirects) {
          throw new Error('Troppi reindirizzamenti o destinazione di redirect non valida.');
        }
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = await assertAllowedPublicUrl(nextUrl);
        continue;
      }

      return { response, finalUrl: currentUrl.toString() };
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error('Troppi reindirizzamenti dalla risorsa remota.');
}

async function checkRobotsAllowed(targetUrl: URL): Promise<{ allowed: boolean; note: string }> {
  try {
    const robotsUrl = new URL('/robots.txt', targetUrl.origin);
    const { response } = await fetchWithValidatedRedirects(
      robotsUrl.toString(),
      { 'User-Agent': 'CorsiDigitalMarketingOnlineBot/1.0 (+editorial-catalog-checker)' },
      5000
    );
    if (!response.ok) {
      return { allowed: true, note: 'robots.txt non trovato o non restrittivo.' };
    }
    const text = (await response.text()).slice(0, 200_000);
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

async function fetchAllowedText(
  rawUrl: string,
  maxBytes = 600_000
): Promise<{ ok: boolean; status: number; text: string; finalUrl: string }> {
  const { response, finalUrl } = await fetchWithValidatedRedirects(
    rawUrl,
    {
      'User-Agent': 'CorsiDigitalMarketingOnlineBot/1.0 (+editorial-catalog-checker)',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9',
    },
    8000
  );
  const text = (await response.text()).slice(0, maxBytes);
  return { ok: response.ok, status: response.status, text, finalUrl };
}

function normalizeUrlKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return `${u.hostname.replace(/^www\./, '').toLowerCase()}${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

async function runWeeklyCourseSync(
  trigger: 'scheduled' | 'manual' | 'cron-webhook'
): Promise<WeeklySyncSummary> {
  if (isWeeklySyncRunning) {
    throw new Error('Una sincronizzazione settimanale è già in corso. Attendi il completamento.');
  }
  isWeeklySyncRunning = true;
  const startedAt = new Date().toISOString();
  const addedCourses: WeeklySyncSummary['addedCourses'] = [];
  const notes: string[] = [];
  let inspectedUrls = 0;
  let skippedDuplicates = 0;
  let excludedOffTopic = 0;
  let failedChecks = 0;

  try {
    const existingUrlKeys = new Set(catalogState.courses.map((c) => normalizeUrlKey(c.originalUrl)));
    const existingSlugs = new Set(catalogState.courses.map((c) => c.slug.toLowerCase()));
    // Strictly exclude Udemy from automated sync (Udemy courses are added manually by the user)
    const enabledSources = sanitizeWeeklySyncSources(schedulerState.config.sources);
    const maxNewTotal = Math.min(12, Math.max(1, schedulerState.config.maxNewPerRun || 4));
    const perSourceLimit = Math.max(1, Math.ceil(maxNewTotal / enabledSources.length));

    for (const source of enabledSources) {
      if (addedCourses.length >= maxNewTotal) break;

      const sitemapUrl =
        source === 'corsi-it'
          ? 'https://www.corsi.it/courses_sitemap.xml'
          : 'https://www.lezione-online.it/wp-sitemap-posts-product-1.xml';

      try {
        const parsedSitemapUrl = await assertAllowedPublicUrl(sitemapUrl);
        const robots = await checkRobotsAllowed(parsedSitemapUrl);
        if (!robots.allowed) {
          notes.push(`${source}: saltato per regola robots.txt (${robots.note}).`);
          continue;
        }

        const sitemapRes = await fetchAllowedText(sitemapUrl, 1_500_000);
        if (!sitemapRes.ok) {
          failedChecks += 1;
          notes.push(`${source}: sitemap non raggiungibile (HTTP ${sitemapRes.status}).`);
          continue;
        }

        const rawLocs = [...sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((m) => m[1].trim());
        const candidates: string[] = [];

        for (const loc of rawLocs) {
          // Convert Lezione Online WooCommerce /prodotto/<slug>/ to public course page /corso/<slug>/
          const normalizedLoc =
            source === 'lezione-online'
              ? loc.replace('/prodotto/', '/corso/')
              : loc;

          const urlKey = normalizeUrlKey(normalizedLoc);
          if (existingUrlKeys.has(urlKey)) {
            skippedDuplicates += 1;
            continue;
          }

          const preCheck = evaluateDigitalMarketingRelevance({ url: normalizedLoc });
          if (!preCheck.relevant) {
            excludedOffTopic += 1;
            continue;
          }

          candidates.push(normalizedLoc);
        }

        let addedFromSource = 0;
        let fetchedFromSource = 0;
        const maxFetchesPerSource = Math.max(6, perSourceLimit * 3);

        for (const candidateUrl of candidates) {
          if (addedCourses.length >= maxNewTotal || addedFromSource >= perSourceLimit) break;
          if (fetchedFromSource >= maxFetchesPerSource) break;
          fetchedFromSource += 1;
          inspectedUrls += 1;

          try {
            const pageRes = await fetchAllowedText(candidateUrl, 600_000);
            if (!pageRes.ok) {
              failedChecks += 1;
              continue;
            }
            // Reject pages that redirected away from a public /corso/ URL (e.g., /login or archived courses)
            try {
              const finalParsed = new URL(pageRes.finalUrl);
              if (!finalParsed.pathname.toLowerCase().includes('/corso/')) {
                failedChecks += 1;
                continue;
              }
            } catch {
              failedChecks += 1;
              continue;
            }

            const extracted = extractCourseMetadataFromHtml(source, candidateUrl, pageRes.text);
            if (!extracted || !extracted.imageUrl) {
              failedChecks += 1;
              continue;
            }

            // Strict second-stage topic validation on actual title & description
            const topicCheck = evaluateDigitalMarketingRelevance({
              url: candidateUrl,
              title: extracted.title,
              description: extracted.originalDescription,
            });
            if (!topicCheck.relevant) {
              excludedOffTopic += 1;
              continue;
            }

            const affiliate = buildCourseAffiliateUrl(candidateUrl, source);
            if (!affiliate.valid || !affiliate.affiliateUrl) {
              failedChecks += 1;
              continue;
            }

            const baseSlug = slugify(extracted.title);
            const finalSlug = existingSlugs.has(baseSlug)
              ? `${baseSlug}-${source === 'corsi-it' ? 'corsi' : 'lo'}`
              : baseSlug;
            if (existingSlugs.has(finalSlug)) {
              skippedDuplicates += 1;
              continue;
            }

            const sourceName = source === 'corsi-it' ? 'Corsi.it' : 'Lezione Online';
            const rewrittenDescription = buildPersuasiveItalianDescription({
              title: extracted.title,
              originalDescription: extracted.originalDescription,
              sourceName,
              matchedTopics: topicCheck.matchedTopics,
              instructor: extracted.instructor,
              duration: extracted.duration,
            });

            const nowIso = new Date().toISOString();
            const newCourse: Course = {
              id: `${source === 'corsi-it' ? 'corsi' : 'lo'}-sync-${crypto.randomUUID().slice(0, 8)}`,
              title: extracted.title,
              slug: finalSlug,
              source,
              sourceName,
              originalUrl: affiliate.originalUrl,
              affiliateUrl: affiliate.affiliateUrl,
              imageUrl: extracted.imageUrl,
              videoUrl:
                source === 'corsi-it'
                  ? extracted.hasCorsiPreviewPlayer
                    ? `/api/courses/${finalSlug}/preview-video`
                    : null
                  : extracted.embedVideoUrl,
              originalDescription: extracted.originalDescription,
              rewrittenDescription,
              price: extracted.price,
              previousPrice: null,
              currency: 'EUR',
              duration: extracted.duration,
              durationHours: extracted.durationHours,
              level: extracted.level,
              format: extracted.format,
              language: 'Italiano',
              instructor: extracted.instructor,
              certificate: true,
              rating: extracted.rating,
              reviewCount: extracted.reviewCount,
              syllabus:
                extracted.syllabus.length > 0
                  ? extracted.syllabus
                  : [`Fondamenti operativi di ${topicCheck.matchedTopics[0] ?? 'Digital Marketing'}`],
              learningObjectives: [
                `Applicare un metodo pratico e replicabile nell’ambito ${topicCheck.matchedTopics[0] ?? 'Digital Marketing'}`,
                'Trasformare concetti operativi in attività misurabili sui propri canali digitali',
              ],
              targetAudience: [
                'Professionisti, freelance e marketer che vogliono aggiornare le proprie competenze digitali',
                'Imprenditori e team interessati a migliorare la presenza online',
              ],
              categoryIds: topicCheck.categoryIds,
              subcategoryIds: topicCheck.subcategoryIds,
              tags: topicCheck.tags,
              badges: ['Nuovo'],
              isFeatured: false,
              isRecommended: false,
              isActive: true,
              isDemo: false,
              clickCount: 0,
              lastCheckedAt: nowIso,
              createdAt: nowIso,
              updatedAt: nowIso,
            };

            catalogState.courses = deduplicateCourses([newCourse, ...catalogState.courses]);
            existingUrlKeys.add(normalizeUrlKey(affiliate.originalUrl));
            existingSlugs.add(finalSlug);
            addedFromSource += 1;
            addedCourses.push({
              id: newCourse.id,
              title: newCourse.title,
              slug: newCourse.slug,
              source,
              affiliateUrl: newCourse.affiliateUrl,
            });
          } catch {
            failedChecks += 1;
          }

          // Polite crawl delay between remote page fetches
          await new Promise((resolve) => setTimeout(resolve, 350));
        }

        notes.push(
          `${sourceNameLabel(source)}: ${addedFromSource} nuovi corsi aggiunti (${candidates.length} candidati tematici rilevati).`
        );
      } catch (err) {
        failedChecks += 1;
        notes.push(`${source}: errore durante la verifica (${err instanceof Error ? err.message : 'rete'}).`);
      }
    }

    const completedAt = new Date().toISOString();
    const summary: WeeklySyncSummary = {
      runAt: completedAt,
      trigger,
      inspectedUrls,
      addedCourses,
      skippedDuplicates,
      excludedOffTopic,
      failedChecks,
      notes,
    };

    const log: ImportLog = {
      id: `log-weekly-${crypto.randomUUID().slice(0, 8)}`,
      source: 'corsi-it',
      mode: 'weekly-sync',
      startedAt,
      completedAt,
      importedItems: addedCourses.length,
      updatedItems: 0,
      skippedItems: skippedDuplicates + excludedOffTopic,
      failedItems: failedChecks,
      errors: [],
    };

    catalogState.importLogs.unshift(log);
    catalogState.importLogs = catalogState.importLogs.slice(0, 50);
    schedulerState.lastRunAt = completedAt;
    schedulerState.lastSummary = summary;

    writeJsonFile(CATALOG_FILE, catalogState);
    writeJsonFile(SCHEDULER_FILE, schedulerState);
    return summary;
  } finally {
    isWeeklySyncRunning = false;
  }
}

function sourceNameLabel(source: CourseSource): 'Corsi.it' | 'Lezione Online' | 'Udemy' | 'TryHackMe' | 'Digistore24' {
  if (source === 'corsi-it') return 'Corsi.it';
  if (source === 'lezione-online') return 'Lezione Online';
  if (source === 'tryhackme') return 'TryHackMe';
  if (source === 'digistore24') return 'Digistore24';
  return 'Udemy';
}

// --- Zod Validation Schemas ---

const courseInputSchema = z.object({
  title: z.string().trim().min(4).max(200),
  source: z.enum(['corsi-it', 'lezione-online', 'udemy', 'tryhackme', 'digistore24']),
  originalUrl: z.string().trim().url(),
  affiliateUrl: z.string().trim().url().optional(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeImageUrl, 'URL immagine non valido: sono consentiti solo URL HTTPS o asset locali.')
    .optional()
    .default(''),
  videoUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .refine(
      (v) => !v || getSafeVideoMedia(v) !== null,
      'URL video non autorizzato: sono consentiti solo embed YouTube/Vimeo o anteprime ufficiali.'
    )
    .optional()
    .default(null),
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
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeImageUrl, 'URL copertina non valido: sono consentiti solo URL HTTPS o asset locali.')
    .optional()
    .default(''),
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
  email: z.string().trim().max(254).email('Inserisci un indirizzo email valido.'),
  consent: z.literal(true, {
    message: 'È necessario accettare l’informativa privacy per iscriversi.',
  }),
  sourcePath: z.string().trim().max(200).optional(),
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const generalApiLimiter = createRateLimiter(120, 60_000);
  const authLimiter = createRateLimiter(15, 60_000);
  const scrapeLimiter = createRateLimiter(10, 60_000);
  const newsletterLimiter = createRateLimiter(10, 15 * 60_000);

  // Basic security headers (avoid X-Frame-Options because preview runs inside AI Studio iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // --- Public Origin Resolver & API Crawling Protection ---
  function resolvePublicOrigin(req: Request): string {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && /^https?:\/\/[^/\s]+/i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
      return envUrl.replace(/\/+$/, '');
    }
    const forwardedProto = req.headers['x-forwarded-proto'] as string | undefined;
    const forwardedHost = req.headers['x-forwarded-host'] as string | undefined;
    return sanitizeOriginHeader(
      forwardedProto || req.protocol,
      forwardedHost || req.get('host'),
      `http://localhost:${PORT}`
    );
  }

  // Prevent search engines from indexing JSON API routes
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // --- SEO / GEO / AEO Discovery Endpoints: robots.txt, sitemap.xml, llms.txt, llms-full.txt ---
  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=3600')
      .send(buildRobotsTxt(origin));
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=1800')
      .send(buildSitemapXml(origin, catalogState));
  });

  app.get(['/rss.xml', '/feed.xml'], (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=1800')
      .send(buildRssFeedXml(origin, catalogState));
  });

  app.get('/llms.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=1800')
      .send(buildLlmsTxt(origin, catalogState));
  });

  app.get('/llms-full.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .status(200)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=1800')
      .send(buildLlmsFullTxt(origin, catalogState));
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
      const { response } = await fetchWithValidatedRedirects(
        course.originalUrl,
        {
          'User-Agent': 'Mozilla/5.0 (compatible; CorsiDigitalMarketingOnline/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        8000
      );

      if (!response.ok) {
        res.status(404).json({ error: 'Anteprima video momentaneamente non disponibile.' });
        return;
      }

      const html = (await response.text()).slice(0, 600_000);
      const $ = cheerio.load(html);
      const rawMp4Url = $('#course-player').attr('data-src')?.trim() || null;
      const rawPosterUrl = $('#course-player').attr('poster')?.trim() || null;
      const validatedMp4 = getSafeVideoMedia(rawMp4Url);
      const safePoster =
        rawPosterUrl && isSafeExternalHref(rawPosterUrl)
          ? rawPosterUrl
          : isSafeImageUrl(course.imageUrl)
          ? course.imageUrl
          : null;

      if (!validatedMp4 || validatedMp4.kind !== 'mp4') {
        res.status(404).json({ error: 'Nessun video di anteprima trovato sulla pagina ufficiale.' });
        return;
      }

      // Prune expired cache entries and bound cache size
      const now = Date.now();
      for (const [slugKey, entry] of previewVideoCache.entries()) {
        if (now >= entry.expiresAt) previewVideoCache.delete(slugKey);
      }
      if (previewVideoCache.size >= 200) {
        const oldest = previewVideoCache.keys().next().value;
        if (oldest) previewVideoCache.delete(oldest);
      }

      previewVideoCache.set(course.slug, {
        mp4Url: validatedMp4.src,
        posterUrl: safePoster,
        expiresAt: now + 1000 * 60 * 60 * 3, // 3 hours (signed URLs last 5 hours)
      });
      res.json({ mp4Url: validatedMp4.src, posterUrl: safePoster });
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
        const key = sanitizePlainText(query).toLowerCase().slice(0, 80);
        if (key && !isForbiddenObjectKey(key)) {
          const currentVal = Object.prototype.hasOwnProperty.call(analyticsState.searchCounts, key)
            ? analyticsState.searchCounts[key]
            : 0;
          const keys = Object.keys(analyticsState.searchCounts);
          if (currentVal > 0 || keys.length < 500) {
            analyticsState.searchCounts[key] = currentVal + 1;
          }
        }
      }
    }
    if (type === 'category_view' && categorySlug) {
      const validCategory = catalogState.categories.find((c) => c.slug === categorySlug && c.isActive);
      if (validCategory && !isForbiddenObjectKey(validCategory.slug)) {
        const currentVal = Object.prototype.hasOwnProperty.call(
          analyticsState.categoryCounts,
          validCategory.slug
        )
          ? analyticsState.categoryCounts[validCategory.slug]
          : 0;
        analyticsState.categoryCounts[validCategory.slug] = currentVal + 1;
      }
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

  app.post('/api/newsletter', newsletterLimiter, async (req, res) => {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Dati non validi.' });
      return;
    }

    const normalizedEmail = normalizeSubscriberEmail(parsed.data.email);
    if (!normalizedEmail) {
      res.status(400).json({ error: 'Inserisci un indirizzo email valido.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const safeSourcePath =
      parsed.data.sourcePath && parsed.data.sourcePath.startsWith('/')
        ? parsed.data.sourcePath.slice(0, 120)
        : '/';

    const existing = newsletterState.subscribers.find((s) => s.email === normalizedEmail);
    let isNewOrReactivated = false;

    if (existing) {
      if (existing.status === 'active') {
        res.json({
          ok: true,
          alreadySubscribed: true,
          message: 'Questo indirizzo risulta già iscritto agli aggiornamenti editoriali mensili.',
        });
        return;
      }
      existing.status = 'active';
      existing.subscribedAt = nowIso;
      existing.unsubscribedAt = null;
      existing.unsubscribeToken = crypto.randomBytes(24).toString('hex');
      existing.sourcePath = safeSourcePath;
      isNewOrReactivated = true;
    } else {
      newsletterState.subscribers.unshift({
        id: `sub-${crypto.randomUUID().slice(0, 12)}`,
        email: normalizedEmail,
        status: 'active',
        subscribedAt: nowIso,
        unsubscribedAt: null,
        lastDigestSentAt: null,
        consentVersion: '2026-11',
        sourcePath: safeSourcePath,
        unsubscribeToken: crypto.randomBytes(24).toString('hex'),
      });
      isNewOrReactivated = true;
    }

    writeJsonFile(NEWSLETTER_FILE, newsletterState, 0o600);
    const activeCount = newsletterState.subscribers.filter((s) => s.status === 'active').length;
    catalogState.newsletterCount = activeCount;
    writeJsonFile(CATALOG_FILE, catalogState);

    let alertDelivered = false;
    if (isNewOrReactivated) {
      const origin = resolvePublicOrigin(req);
      const alertRes = await sendAdminSubscriptionAlert({
        subscriberEmail: normalizedEmail,
        subscribedAt: nowIso,
        totalActiveSubscribers: activeCount,
        siteOrigin: origin,
      });
      alertDelivered = alertRes.delivered;
    }

    res.json({
      ok: true,
      alertDelivered,
      message: 'Iscrizione completata! Riceverai i nostri aggiornamenti mensili quando aggiungeremo nuovi corsi.',
    });
  });

  app.get('/api/newsletter/unsubscribe', generalApiLimiter, (req, res) => {
    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const isValidFormat = /^[a-f0-9]{48}$/.test(rawToken);
    let matched: StoredNewsletterSubscriber | undefined;

    if (isValidFormat) {
      const providedBuf = Buffer.from(rawToken, 'utf-8');
      matched = newsletterState.subscribers.find((sub) => {
        if (sub.unsubscribeToken.length !== rawToken.length) return false;
        return crypto.timingSafeEqual(Buffer.from(sub.unsubscribeToken, 'utf-8'), providedBuf);
      });
    }

    if (matched && matched.status === 'active') {
      matched.status = 'unsubscribed';
      matched.unsubscribedAt = new Date().toISOString();
      writeJsonFile(NEWSLETTER_FILE, newsletterState, 0o600);
      catalogState.newsletterCount = newsletterState.subscribers.filter((s) => s.status === 'active').length;
      writeJsonFile(CATALOG_FILE, catalogState);
    }

    const title = matched ? 'Disiscrizione completata' : 'Link di disiscrizione non valido';
    const body = matched
      ? 'Il tuo indirizzo è stato rimosso dalla lista degli aggiornamenti editoriali mensili.'
      : 'Il link utilizzato non è valido o è già stato revocato.';

    res
      .status(matched ? 200 : 400)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        `<!doctype html><html lang="it"><head><meta charset="utf-8" /><meta name="robots" content="noindex, nofollow" /><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:64px auto;padding:24px;color:#0F172A;line-height:1.6;"><h1 style="font-size:22px;margin-bottom:12px;">${title}</h1><p style="color:#475569;">${body}</p><p style="margin-top:24px;"><a href="/" style="color:#0369A1;font-weight:600;">Torna alla homepage</a></p></body></html>`
      );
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
    writeJsonFile(ADMIN_FILE, store, 0o600);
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
      scheduler: getWeeklySyncStatus(),
      newsletter: getNewsletterAdminOverview(resolvePublicOrigin(_req)),
    });
  });

  // --- Protected Admin Newsletter Routes ---
  app.get('/api/admin/newsletter', requireAdmin, (req, res) => {
    res.json(getNewsletterAdminOverview(resolvePublicOrigin(req)));
  });

  app.patch('/api/admin/newsletter/config', requireAdmin, (req, res) => {
    const schema = z.object({
      enabled: z.boolean().optional(),
      intervalDays: z.number().int().min(7).max(60).optional(),
      windowDays: z.number().int().min(1).max(31).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Configurazione newsletter non valida.' });
      return;
    }
    newsletterState.config = {
      ...newsletterState.config,
      ...parsed.data,
    };
    writeJsonFile(NEWSLETTER_FILE, newsletterState, 0o600);
    res.json(getNewsletterAdminOverview(resolvePublicOrigin(req)));
  });

  app.delete('/api/admin/newsletter/subscribers/:id', requireAdmin, (req, res) => {
    const before = newsletterState.subscribers.length;
    newsletterState.subscribers = newsletterState.subscribers.filter((s) => s.id !== req.params.id);
    if (newsletterState.subscribers.length === before) {
      res.status(404).json({ error: 'Iscritto non trovato.' });
      return;
    }
    writeJsonFile(NEWSLETTER_FILE, newsletterState, 0o600);
    catalogState.newsletterCount = newsletterState.subscribers.filter((s) => s.status === 'active').length;
    writeJsonFile(CATALOG_FILE, catalogState);
    res.json(getNewsletterAdminOverview(resolvePublicOrigin(req)));
  });

  app.post('/api/admin/newsletter/send', requireAdmin, scrapeLimiter, async (req, res) => {
    try {
      const origin = resolvePublicOrigin(req);
      const run = await runMonthlyNewsletterDigest('manual', origin);
      res.json({ run, newsletter: getNewsletterAdminOverview(origin) });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Impossibile eseguire l’invio newsletter.',
      });
    }
  });

  // Optional external monthly newsletter cron trigger authenticated via CRON_SECRET
  app.post('/api/cron/monthly-newsletter', scrapeLimiter, async (req, res) => {
    const configuredSecret = process.env.CRON_SECRET?.trim();
    if (!configuredSecret) {
      res.status(503).json({ error: 'CRON_SECRET non configurato sul server.' });
      return;
    }
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1] ?? '';
    if (!bearer || !verifyEnvPassword(bearer, configuredSecret)) {
      res.status(401).json({ error: 'Token cron non autorizzato.' });
      return;
    }
    try {
      const origin = resolvePublicOrigin(req);
      const run = await runMonthlyNewsletterDigest('cron-webhook', origin);
      res.json({ ok: true, run });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Invio mensile già in corso.',
      });
    }
  });

  // --- Weekly Automatic Course Sync Controls (Admin + Optional Secured Cron Webhook) ---
  app.get('/api/admin/scheduler', requireAdmin, (_req, res) => {
    res.json({ status: getWeeklySyncStatus() });
  });

  app.patch('/api/admin/scheduler', requireAdmin, (req, res) => {
    const schema = z.object({
      enabled: z.boolean().optional(),
      intervalDays: z.number().int().min(1).max(30).optional(),
      maxNewPerRun: z.number().int().min(1).max(12).optional(),
      sources: z.array(z.enum(['corsi-it', 'lezione-online'])).min(1).max(2).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Configurazione schedulazione non valida.' });
      return;
    }
    schedulerState.config = {
      ...schedulerState.config,
      ...parsed.data,
    };
    writeJsonFile(SCHEDULER_FILE, schedulerState);
    res.json({ status: getWeeklySyncStatus() });
  });

  app.post('/api/admin/scheduler/run', requireAdmin, scrapeLimiter, async (_req, res) => {
    try {
      const summary = await runWeeklyCourseSync('manual');
      res.json({ summary, status: getWeeklySyncStatus() });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Impossibile avviare la sincronizzazione settimanale.',
      });
    }
  });

  // Optional external weekly scheduler trigger (e.g., Cloud Scheduler) authenticated via CRON_SECRET
  app.post('/api/cron/weekly-sync', scrapeLimiter, async (req, res) => {
    const configuredSecret = process.env.CRON_SECRET?.trim();
    if (!configuredSecret) {
      res.status(503).json({ error: 'CRON_SECRET non configurato sul server.' });
      return;
    }
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1] ?? '';
    if (!bearer || !verifyEnvPassword(bearer, configuredSecret)) {
      res.status(401).json({ error: 'Token cron non autorizzato.' });
      return;
    }
    try {
      const summary = await runWeeklyCourseSync('cron-webhook');
      res.json({ ok: true, summary, status: getWeeklySyncStatus() });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Sincronizzazione già in corso.',
      });
    }
  });

  app.post('/api/admin/courses', requireAdmin, (req, res) => {
    const parsed = courseInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Campi corso non validi.' });
      return;
    }
    const data = parsed.data;
    const affiliate = buildCourseAffiliateUrl(data.originalUrl, data.source, data.affiliateUrl);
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
      sourceName: sourceNameLabel(data.source),
      originalUrl: affiliate.originalUrl,
      affiliateUrl: affiliate.affiliateUrl,
      imageUrl: data.imageUrl || '/src/assets/images/course_seo_analytics_1795772185334.webp',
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
      imageUrl: data.imageUrl || '/src/assets/images/book_digital_marketing_1795772181544.webp',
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

      const { response } = await fetchWithValidatedRedirects(
        targetUrl.toString(),
        {
          'User-Agent': 'CorsiDigitalMarketingOnlineBot/1.0 (+editorial-catalog-checker)',
          Accept: 'text/html,application/xhtml+xml',
        },
        8000
      );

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
      const check = buildCourseAffiliateUrl(c.originalUrl, c.source, c.affiliateUrl);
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

  const STATIC_EXT_RE = /\.(?:js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|json|xml|txt|mp4|webm)$/i;

  // --- Frontend Serving (Vite Middleware in dev, static dist in production) with SSR SEO Head ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const publicDir = path.resolve(process.cwd(), 'public');
    app.use(express.static(publicDir, { index: false }));
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/') || STATIC_EXT_RE.test(req.path)) {
        res.status(404).end();
        return;
      }
      try {
        const origin = resolvePublicOrigin(req);
        const seo = resolveRouteSeo(req.path, req.query as Record<string, unknown>, origin, catalogState);
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const finalHtml = injectSeoIntoHtml(transformed, seo);

        res.setHeader('Content-Language', 'it');
        res.setHeader('Link', `<${origin}/sitemap.xml>; rel="sitemap"`);
        if (seo.robots.includes('noindex')) {
          res.setHeader('X-Robots-Tag', seo.robots);
        }
        res.status(seo.statusCode).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const cachedDistHtml = fs.existsSync(distIndexPath) ? fs.readFileSync(distIndexPath, 'utf-8') : '';

    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || STATIC_EXT_RE.test(req.path)) {
        res.status(404).end();
        return;
      }
      const origin = resolvePublicOrigin(req);
      const seo = resolveRouteSeo(req.path, req.query as Record<string, unknown>, origin, catalogState);
      const finalHtml = injectSeoIntoHtml(cachedDistHtml, seo);

      res.setHeader('Content-Language', 'it');
      res.setHeader('Link', `<${origin}/sitemap.xml>; rel="sitemap"`);
      if (seo.robots.includes('noindex')) {
        res.setHeader('X-Robots-Tag', seo.robots);
      }
      res.status(seo.statusCode).setHeader('Content-Type', 'text/html; charset=utf-8').send(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${SITE_CONFIG.name} server attivo su http://localhost:${PORT}`);
  });

  // Periodic background check: triggers automatic weekly course discovery & monthly newsletter digest
  const defaultPublicOrigin =
    process.env.SITE_ORIGIN?.trim() ||
    (process.env.APP_URL?.trim() && !process.env.APP_URL.includes('MY_APP_URL')
      ? process.env.APP_URL.trim()
      : 'https://corsidigitalmarketing.com');

  const maybeRunScheduledTasks = () => {
    if (!isWeeklySyncRunning && isWeeklySyncDue(schedulerState.config, schedulerState.lastRunAt)) {
      void runWeeklyCourseSync('scheduled').catch((err) => {
        console.error('Errore controllo settimanale corsi:', err);
      });
    }
    if (!isNewsletterDigestRunning && isMonthlyDigestDue(newsletterState.config, newsletterState.lastRunAt)) {
      void runMonthlyNewsletterDigest('scheduled', defaultPublicOrigin).catch((err) => {
        console.error('Errore invio mensile newsletter:', err);
      });
    }
  };
  setTimeout(maybeRunScheduledTasks, 20_000).unref();
  setInterval(maybeRunScheduledTasks, 6 * 60 * 60 * 1000).unref();
}

startServer().catch((err) => {
  console.error('Errore avvio server:', err);
  process.exit(1);
});
