import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_IMPORT_LOGS, SEED_TAGS } from '../src/data/seedCatalog';
import type { Book, Category, Course, ImportLog, Tag } from '../src/types/models';
import { buildCourseAffiliateUrl, getSafeVideoMedia } from '../src/utils/affiliate';
import { deduplicateCourses, slugify } from '../src/utils/catalog';
import {
  buildPersuasiveItalianDescription,
  DEFAULT_WEEKLY_SYNC_CONFIG,
  evaluateDigitalMarketingRelevance,
  extractCourseMetadataFromHtml,
  sanitizeWeeklySyncSources,
} from '../src/utils/courseDiscovery';
import { writePublicRssFeed, writePublicSitemap } from './update-sitemap';

function normalizeUrlKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    return `${parsed.origin.toLowerCase()}${parsed.pathname.toLowerCase().replace(/\/+$/, '')}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

interface PersistedCatalog {
  categories: Category[];
  tags: Tag[];
  courses: Course[];
  books: Book[];
  importLogs: ImportLog[];
  newsletterCount: number;
}

const ALLOWED_SYNC_HOSTS = new Set([
  'www.corsi.it',
  'corsi.it',
  'www.lezione-online.it',
  'lezione-online.it',
]);

const CATALOG_FILE = path.resolve(process.cwd(), 'data/catalog.json');
const USER_AGENT =
  'CorsiDigitalMarketingBot/1.0 (+https://corsidigitalmarketing.com; automated weekly course discovery)';

function assertAllowedHost(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error(`Protocollo non consentito: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_SYNC_HOSTS.has(host)) {
    throw new Error(`Dominio non autorizzato: ${host}`);
  }
  return parsed;
}

async function fetchAllowedText(
  rawUrl: string,
  maxBytes: number = 1_500_000
): Promise<{ ok: boolean; status: number; finalUrl: string; text: string }> {
  let currentUrl = assertAllowedHost(rawUrl).toString();

  for (let hops = 0; hops < 4; hops++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
          'accept-language': 'it-IT,it;q=0.9,en;q=0.5',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return { ok: false, status: res.status, finalUrl: currentUrl, text: '' };
        }
        const resolved = new URL(location, currentUrl).toString();
        currentUrl = assertAllowedHost(resolved).toString();
        continue;
      }

      if (!res.ok) {
        return { ok: false, status: res.status, finalUrl: currentUrl, text: '' };
      }

      const buf = Buffer.from(await res.arrayBuffer());
      const clipped = buf.length > maxBytes ? buf.subarray(0, maxBytes) : buf;
      return {
        ok: true,
        status: res.status,
        finalUrl: currentUrl,
        text: clipped.toString('utf-8'),
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  return { ok: false, status: 310, finalUrl: currentUrl, text: '' };
}

function loadMergedCatalog(): PersistedCatalog {
  const fallback: PersistedCatalog = {
    categories: [...SEED_CATEGORIES],
    tags: [...SEED_TAGS],
    courses: [...SEED_COURSES],
    books: [...SEED_BOOKS],
    importLogs: [...SEED_IMPORT_LOGS],
    newsletterCount: 0,
  };

  if (!fs.existsSync(CATALOG_FILE)) {
    return fallback;
  }

  const loaded = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf-8')) as PersistedCatalog;

  const existingCatIds = new Set(loaded.categories.map((c) => c.id));
  const existingCatSlugs = new Set(loaded.categories.map((c) => c.slug.toLowerCase()));
  const missingCats = SEED_CATEGORIES.filter(
    (c) => !existingCatIds.has(c.id) && !existingCatSlugs.has(c.slug.toLowerCase())
  );
  if (missingCats.length > 0) {
    loaded.categories = [...loaded.categories, ...missingCats].sort((a, b) => a.order - b.order);
  }

  const existingTagIds = new Set(loaded.tags.map((t) => t.id));
  const existingTagSlugs = new Set(loaded.tags.map((t) => t.slug.toLowerCase()));
  const missingTags = SEED_TAGS.filter(
    (t) => !existingTagIds.has(t.id) && !existingTagSlugs.has(t.slug.toLowerCase())
  );
  if (missingTags.length > 0) {
    loaded.tags = [...loaded.tags, ...missingTags];
  }

  const existingAsins = new Set(loaded.books.map((b) => b.asin.toUpperCase()));
  const existingBookIds = new Set(loaded.books.map((b) => b.id));
  const missingBooks = SEED_BOOKS.filter(
    (b) => !existingAsins.has(b.asin.toUpperCase()) && !existingBookIds.has(b.id)
  );
  if (missingBooks.length > 0) {
    loaded.books = [...loaded.books, ...missingBooks];
  }

  const existingCourseIds = new Set(loaded.courses.map((c) => c.id));
  const existingCourseSlugs = new Set(loaded.courses.map((c) => c.slug.toLowerCase()));
  const missingCourses = SEED_COURSES.filter(
    (c) => !existingCourseIds.has(c.id) && !existingCourseSlugs.has(c.slug.toLowerCase())
  );
  if (missingCourses.length > 0) {
    loaded.courses = [...loaded.courses, ...missingCourses];
  }

  if (!Array.isArray(loaded.importLogs)) {
    loaded.importLogs = [...SEED_IMPORT_LOGS];
  }

  return loaded;
}

function saveCatalogAtomically(catalog: PersistedCatalog): void {
  fs.mkdirSync(path.dirname(CATALOG_FILE), { recursive: true });
  const tmpFile = `${CATALOG_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(catalog, null, 2), 'utf-8');
  fs.renameSync(tmpFile, CATALOG_FILE);
}

function extractDirectCorsiMp4(html: string): string | null {
  const match = html.match(/id="course-player"[^>]*data-src="([^"]+)"/i) || html.match(/data-src="([^"]+)"[^>]*id="course-player"/i);
  if (!match?.[1]) return null;
  const media = getSafeVideoMedia(match[1].trim());
  return media?.kind === 'mp4' ? media.src : null;
}

async function discoverCandidateUrls(source: 'corsi-it' | 'lezione-online'): Promise<string[]> {
  const urls: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (raw: string) => {
    try {
      const normalized =
        source === 'lezione-online' ? raw.replace('/prodotto/', '/corso/') : raw;
      const parsed = assertAllowedHost(normalized);
      if (!parsed.pathname.toLowerCase().includes('/corso/')) return;
      const key = normalizeUrlKey(parsed.toString());
      if (!seen.has(key)) {
        seen.add(key);
        urls.push(parsed.toString());
      }
    } catch {
      // Ignore malformed or external URLs
    }
  };

  if (source === 'corsi-it') {
    const sitemapRes = await fetchAllowedText('https://www.corsi.it/courses_sitemap.xml', 2_000_000);
    if (sitemapRes.ok) {
      for (const m of sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
        pushUnique(m[1].trim());
      }
    }
    return urls;
  }

  // Lezione Online: inspect recent WP REST products first (catches newly published courses immediately)
  // and complement with the WooCommerce product XML sitemap.
  try {
    const wpRes = await fetchAllowedText(
      'https://www.lezione-online.it/wp-json/wp/v2/product?per_page=40&orderby=date&order=desc&_fields=link',
      1_000_000
    );
    if (wpRes.ok) {
      const items = JSON.parse(wpRes.text) as Array<{ link?: string }>;
      if (Array.isArray(items)) {
        for (const item of items) {
          if (typeof item?.link === 'string') {
            pushUnique(item.link.trim());
          }
        }
      }
    }
  } catch {
    // Non-blocking fallback to XML sitemap
  }

  const sitemapRes = await fetchAllowedText(
    'https://www.lezione-online.it/wp-sitemap-posts-product-1.xml',
    2_000_000
  );
  if (sitemapRes.ok) {
    for (const m of sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
      pushUnique(m[1].trim());
    }
  }

  return urls;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const rawMax = Number(process.env.SYNC_MAX_NEW ?? DEFAULT_WEEKLY_SYNC_CONFIG.maxNewPerRun);
  const maxNewTotal = Math.min(12, Math.max(1, Number.isFinite(rawMax) ? Math.round(rawMax) : 4));

  // Strictly limited to Corsi.it and Lezione Online (Udemy & TryHackMe are manual-only)
  const sources = sanitizeWeeklySyncSources(['corsi-it', 'lezione-online']);
  const perSourceLimit = Math.max(1, Math.ceil(maxNewTotal / sources.length));

  const catalog = loadMergedCatalog();
  const existingUrlKeys = new Set(catalog.courses.map((c) => normalizeUrlKey(c.originalUrl)));
  const existingSlugs = new Set(catalog.courses.map((c) => c.slug.toLowerCase()));

  const startedAt = new Date().toISOString();
  const addedCourses: Course[] = [];
  let inspectedUrls = 0;
  let skippedDuplicates = 0;
  let excludedOffTopic = 0;
  let failedChecks = 0;

  for (const source of sources) {
    if (addedCourses.length >= maxNewTotal) break;

    let rawUrls: string[] = [];
    try {
      rawUrls = await discoverCandidateUrls(source);
    } catch (err) {
      failedChecks += 1;
      console.warn(`[sync] ${source}: impossibile recuperare elenco corsi (${err instanceof Error ? err.message : 'rete'})`);
      continue;
    }

    const candidates: string[] = [];
    for (const url of rawUrls) {
      const urlKey = normalizeUrlKey(url);
      if (existingUrlKeys.has(urlKey)) {
        skippedDuplicates += 1;
        continue;
      }

      const preCheck = evaluateDigitalMarketingRelevance({ url });
      if (!preCheck.relevant) {
        excludedOffTopic += 1;
        continue;
      }

      candidates.push(url);
    }

    let addedFromSource = 0;
    let fetchedFromSource = 0;
    const maxFetchesPerSource = Math.max(8, perSourceLimit * 4);

    for (const candidateUrl of candidates) {
      if (addedCourses.length >= maxNewTotal || addedFromSource >= perSourceLimit) break;
      if (fetchedFromSource >= maxFetchesPerSource) break;

      fetchedFromSource += 1;
      inspectedUrls += 1;

      try {
        const pageRes = await fetchAllowedText(candidateUrl, 700_000);
        if (!pageRes.ok) {
          failedChecks += 1;
          continue;
        }

        const finalParsed = assertAllowedHost(pageRes.finalUrl);
        if (!finalParsed.pathname.toLowerCase().includes('/corso/')) {
          failedChecks += 1;
          continue;
        }

        const canonicalUrl = `${finalParsed.origin}${finalParsed.pathname}`;
        if (existingUrlKeys.has(normalizeUrlKey(canonicalUrl))) {
          skippedDuplicates += 1;
          continue;
        }

        const extracted = extractCourseMetadataFromHtml(source, canonicalUrl, pageRes.text);
        if (!extracted || !extracted.imageUrl) {
          failedChecks += 1;
          continue;
        }

        const topicCheck = evaluateDigitalMarketingRelevance({
          url: canonicalUrl,
          title: extracted.title,
          description: extracted.originalDescription,
        });
        if (!topicCheck.relevant) {
          excludedOffTopic += 1;
          continue;
        }

        const affiliate = buildCourseAffiliateUrl(canonicalUrl, source);
        if (!affiliate.valid || !affiliate.affiliateUrl) {
          failedChecks += 1;
          continue;
        }

        const baseSlug = slugify(extracted.title);
        const finalSlug = existingSlugs.has(baseSlug)
          ? `${baseSlug}-${source === 'corsi-it' ? 'corsi' : 'lo'}`
          : baseSlug;
        if (!finalSlug || existingSlugs.has(finalSlug)) {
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
              ? extractDirectCorsiMp4(pageRes.text)
              : extracted.embedVideoUrl,
          originalDescription: extracted.originalDescription,
          rewrittenDescription,
          editorialNote:
            'Scheda editoriale redatta da Corsi Digital Marketing online a partire dai dati pubblici della piattaforma. Verifica prezzo aggiornato, promozioni attive, programma integrale e condizioni dell’attestato direttamente sulla pagina ufficiale.',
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
            'Imprenditori e team interessati a migliorare competenze e sicurezza online',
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

        catalog.courses = deduplicateCourses([newCourse, ...catalog.courses]);
        existingUrlKeys.add(normalizeUrlKey(affiliate.originalUrl));
        existingSlugs.add(finalSlug);
        addedFromSource += 1;
        addedCourses.push(newCourse);
      } catch {
        failedChecks += 1;
      }

      await new Promise((resolve) => setTimeout(resolve, 350));
    }

    console.log(
      `[sync] ${source}: ${addedFromSource} nuovi corsi aggiunti (candidati nuovi rilevati: ${candidates.length})`
    );
  }

  const completedAt = new Date().toISOString();
  console.log(
    `[sync] Riepilogo (${dryRun ? 'DRY-RUN' : 'LIVE'}): ispezionati=${inspectedUrls}, aggiunti=${addedCourses.length}, duplicati=${skippedDuplicates}, fuori-tema=${excludedOffTopic}, errori=${failedChecks}`
  );
  for (const c of addedCourses) {
    console.log(`  + [${c.sourceName}] ${c.title} -> ${c.affiliateUrl}`);
  }

  if (!dryRun && addedCourses.length > 0) {
    const log: ImportLog = {
      id: `log-gh-weekly-${crypto.randomUUID().slice(0, 8)}`,
      source: addedCourses[0].source,
      mode: 'weekly-sync',
      startedAt,
      completedAt,
      importedItems: addedCourses.length,
      updatedItems: 0,
      skippedItems: skippedDuplicates + excludedOffTopic,
      failedItems: failedChecks,
      errors: [],
    };
    catalog.importLogs = [log, ...catalog.importLogs].slice(0, 50);
    saveCatalogAtomically(catalog);
    const sitemapResult = writePublicSitemap(catalog);
    const rssResult = writePublicRssFeed(catalog);
    console.log(
      `[sync] Catalogo aggiornato in ${CATALOG_FILE}, sitemap (${sitemapResult.urlCount} URL) e feed RSS (${rssResult.itemCount} corsi) aggiornati.`
    );
  } else if (dryRun) {
    console.log('[sync] Modalità --dry-run attiva: nessuna modifica salvata su disco.');
  } else {
    const sitemapResult = writePublicSitemap(catalog);
    const rssResult = writePublicRssFeed(catalog);
    if (sitemapResult.updated || rssResult.updated) {
      console.log(
        `[sync] Nessun nuovo corso da pubblicare, ma sitemap/RSS riallineati (${sitemapResult.urlCount} URL, ${rssResult.itemCount} corsi RSS).`
      );
    } else {
      console.log('[sync] Nessun nuovo corso da pubblicare: catalogo, sitemap e RSS invariati.');
    }
  }
}

main().catch((err) => {
  console.error('[sync] Errore fatale:', err);
  process.exit(1);
});
