import fs from 'node:fs';
import path from 'node:path';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_TAGS } from '../src/data/seedCatalog';
import type { Book, Category, Course, Tag } from '../src/types/models';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildRssFeedXml,
  buildSitemapXml,
  getCourseCanonicalPath,
  injectSeoIntoHtml,
  resolveRouteSeo,
} from '../src/utils/seoEngine';

interface StaticCatalogPayload {
  categories: Category[];
  tags: Tag[];
  courses: Course[];
  books: Book[];
}

const DEFAULT_PRODUCTION_ORIGIN = 'https://corsidigitalmarketing.com';

function resolveStaticOrigin(): string {
  const explicitOrigin = process.env.SITE_ORIGIN?.trim();
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  if (
    fs.existsSync(path.resolve(process.cwd(), 'CNAME')) ||
    fs.existsSync(path.resolve(process.cwd(), 'public/CNAME'))
  ) {
    return DEFAULT_PRODUCTION_ORIGIN;
  }
  if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY) {
    const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/');
    if (owner && repo) {
      return repo.endsWith('.github.io')
        ? `https://${owner}.github.io`
        : `https://${owner}.github.io/${repo}`;
    }
  }
  return DEFAULT_PRODUCTION_ORIGIN;
}

function loadMergedCatalog(): StaticCatalogPayload {
  const catalogPath = path.resolve(process.cwd(), 'data/catalog.json');
  let courses: Course[] = [...SEED_COURSES];
  let books: Book[] = [...SEED_BOOKS];
  let categories: Category[] = [...SEED_CATEGORIES];
  let tags: Tag[] = [...SEED_TAGS];

  if (fs.existsSync(catalogPath)) {
    try {
      const persisted = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as Partial<StaticCatalogPayload>;
      if (Array.isArray(persisted.categories) && persisted.categories.length > 0) {
        const catIds = new Set(persisted.categories.map((c) => c.id));
        const catSlugs = new Set(persisted.categories.map((c) => c.slug.toLowerCase()));
        const missingCats = SEED_CATEGORIES.filter(
          (c) => !catIds.has(c.id) && !catSlugs.has(c.slug.toLowerCase())
        );
        categories = [...persisted.categories, ...missingCats].sort((a, b) => a.order - b.order);
      }
      if (Array.isArray(persisted.tags) && persisted.tags.length > 0) {
        const tagIds = new Set(persisted.tags.map((t) => t.id));
        const tagSlugs = new Set(persisted.tags.map((t) => t.slug.toLowerCase()));
        const missingTags = SEED_TAGS.filter(
          (t) => !tagIds.has(t.id) && !tagSlugs.has(t.slug.toLowerCase())
        );
        tags = [...persisted.tags, ...missingTags];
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
      // Fall back to SEED_* cleanly if data/catalog.json is unavailable
    }
  }

  return {
    categories,
    tags,
    courses: courses.filter((c) => c.isActive),
    books: books.filter((b) => b.isActive),
  };
}

function writePrerenderedFile(distDir: string, relativeFile: string, html: string) {
  const fullPath = path.join(distDir, relativeFile);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, html, 'utf-8');
}

function main() {
  const distDir = path.resolve(process.cwd(), 'dist');
  if (!fs.existsSync(distDir)) {
    console.warn('dist/ directory not found; skipping static Pages artifacts generation.');
    return;
  }

  const origin = resolveStaticOrigin();
  const catalog = loadMergedCatalog();

  // 1. Disable Jekyll processing on GitHub Pages
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf-8');

  // 2. Pre-render every indexable route with route-specific <title>, <meta>, canonical, hreflang,
  //    Schema.org JSON-LD @graph, and zero-JS semantic HTML so GitHub Pages returns HTTP 200
  //    for all sitemap URLs and AI crawlers (OAI-SearchBot, PerplexityBot, ClaudeBot) read full content.
  const distIndex = path.join(distDir, 'index.html');
  let prerenderedCount = 0;

  if (fs.existsSync(distIndex)) {
    const baseTemplate = fs.readFileSync(distIndex, 'utf-8');

    // 404 fallback for unmatched SPA routes on GitHub Pages
    const notFoundSeo = resolveRouteSeo('/404', {}, origin, catalog);
    writePrerenderedFile(distDir, '404.html', injectSeoIntoHtml(baseTemplate, notFoundSeo));

    // Homepage (/)
    const homeSeo = resolveRouteSeo('/', {}, origin, catalog);
    writePrerenderedFile(distDir, 'index.html', injectSeoIntoHtml(baseTemplate, homeSeo));
    prerenderedCount += 1;

    // Parent directory hub routes (/corsi and /categorie also host nested route directories)
    const dirHubRoutes = [
      { routePath: '/corsi', outFile: 'corsi/index.html' },
      { routePath: '/categorie', outFile: 'categorie/index.html' },
    ];
    for (const hub of dirHubRoutes) {
      const seo = resolveRouteSeo(hub.routePath, {}, origin, catalog);
      writePrerenderedFile(distDir, hub.outFile, injectSeoIntoHtml(baseTemplate, seo));
      prerenderedCount += 1;
    }

    // Leaf editorial & trust routes (direct extensionless HTTP 200 on GitHub Pages, zero redirect)
    const leafRoutes = [
      '/guide-e-manuali',
      '/come-scegliere',
      '/editoriale',
      '/contatti',
      '/privacy',
      '/cookie-policy',
      '/termini',
      '/disclaimer-affiliazioni',
    ];
    for (const routePath of leafRoutes) {
      const seo = resolveRouteSeo(routePath, {}, origin, catalog);
      writePrerenderedFile(distDir, `${routePath.replace(/^\/+/, '')}.html`, injectSeoIntoHtml(baseTemplate, seo));
      prerenderedCount += 1;
    }

    // Category pages (/categorie/:slug)
    const mainCategories = catalog.categories.filter((c) => c.parentId === null && c.isActive);
    for (const category of mainCategories) {
      const routePath = `/categorie/${category.slug}`;
      const seo = resolveRouteSeo(routePath, {}, origin, catalog);
      writePrerenderedFile(distDir, `categorie/${category.slug}.html`, injectSeoIntoHtml(baseTemplate, seo));
      prerenderedCount += 1;
    }

    // Course detail pages (/corsi/:categorySlug/:courseSlug)
    for (const course of catalog.courses) {
      const canonicalPath = getCourseCanonicalPath(course, catalog.categories);
      const seo = resolveRouteSeo(canonicalPath, {}, origin, catalog);
      writePrerenderedFile(
        distDir,
        `${canonicalPath.replace(/^\/+/, '')}.html`,
        injectSeoIntoHtml(baseTemplate, seo)
      );
      prerenderedCount += 1;
    }
  }

  // 3. Emit static catalog.json for zero-backend static hosting fallback
  fs.writeFileSync(path.join(distDir, 'catalog.json'), JSON.stringify(catalog), 'utf-8');

  // 4. Emit static SEO / GEO / AEO discovery files + RSS 2.0 feed
  const sitemapXml = buildSitemapXml(origin, catalog);
  const rssXml = buildRssFeedXml(origin, catalog);
  fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(origin), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf-8');
  fs.writeFileSync(path.join(distDir, 'llms.txt'), buildLlmsTxt(origin, catalog), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'llms-full.txt'), buildLlmsFullTxt(origin, catalog), 'utf-8');

  // Keep public/sitemap.xml and public/rss.xml aligned with the production catalog
  if (origin === DEFAULT_PRODUCTION_ORIGIN) {
    for (const [relPath, xml] of [
      ['public/sitemap.xml', sitemapXml],
      ['public/rss.xml', rssXml],
    ] as const) {
      const targetPath = path.resolve(process.cwd(), relPath);
      const current = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf-8') : null;
      if (current !== xml) {
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        const tmpPath = `${targetPath}.tmp`;
        fs.writeFileSync(tmpPath, xml, 'utf-8');
        fs.renameSync(tmpPath, targetPath);
      }
    }
  }

  console.log(
    `Static SEO/GEO/AEO artifacts generated in dist/ (${prerenderedCount} prerendered HTML routes, ${catalog.courses.length} courses, ${catalog.books.length} books, origin=${origin})`
  );
}

main();
