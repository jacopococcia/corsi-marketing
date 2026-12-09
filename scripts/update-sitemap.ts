import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES } from '../src/data/seedCatalog';
import type { Book, Category, Course } from '../src/types/models';
import { buildRssFeedXml, buildSitemapXml, type SeoCatalogSnapshot } from '../src/utils/seoEngine';

export const DEFAULT_PRODUCTION_ORIGIN = 'https://corsidigitalmarketing.com';

export function resolveSitemapOrigin(): string {
  const explicitOrigin = process.env.SITE_ORIGIN?.trim();
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  return DEFAULT_PRODUCTION_ORIGIN;
}

export function loadMergedSitemapCatalog(): SeoCatalogSnapshot {
  const catalogPath = path.resolve(process.cwd(), 'data/catalog.json');
  let courses: Course[] = [...SEED_COURSES];
  let books: Book[] = [...SEED_BOOKS];
  let categories: Category[] = [...SEED_CATEGORIES];

  if (fs.existsSync(catalogPath)) {
    try {
      const persisted = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as Partial<SeoCatalogSnapshot>;
      if (Array.isArray(persisted.categories) && persisted.categories.length > 0) {
        const catIds = new Set(persisted.categories.map((c) => c.id));
        const catSlugs = new Set(persisted.categories.map((c) => c.slug.toLowerCase()));
        const missingCats = SEED_CATEGORIES.filter(
          (c) => !catIds.has(c.id) && !catSlugs.has(c.slug.toLowerCase())
        );
        categories = [...persisted.categories, ...missingCats].sort((a, b) => a.order - b.order);
      }
      if (Array.isArray(persisted.courses) && persisted.courses.length > 0) {
        const ids = new Set(persisted.courses.map((c) => c.id));
        const slugs = new Set(persisted.courses.map((c) => c.slug.toLowerCase()));
        const missingSeed = SEED_COURSES.filter(
          (c) => !ids.has(c.id) && !slugs.has(c.slug.toLowerCase())
        );
        courses = [...persisted.courses, ...missingSeed];
      }
      if (Array.isArray(persisted.books) && persisted.books.length > 0) {
        const asins = new Set(persisted.books.map((b) => b.asin.toUpperCase()));
        const missingBooks = SEED_BOOKS.filter((b) => !asins.has(b.asin.toUpperCase()));
        books = [...persisted.books, ...missingBooks];
      }
    } catch {
      // Fall back to SEED_* cleanly if data/catalog.json cannot be parsed
    }
  }

  return {
    categories,
    courses,
    books,
  };
}

function writeAtomicIfChanged(targetPath: string, content: string): boolean {
  const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf-8') : null;
  if (existing === content) return false;
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf-8');
  fs.renameSync(tmpPath, targetPath);
  return true;
}

/**
 * Writes public/sitemap.xml atomically whenever the XML content changed or does not exist yet.
 */
export function writePublicSitemap(
  catalog: SeoCatalogSnapshot,
  origin: string = resolveSitemapOrigin()
): { updated: boolean; urlCount: number; filePath: string } {
  const sitemapPath = path.resolve(process.cwd(), 'public/sitemap.xml');
  const xml = buildSitemapXml(origin, catalog);
  const urlCount = (xml.match(/<url>/g) ?? []).length;
  const updated = writeAtomicIfChanged(sitemapPath, xml);
  return { updated, urlCount, filePath: sitemapPath };
}

/**
 * Writes public/rss.xml atomically whenever the RSS 2.0 XML changed or does not exist yet.
 */
export function writePublicRssFeed(
  catalog: SeoCatalogSnapshot,
  origin: string = resolveSitemapOrigin()
): { updated: boolean; itemCount: number; filePath: string } {
  const rssPath = path.resolve(process.cwd(), 'public/rss.xml');
  const xml = buildRssFeedXml(origin, catalog);
  const itemCount = (xml.match(/<item>/g) ?? []).length;
  const updated = writeAtomicIfChanged(rssPath, xml);
  return { updated, itemCount, filePath: rssPath };
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  const origin = resolveSitemapOrigin();
  const catalog = loadMergedSitemapCatalog();
  const sitemapRes = writePublicSitemap(catalog, origin);
  const rssRes = writePublicRssFeed(catalog, origin);
  const activeCourseCount = catalog.courses.filter((c) => c.isActive).length;
  console.log(
    `[sitemap] ${sitemapRes.updated ? 'Aggiornata' : 'Già aggiornata'} ${sitemapRes.filePath} (${sitemapRes.urlCount} URL, ${activeCourseCount} corsi attivi)`
  );
  console.log(
    `[rss] ${rssRes.updated ? 'Aggiornato' : 'Già aggiornato'} ${rssRes.filePath} (${rssRes.itemCount} corsi nel feed, origin=${origin})`
  );
}
