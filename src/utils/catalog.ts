import type { Book, Category, Course, CourseFilterState } from '../types/models';
import { SITE_CONFIG } from '../config/siteConfig';

/**
 * Strips HTML tags and normalizes whitespace safely without raw HTML execution.
 */
export function sanitizePlainText(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates an SEO-friendly Italian slug from a title or name.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

/**
 * Parses a textual European price string (e.g. "€ 89,90", "149 EUR") into a numeric value.
 */
export function normalizePrice(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw * 100) / 100 : null;
  }
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  // Handle Italian format "1.290,50" or "89,90"
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100) / 100;
}

/**
 * Parses a duration string (e.g. "12 ore", "4h 30m", "90 minuti") into approximate hours.
 */
export function parseDurationHours(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const text = raw.toLowerCase();
  const hoursMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h\b)/);
  const minsMatch = text.match(/(\d+)\s*(?:minuti|minuto|min|m\b)/);

  let total = 0;
  if (hoursMatch) {
    total += Number.parseFloat(hoursMatch[1].replace(',', '.'));
  }
  if (minsMatch) {
    total += Number.parseInt(minsMatch[1], 10) / 60;
  }
  if (total <= 0) return null;
  return Math.round(total * 10) / 10;
}

export function formatEuroPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) {
    return 'Prezzo non disponibile';
  }
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  }).format(price);
}

export function formatItalianDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Data non disponibile';
  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Deduplicates courses by canonical originalUrl (case-insensitive, trailing-slash normalized).
 */
export function deduplicateCourses(courses: Course[]): Course[] {
  const seen = new Map<string, Course>();
  for (const course of courses) {
    const key = course.originalUrl.trim().toLowerCase().replace(/\/+$/, '');
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, course);
    } else if (new Date(course.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
      seen.set(key, course);
    }
  }
  return Array.from(seen.values());
}

export const DEFAULT_FILTERS: CourseFilterState = {
  query: '',
  categorySlug: 'all',
  subcategorySlug: 'all',
  source: 'all',
  level: 'all',
  priceRange: 'all',
  durationRange: 'all',
  format: 'all',
  language: 'all',
  certificateOnly: false,
  contentType: 'all',
  sort: 'relevance',
};

function computeCourseRelevance(course: Course, queryLower: string, categoryMap: Map<string, Category>): number {
  if (!queryLower) return course.isRecommended ? 2 : course.isFeatured ? 1 : 0;
  let score = 0;
  const title = course.title.toLowerCase();
  const desc = course.rewrittenDescription.toLowerCase();
  const tags = course.tags.join(' ').toLowerCase();
  const syllabus = course.syllabus.join(' ').toLowerCase();
  const instructor = (course.instructor ?? '').toLowerCase();
  const sourceName = course.sourceName.toLowerCase();
  const categoryNames = [...course.categoryIds, ...course.subcategoryIds]
    .map((id) => categoryMap.get(id)?.name.toLowerCase() ?? '')
    .join(' ');

  if (title.includes(queryLower)) score += 10;
  if (categoryNames.includes(queryLower)) score += 7;
  if (tags.includes(queryLower)) score += 6;
  if (syllabus.includes(queryLower)) score += 5;
  if (desc.includes(queryLower)) score += 4;
  if (instructor.includes(queryLower)) score += 4;
  if (sourceName.includes(queryLower)) score += 3;

  // Token-level match for multi-word queries
  const tokens = queryLower.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    const haystack = `${title} ${categoryNames} ${tags} ${syllabus} ${desc} ${instructor} ${sourceName}`;
    const allMatch = tokens.every((token) => haystack.includes(token));
    if (allMatch) score += 6;
  }

  return score;
}

export function filterAndSortCourses(
  courses: Course[],
  categories: Category[],
  filters: CourseFilterState
): Course[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const slugToCategory = new Map(categories.map((c) => [c.slug, c]));
  const queryLower = filters.query.trim().toLowerCase();

  const selectedCategory =
    filters.categorySlug !== 'all' ? slugToCategory.get(filters.categorySlug) : undefined;
  const selectedSubcategory =
    filters.subcategorySlug !== 'all' ? slugToCategory.get(filters.subcategorySlug) : undefined;

  const matched = courses
    .filter((course) => course.isActive)
    .map((course) => ({
      course,
      score: computeCourseRelevance(course, queryLower, categoryMap),
    }))
    .filter(({ course, score }) => {
      if (queryLower && score === 0) return false;
      if (selectedCategory && !course.categoryIds.includes(selectedCategory.id)) return false;
      if (selectedSubcategory && !course.subcategoryIds.includes(selectedSubcategory.id)) return false;
      if (filters.source !== 'all' && course.source !== filters.source) return false;
      if (filters.level !== 'all' && course.level !== filters.level) return false;
      if (filters.format !== 'all' && course.format !== filters.format) return false;
      if (filters.language !== 'all' && course.language !== filters.language) return false;
      if (filters.certificateOnly && course.certificate !== true) return false;

      if (filters.priceRange !== 'all') {
        if (filters.priceRange === 'unavailable') {
          if (course.price !== null) return false;
        } else if (course.price === null) {
          return false;
        } else if (filters.priceRange === 'under_50' && course.price >= 50) {
          return false;
        } else if (filters.priceRange === '50_150' && (course.price < 50 || course.price > 150)) {
          return false;
        } else if (filters.priceRange === 'over_150' && course.price <= 150) {
          return false;
        }
      }

      if (filters.durationRange !== 'all') {
        const hrs = course.durationHours;
        if (hrs === null) return false;
        if (filters.durationRange === 'short' && hrs > 5) return false;
        if (filters.durationRange === 'medium' && (hrs <= 5 || hrs > 15)) return false;
        if (filters.durationRange === 'long' && hrs <= 15) return false;
      }

      return true;
    });

  matched.sort((a, b) => {
    switch (filters.sort) {
      case 'newest':
        return new Date(b.course.updatedAt).getTime() - new Date(a.course.updatedAt).getTime();
      case 'price_asc':
        return (a.course.price ?? Number.POSITIVE_INFINITY) - (b.course.price ?? Number.POSITIVE_INFINITY);
      case 'price_desc':
        return (b.course.price ?? -1) - (a.course.price ?? -1);
      case 'duration_asc':
        return (a.course.durationHours ?? Number.POSITIVE_INFINITY) - (b.course.durationHours ?? Number.POSITIVE_INFINITY);
      case 'title_asc':
        return a.course.title.localeCompare(b.course.title, 'it');
      case 'recommended':
        return (
          Number(b.course.isRecommended) - Number(a.course.isRecommended) ||
          b.course.clickCount - a.course.clickCount
        );
      case 'relevance':
      default:
        return (
          b.score - a.score ||
          Number(b.course.isFeatured) - Number(a.course.isFeatured) ||
          new Date(b.course.updatedAt).getTime() - new Date(a.course.updatedAt).getTime()
        );
    }
  });

  return matched.map((item) => item.course);
}

export function filterBooks(books: Book[], categories: Category[], query: string, categorySlug: string): Book[] {
  const q = query.trim().toLowerCase();
  const slugToCategory = new Map(categories.map((c) => [c.slug, c]));
  const selectedCategory = categorySlug !== 'all' ? slugToCategory.get(categorySlug) : undefined;

  return books.filter((book) => {
    if (!book.isActive) return false;
    if (selectedCategory && !book.categoryIds.includes(selectedCategory.id)) return false;
    if (!q) return true;
    const haystack = `${book.title} ${book.author} ${book.publisher ?? ''} ${book.description}`.toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Schema.org JSON-LD builders strictly aligned with visible page content.
 */
export function buildWebSiteJsonLd(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: origin,
    inLanguage: 'it',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/corsi?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildCourseJsonLd(course: Course, pageUrl: string) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.rewrittenDescription,
    url: pageUrl,
    inLanguage: course.language === 'Italiano' ? 'it' : 'en',
    provider: {
      '@type': 'Organization',
      name: course.sourceName,
      sameAs: course.originalUrl,
    },
  };

  if (course.level) {
    schema.educationalLevel = course.level;
  }

  return schema;
}

export function buildBookJsonLd(book: Book, pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    author: {
      '@type': 'Person',
      name: book.author,
    },
    inLanguage: 'it',
    url: pageUrl,
    ...(book.publisher ? { publisher: { '@type': 'Organization', name: book.publisher } } : {}),
    ...(book.publicationDate ? { datePublished: book.publicationDate } : {}),
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
