import fs from 'node:fs';
import path from 'node:path';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES, SEED_TAGS } from '../src/data/seedCatalog';
import type { Book, Category, Course, Tag } from '../src/types/models';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
} from '../src/utils/seoEngine';

interface StaticCatalogPayload {
  categories: Category[];
  tags: Tag[];
  courses: Course[];
  books: Book[];
}

function resolveStaticOrigin(): string {
  const explicitOrigin = process.env.SITE_ORIGIN?.trim();
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && /^https?:\/\//i.test(appUrl) && !appUrl.includes('MY_APP_URL')) {
    return appUrl.replace(/\/+$/, '');
  }
  if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY) {
    const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/');
    if (owner && repo) {
      return repo.endsWith('.github.io')
        ? `https://${owner}.github.io`
        : `https://${owner}.github.io/${repo}`;
    }
  }
  return 'https://jacopococcia.github.io/corsi-marketing';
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
        categories = persisted.categories;
      }
      if (Array.isArray(persisted.tags) && persisted.tags.length > 0) {
        tags = persisted.tags;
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

  // 2. Copy built index.html to 404.html so client-side BrowserRouter deep links work on GitHub Pages
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    fs.copyFileSync(distIndex, path.join(distDir, '404.html'));
  }

  // 3. Emit static catalog.json for zero-backend static hosting fallback
  fs.writeFileSync(path.join(distDir, 'catalog.json'), JSON.stringify(catalog), 'utf-8');

  // 4. Emit static SEO / GEO / AEO discovery files
  fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(origin), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(origin, catalog), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'llms.txt'), buildLlmsTxt(origin, catalog), 'utf-8');
  fs.writeFileSync(path.join(distDir, 'llms-full.txt'), buildLlmsFullTxt(origin, catalog), 'utf-8');

  console.log(
    `Static Pages artifacts generated in dist/ (${catalog.courses.length} courses, ${catalog.books.length} books, origin=${origin})`
  );
}

main();
