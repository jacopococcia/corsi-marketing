import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_BOOKS, SEED_CATEGORIES, SEED_COURSES } from '../data/seedCatalog';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildRssFeedXml,
  buildSitemapXml,
  clampMetaDescription,
  extractIsbn10,
  hoursToIsoDuration,
  injectSeoIntoHtml,
  parseBookPageCount,
  resolveRouteSeo,
  type SeoCatalogSnapshot,
} from './seoEngine';

const ORIGIN = 'https://corsidigitalmarketingonline.it';
const CATALOG: SeoCatalogSnapshot = {
  categories: SEED_CATEGORIES,
  courses: SEED_COURSES,
  books: SEED_BOOKS,
};

test('helpers format ISO 8601 duration, ISBN-10, page count, and meta descriptions cleanly', () => {
  assert.equal(hoursToIsoDuration(12.5), 'PT12H30M');
  assert.equal(hoursToIsoDuration(4), 'PT4H');
  assert.equal(hoursToIsoDuration(0.5), 'PT30M');
  assert.equal(hoursToIsoDuration(null), null);

  assert.equal(parseBookPageCount('Copertina flessibile · 272 pagine'), 272);
  assert.equal(parseBookPageCount('Ebook'), null);

  assert.equal(extractIsbn10('8836012884'), '8836012884');
  assert.equal(extractIsbn10('885033333X'), '885033333X');
  assert.equal(extractIsbn10('B09XYZ1234'), null);

  const clamped = clampMetaDescription(
    'Questa è una descrizione editoriale molto lunga pensata per verificare che il troncamento avvenga sempre sul confine di parola e mai troncando una parola a metà oltre i centocinquantotto caratteri.',
    155
  );
  assert.ok(clamped.length <= 155);
  assert.ok(clamped.endsWith('…'));
});

test('resolveRouteSeo builds complete @graph schemas for homepage, category, course, books, how-to-choose and editorial', () => {
  const home = resolveRouteSeo('/', {}, ORIGIN, CATALOG);
  assert.equal(home.statusCode, 200);
  assert.equal(home.canonicalUrl, `${ORIGIN}/`);
  assert.ok(home.robots.includes('index, follow'));
  const homeGraph = (home.jsonLd as { '@graph': Array<{ '@type': string }> })['@graph'];
  assert.ok(homeGraph.some((n) => n['@type'] === 'Organization'));
  assert.ok(homeGraph.some((n) => n['@type'] === 'WebSite'));
  assert.ok(homeGraph.some((n) => n['@type'] === 'FAQPage'));

  const seoCat = resolveRouteSeo('/categorie/seo', {}, ORIGIN, CATALOG);
  assert.equal(seoCat.statusCode, 200);
  assert.equal(seoCat.canonicalUrl, `${ORIGIN}/categorie/seo`);
  assert.ok(seoCat.title.includes('SEO'));
  const seoCatGraph = (seoCat.jsonLd as { '@graph': Array<{ '@type': string }> })['@graph'];
  assert.ok(seoCatGraph.some((n) => n['@type'] === 'FAQPage'));

  const firstCourse = SEED_COURSES[0];
  const courseSeo = resolveRouteSeo(`/corsi/${firstCourse.slug}`, {}, ORIGIN, CATALOG);
  assert.equal(courseSeo.statusCode, 200);
  assert.equal(courseSeo.ogType, 'article');
  assert.ok(courseSeo.canonicalUrl.startsWith(`${ORIGIN}/corsi/`));
  assert.ok(courseSeo.ogImage.startsWith('https://'));
  const courseGraph = (courseSeo.jsonLd as { '@graph': Array<{ '@type': string }> })['@graph'];
  assert.ok(courseGraph.some((n) => n['@type'] === 'Course'));
  assert.ok(courseGraph.some((n) => n['@type'] === 'BreadcrumbList'));

  const booksSeo = resolveRouteSeo('/guide-e-manuali', {}, ORIGIN, CATALOG);
  assert.equal(booksSeo.statusCode, 200);
  const booksGraph = (booksSeo.jsonLd as { '@graph': Array<{ '@type': string; numberOfItems?: number }> })['@graph'];
  const bookList = booksGraph.find((n) => n['@type'] === 'ItemList');
  assert.equal(bookList?.numberOfItems, SEED_BOOKS.length);

  const howTo = resolveRouteSeo('/come-scegliere', {}, ORIGIN, CATALOG);
  const howToGraph = (howTo.jsonLd as { '@graph': Array<{ '@type': string }> })['@graph'];
  assert.ok(howToGraph.some((n) => n['@type'] === 'HowTo'));
  assert.ok(howToGraph.some((n) => n['@type'] === 'FAQPage'));

  const editorial = resolveRouteSeo('/editoriale', {}, ORIGIN, CATALOG);
  const editorialGraph = (editorial.jsonLd as { '@graph': Array<{ '@type': string }> })['@graph'];
  assert.ok(editorialGraph.some((n) => n['@type'] === 'Article'));
  assert.ok(editorialGraph.some((n) => n['@type'] === 'DefinedTermSet'));
});

test('resolveRouteSeo prevents faceted duplicate indexing, protects private routes, and returns true 404', () => {
  const faceted = resolveRouteSeo('/corsi', { q: 'seo' }, ORIGIN, CATALOG);
  assert.equal(faceted.statusCode, 200);
  assert.equal(faceted.canonicalUrl, `${ORIGIN}/corsi`);
  assert.equal(faceted.robots, 'noindex, follow');

  for (const privatePath of ['/preferiti', '/confronta']) {
    const res = resolveRouteSeo(privatePath, {}, ORIGIN, CATALOG);
    assert.equal(res.statusCode, 200);
    assert.equal(res.robots, 'noindex, nofollow');
  }

  for (const missingPath of ['/admin', '/pagina-inesistente-404']) {
    const missing = resolveRouteSeo(missingPath, {}, ORIGIN, CATALOG);
    assert.equal(missing.statusCode, 404);
    assert.equal(missing.robots, 'noindex, nofollow');
  }
});

test('injectSeoIntoHtml injects meta tags, canonical, hreflang, JSON-LD, and zero-JS prerender HTML cleanly', () => {
  const template =
    '<!doctype html><html lang="it"><head><!-- SEO_HEAD_START --><title>Old</title><!-- SEO_HEAD_END --><link rel="sitemap" href="./sitemap.xml" /></head><body><div id="root"></div></body></html>';
  const seo = resolveRouteSeo('/guide-e-manuali', {}, ORIGIN, CATALOG);
  const rendered = injectSeoIntoHtml(template, seo);
  assert.ok(rendered.includes(`<link rel="canonical" href="${ORIGIN}/guide-e-manuali" />`));
  assert.ok(rendered.includes(`hreflang="it-IT"`));
  assert.ok(rendered.includes(`id="dah-ssr-jsonld"`));
  assert.ok(rendered.includes(`data-seo-prerender="true"`));
  assert.ok(rendered.includes(`<noscript data-seo-fallback="true">`));
  assert.ok(rendered.includes('href="/sitemap.xml"'));
  assert.ok(!rendered.includes('<title>Old</title>'));
});

test('robots.txt, sitemap.xml, llms.txt, and llms-full.txt output valid SEO/GEO/AEO specs', () => {
  const robots = buildRobotsTxt(ORIGIN);
  assert.ok(robots.includes('Disallow: /admin'));
  assert.ok(robots.includes('User-agent: OAI-SearchBot'));
  assert.ok(robots.includes('User-agent: GPTBot'));
  assert.ok(robots.includes('User-agent: PerplexityBot'));
  assert.ok(robots.includes('User-agent: ClaudeBot'));
  assert.ok(robots.includes('User-agent: Applebot-Extended'));
  assert.ok(robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`));

  const sitemap = buildSitemapXml(ORIGIN, CATALOG);
  assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  assert.ok(sitemap.includes(`<loc>${ORIGIN}/guide-e-manuali</loc>`));
  assert.ok(sitemap.includes(`<loc>${ORIGIN}/categorie/seo</loc>`));
  assert.ok(!sitemap.includes('/admin'));
  assert.ok(!sitemap.includes('/preferiti'));
  assert.ok(!sitemap.includes('/confronta'));

  const llms = buildLlmsTxt(ORIGIN, CATALOG);
  assert.ok(llms.includes('# Corsi Digital Marketing online'));
  assert.ok(llms.includes('corsi di marketing digitale online'));
  assert.ok(llms.includes(`${ORIGIN}/llms-full.txt`));
  assert.ok(llms.includes('Hoepli'));
  assert.ok(llms.includes('Il Mulino'));

  const llmsFull = buildLlmsFullTxt(ORIGIN, CATALOG);
  assert.ok(llmsFull.includes('## Corsi online di digital marketing e marketing digitale'));
  assert.ok(llmsFull.includes('## Guide e manuali in italiano'));
  assert.ok(llmsFull.includes('## Domande frequenti (AEO)'));
  assert.ok(llmsFull.includes('GEO (Generative Engine Optimization)'));
});

test('buildSitemapXml dynamically includes newly added courses, computes per-category lastmod, and deduplicates URLs', () => {
  const newCourse = {
    ...SEED_COURSES[0],
    id: 'test-new-cyber-course',
    title: 'Nuovo Corso OSINT Avanzato',
    slug: 'nuovo-corso-osint-avanzato',
    categoryIds: ['cat-cybersecurity-osint'],
    isActive: true,
    updatedAt: '2026-12-09T10:00:00.000Z',
  };
  const inactiveCourse = {
    ...SEED_COURSES[0],
    id: 'test-inactive-course',
    title: 'Corso Archiviato',
    slug: 'corso-archiviato-non-indicizzato',
    categoryIds: ['cat-seo'],
    isActive: false,
    updatedAt: '2026-12-09T10:00:00.000Z',
  };

  const extendedCatalog: SeoCatalogSnapshot = {
    categories: SEED_CATEGORIES,
    courses: [newCourse, newCourse, inactiveCourse, ...SEED_COURSES],
    books: SEED_BOOKS,
  };

  const xml = buildSitemapXml(ORIGIN, extendedCatalog);
  const expectedCourseLoc = `<loc>${ORIGIN}/corsi/cybersecurity-osint/nuovo-corso-osint-avanzato</loc>`;
  assert.equal(xml.split(expectedCourseLoc).length - 1, 1, 'Course URL must appear exactly once');
  assert.ok(!xml.includes('corso-archiviato-non-indicizzato'), 'Inactive courses must be excluded');
  assert.ok(
    xml.includes(`<loc>${ORIGIN}/categorie/cybersecurity-osint</loc>\n    <lastmod>2026-12-09</lastmod>`),
    'Category lastmod should reflect newest active course in that category'
  );
  const lastmods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
  assert.ok(lastmods.length > 20);
  for (const lm of lastmods) {
    assert.match(lm, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('buildRssFeedXml emits valid RSS 2.0 feed with active courses, media enclosures, and deduplication', () => {
  const rss = buildRssFeedXml(ORIGIN, CATALOG);
  assert.ok(rss.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(rss.includes('<rss version="2.0"'));
  assert.ok(rss.includes(`href="${ORIGIN}/rss.xml"`));
  assert.ok(rss.includes('<language>it-IT</language>'));
  assert.ok(rss.includes('<item>'));
  assert.ok(rss.includes('<category>Cybersecurity &amp; OSINT</category>'));
  assert.ok(rss.includes('<media:content url="https://'));
  const itemCount = (rss.match(/<item>/g) ?? []).length;
  const activeCount = CATALOG.courses.filter((c) => c.isActive).length;
  assert.equal(itemCount, activeCount);
});
