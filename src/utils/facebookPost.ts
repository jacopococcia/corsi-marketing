import type { Category, Course } from '../types/models';
import { getCourseCanonicalPath } from './seoEngine';

export interface FacebookPostHistoryEntry {
  courseId: string;
  courseSlug: string;
  categoryId: string | null;
  publishedAt: string;
  facebookPostId?: string;
}

export interface FacebookPostHistory {
  recentCourseIds: string[];
  lastCategoryId: string | null;
  posts: FacebookPostHistoryEntry[];
}

export interface GeneratedFacebookPost {
  courseId: string;
  courseSlug: string;
  categoryId: string | null;
  categoryName: string;
  headline: string;
  summary: string;
  message: string;
  link: string;
  hashtags: string[];
}

export const EMPTY_FACEBOOK_HISTORY: FacebookPostHistory = {
  recentCourseIds: [],
  lastCategoryId: null,
  posts: [],
};

const HOOK_TEMPLATES = [
  (cat: string) => `Vuoi rafforzare le tue competenze in ${cat}?`,
  (cat: string) => `Cerchi un percorso pratico su ${cat}?`,
  (cat: string) => `Aggiorna il tuo profilo professionale in ${cat}.`,
  (cat: string) => `Formazione selezionata su ${cat}:`,
];

const CTA_TEMPLATES = [
  'Scopri programma completo, durata e dettagli sulla scheda del corso:',
  'Leggi la scheda completa e valuta il programma del corso qui:',
  'Approfondisci moduli, requisiti e accesso al corso sulla scheda dedicata:',
];

function cleanWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function truncateAtSentenceOrWord(text: string, maxChars: number): string {
  const clean = cleanWhitespace(text);
  if (clean.length <= maxChars) return clean;

  const slice = clean.slice(0, maxChars);
  // Prefer ending cleanly on a sentence boundary when it keeps enough substance
  const sentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (sentenceEnd >= Math.floor(maxChars * 0.55)) {
    return slice.slice(0, sentenceEnd + 1).trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxChars * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:–—-]+$/, '').trim()}…`;
}

function toHashtag(raw: string): string | null {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!normalized) return null;
  const camel = normalized
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  if (camel.length < 2 || camel.length > 28) return null;
  return `#${camel}`;
}

/**
 * Picks a random active course avoiding recently posted courses and, when possible,
 * rotating away from the immediately previous category for feed variety.
 */
export function pickRandomCourseForFacebook(
  courses: Course[],
  history: FacebookPostHistory = EMPTY_FACEBOOK_HISTORY,
  rng: () => number = Math.random
): Course | null {
  const active = courses.filter((c) => c.isActive);
  if (active.length === 0) return null;

  const recentSet = new Set(history.recentCourseIds);
  let pool = active.filter((c) => !recentSet.has(c.id));

  // If the entire catalog has already been published, start a fresh rotation
  // while still avoiding repeating the very last posted course when > 1 course exists.
  if (pool.length === 0) {
    const lastId = history.recentCourseIds[0];
    pool = active.length > 1 && lastId ? active.filter((c) => c.id !== lastId) : active;
  }

  // Prefer a different primary category from the previous post to keep the page varied
  if (history.lastCategoryId) {
    const variedCategoryPool = pool.filter(
      (c) => (c.categoryIds[0] ?? null) !== history.lastCategoryId
    );
    if (variedCategoryPool.length > 0) {
      pool = variedCategoryPool;
    }
  }

  const clamped = Math.min(0.999999, Math.max(0, rng()));
  const index = Math.floor(clamped * pool.length);
  return pool[index] ?? pool[0] ?? null;
}

/**
 * Builds a concise, coherent, persuasive Italian Facebook post grounded in the course card data.
 */
export function buildFacebookPostCopy(
  course: Course,
  categories: Category[],
  siteOrigin: string = 'https://corsidigitalmarketing.com',
  variantIndex?: number
): GeneratedFacebookPost {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const primaryCategoryId = course.categoryIds[0] ?? null;
  const primaryCategory = categories.find((c) => c.id === primaryCategoryId);
  const categoryName = primaryCategory?.name ?? 'Digital Marketing';

  // Deterministic variant fallback derived from course slug length so output is stable & varied
  const seed =
    typeof variantIndex === 'number'
      ? Math.abs(Math.floor(variantIndex))
      : course.slug.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const hook = HOOK_TEMPLATES[seed % HOOK_TEMPLATES.length](categoryName);
  const cta = CTA_TEMPLATES[seed % CTA_TEMPLATES.length];

  const headline = `${course.title} (${course.sourceName})`;

  const rawDesc =
    cleanWhitespace(course.rewrittenDescription) ||
    cleanWhitespace(course.originalDescription) ||
    `Corso online dedicato a ${categoryName} per acquisire competenze operative spendibili subito.`;
  const shortSummary = truncateAtSentenceOrWord(rawDesc, 235);

  // Build concise factual highlights line from real verified metadata only
  const highlights: string[] = [];
  if (course.level) highlights.push(`Livello: ${course.level}`);
  if (course.duration) highlights.push(`Durata: ${course.duration}`);
  if (course.certificate) highlights.push('Attestato disponibile');
  const highlightsLine = highlights.length > 0 ? highlights.join(' · ') : null;

  // Build 3-4 clean, relevant hashtags
  const tagCandidates = [
    categoryName,
    ...(course.tags ?? []).slice(0, 2),
    'DigitalMarketing',
    'CorsiOnline',
  ];
  const hashtagSet = new Set<string>();
  for (const rawTag of tagCandidates) {
    const formatted = toHashtag(rawTag);
    if (formatted) hashtagSet.add(formatted);
    if (hashtagSet.size >= 4) break;
  }
  const hashtags = Array.from(hashtagSet);

  const canonicalPath = getCourseCanonicalPath(course, categories);
  const link = `${cleanOrigin}${canonicalPath}`;

  const paragraphs = [
    `${hook}\n${headline}`,
    shortSummary,
    highlightsLine,
    `${cta}\n${link}`,
    hashtags.join(' '),
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  return {
    courseId: course.id,
    courseSlug: course.slug,
    categoryId: primaryCategoryId,
    categoryName,
    headline,
    summary: shortSummary,
    message: paragraphs.join('\n\n'),
    link,
    hashtags,
  };
}

/**
 * Updates post history cleanly (keeping up to maxRecent unique recent IDs and recent audit entries).
 */
export function recordPublishedFacebookCourse(
  history: FacebookPostHistory,
  entry: FacebookPostHistoryEntry,
  maxRecent: number = 80
): FacebookPostHistory {
  const dedupedRecent = [
    entry.courseId,
    ...history.recentCourseIds.filter((id) => id !== entry.courseId),
  ].slice(0, Math.max(1, maxRecent));

  const nextPosts = [entry, ...history.posts].slice(0, 120);

  return {
    recentCourseIds: dedupedRecent,
    lastCategoryId: entry.categoryId,
    posts: nextPosts,
  };
}
