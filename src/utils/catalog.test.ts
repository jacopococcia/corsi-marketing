import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS,
  deduplicateCourses,
  filterAndSortCourses,
  normalizePrice,
  parseDurationHours,
  sanitizePlainText,
  slugify,
} from './catalog';
import type { Category, Course } from '../types/models';

const sampleCategories: Category[] = [
  {
    id: 'cat-seo',
    name: 'SEO',
    slug: 'seo',
    description: 'Ottimizzazione motori di ricerca',
    parentId: null,
    icon: 'Search',
    order: 1,
    isActive: true,
  },
  {
    id: 'cat-social',
    name: 'Social media marketing',
    slug: 'social-media-marketing',
    description: 'Strategie social',
    parentId: null,
    icon: 'Share2',
    order: 2,
    isActive: true,
  },
];

const makeCourse = (overrides: Partial<Course>): Course => ({
  id: 'c-1',
  title: 'Corso SEO Base',
  slug: 'corso-seo-base',
  source: 'corsi-it',
  sourceName: 'Corsi.it',
  originalUrl: 'https://www.corsi.it/corso/seo-base/',
  affiliateUrl: 'https://www.corsi.it/corso/seo-base/?ap_id=123147',
  imageUrl: '/src/assets/images/course_seo_analytics_1795772185334.webp',
  originalDescription: 'Descrizione originale.',
  rewrittenDescription: 'Impara keyword research e ottimizzazione on-page.',
  price: 49,
  currency: 'EUR',
  duration: '6 ore',
  durationHours: 6,
  level: 'Base',
  format: 'Video on-demand',
  language: 'Italiano',
  instructor: null,
  certificate: true,
  rating: null,
  reviewCount: null,
  syllabus: ['Keyword research', 'SEO on-page'],
  learningObjectives: ['Ottimizzare pagine web'],
  targetAudience: ['Principianti'],
  categoryIds: ['cat-seo'],
  subcategoryIds: [],
  tags: ['seo', 'google'],
  badges: ['Consigliato'],
  isFeatured: true,
  isRecommended: true,
  isActive: true,
  isDemo: true,
  clickCount: 10,
  lastCheckedAt: '2026-11-20T10:00:00.000Z',
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
  ...overrides,
});

test('sanitizePlainText removes script tags and HTML markup safely', () => {
  const dirty = '<p>Corso <strong>SEO</strong><script>alert("xss")</script> &amp; analisi</p>';
  assert.equal(sanitizePlainText(dirty), 'Corso SEO & analisi');
});

test('slugify handles Italian accented characters cleanly', () => {
  assert.equal(slugify('Pubblicità e Intelligenza Artificiale: Guida 2026!'), 'pubblicita-e-intelligenza-artificiale-guida-2026');
});

test('normalizePrice and parseDurationHours parse Italian formats accurately', () => {
  assert.equal(normalizePrice('€ 129,90'), 129.9);
  assert.equal(normalizePrice('1.250,00 EUR'), 1250);
  assert.equal(normalizePrice(''), null);
  assert.equal(parseDurationHours('12 ore e 30 minuti'), 12.5);
  assert.equal(parseDurationHours('90 minuti'), 1.5);
});

test('deduplicateCourses merges duplicate URLs keeping latest update', () => {
  const older = makeCourse({ id: '1', updatedAt: '2026-10-01T00:00:00.000Z' });
  const newer = makeCourse({
    id: '2',
    originalUrl: 'https://www.corsi.it/corso/seo-base',
    updatedAt: '2026-11-25T00:00:00.000Z',
  });
  const deduped = deduplicateCourses([older, newer]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, '2');
});

test('filterAndSortCourses filters by query, category, platform, price, and sorts', () => {
  const c1 = makeCourse({ id: '1', title: 'SEO Tecnica', price: 120, source: 'corsi-it', categoryIds: ['cat-seo'] });
  const c2 = makeCourse({
    id: '2',
    title: 'Instagram Strategy',
    slug: 'instagram-strategy',
    price: 39,
    source: 'lezione-online',
    sourceName: 'Lezione Online',
    originalUrl: 'https://www.lezione-online.it/corso/instagram-strategy/',
    affiliateUrl: 'https://www.lezione-online.it/corso/instagram-strategy/?ref=2593497',
    rewrittenDescription: 'Gestione contenuti su Instagram.',
    syllabus: ['Piano editoriale'],
    tags: ['instagram'],
    categoryIds: ['cat-social'],
    certificate: false,
  });

  const seoOnly = filterAndSortCourses([c1, c2], sampleCategories, {
    ...DEFAULT_FILTERS,
    query: 'SEO',
  });
  assert.equal(seoOnly.length, 1);
  assert.equal(seoOnly[0].id, '1');

  const sortedByPriceAsc = filterAndSortCourses([c1, c2], sampleCategories, {
    ...DEFAULT_FILTERS,
    sort: 'price_asc',
  });
  assert.deepEqual(
    sortedByPriceAsc.map((c) => c.id),
    ['2', '1']
  );

  const certifiedOnly = filterAndSortCourses([c1, c2], sampleCategories, {
    ...DEFAULT_FILTERS,
    certificateOnly: true,
  });
  assert.equal(certifiedOnly.length, 1);
  assert.equal(certifiedOnly[0].id, '1');
});
