import * as cheerio from 'cheerio';
import type { CourseFormat, CourseLevel, CourseSource, WeeklySyncConfig } from '../types/models';
import { getSafeVideoEmbedUrl } from './affiliate';
import { normalizePrice, parseDurationHours, sanitizePlainText } from './catalog';

export const ALLOWED_DIGITAL_MARKETING_TOPICS = [
  'Digital marketing',
  'SEO e Local SEO',
  'SEM e Google Ads',
  'Meta Ads e Advertising',
  'Social media marketing',
  'Copywriting e Storytelling',
  'Content marketing',
  'Growth hacking e Funnel',
  'Lead generation e Marketing automation',
  'Personal branding e LinkedIn',
  'Email marketing e Newsletter',
  'E-commerce e Conversione',
  'Web Analytics e GA4',
  'AI applicata al marketing',
  'Cybersecurity & OSINT',
];

interface TopicRule {
  id: string;
  label: string;
  categoryId: string;
  subcategoryIds?: string[];
  tag: string;
  weight: number;
  patterns: RegExp[];
}

const TOPIC_RULES: TopicRule[] = [
  {
    id: 'seo',
    label: 'SEO',
    categoryId: 'cat-seo',
    subcategoryIds: ['sub-seo-base'],
    tag: 'SEO',
    weight: 3,
    patterns: [
      /\bseo\b/i,
      /\bsearch engine optimization\b/i,
      /\bposizionamento\b.{0,24}\b(google|motori di ricerca|organico)\b/i,
      /\blocal seo\b/i,
      /\bkeyword research\b/i,
      /\bsearch console\b/i,
      /\bottimizzare un sito per google\b/i,
      /\bseo specialist\b/i,
    ],
  },
  {
    id: 'google-ads',
    label: 'SEM e Google Ads',
    categoryId: 'cat-sem-google-ads',
    subcategoryIds: ['sub-google-ads'],
    tag: 'Google Ads',
    weight: 3,
    patterns: [
      /\bgoogle ads\b/i,
      /\badwords\b/i,
      /\bsem\b/i,
      /\bsearch engine marketing\b/i,
      /\bppc\b/i,
      /\bpay per click\b/i,
      /\bcampagne google\b/i,
    ],
  },
  {
    id: 'meta-ads',
    label: 'Meta Ads e Advertising',
    categoryId: 'cat-meta-ads',
    subcategoryIds: ['sub-meta-ads-sub'],
    tag: 'Meta Ads',
    weight: 3,
    patterns: [
      /\bmeta ads\b/i,
      /\bfacebook ads\b/i,
      /\binstagram ads\b/i,
      /\btiktok ads\b/i,
      /\blinkedin ads\b/i,
      /\badvertising\b/i,
      /\bpubblicita online\b/i,
      /\bpubblicita su facebook\b/i,
      /\bpubblicita su instagram\b/i,
      /\bmedia buying\b/i,
      /\bremarketing\b/i,
      /\bretargeting\b/i,
    ],
  },
  {
    id: 'social-media',
    label: 'Social media marketing',
    categoryId: 'cat-social-media-marketing',
    subcategoryIds: ['sub-instagram'],
    tag: 'Social Media',
    weight: 3,
    patterns: [
      /\bsocial media marketing\b/i,
      /\bsocial media manager\b/i,
      /\bsocial media strategy\b/i,
      /\bsocial listening\b/i,
      /\bsocial selling\b/i,
      /\binstagram marketing\b/i,
      /\bfacebook marketing\b/i,
      /\btiktok marketing\b/i,
      /\bpagina facebook\b/i,
      /\bgruppi facebook\b/i,
      /\bpost facebook\b/i,
      /\byoutube marketing\b/i,
      /\binfluencer marketing\b/i,
      /\bcommunity manager\b/i,
    ],
  },
  {
    id: 'copywriting',
    label: 'Copywriting',
    categoryId: 'cat-copywriting',
    tag: 'Copywriting',
    weight: 3,
    patterns: [
      /\bcopywriting\b/i,
      /\bcopywriter\b/i,
      /\bscrittura persuasiva\b/i,
      /\bdirect response\b/i,
      /\bstorytelling\b/i,
      /\btesti persuasivi\b/i,
      /\bemail persuasive\b/i,
      /\blanding page\b/i,
    ],
  },
  {
    id: 'content-marketing',
    label: 'Content marketing',
    categoryId: 'cat-content-marketing',
    tag: 'Content Marketing',
    weight: 3,
    patterns: [
      /\bcontent marketing\b/i,
      /\bcontent manager\b/i,
      /\bcontent strategy\b/i,
      /\bpiano editoriale\b/i,
      /\bblogging\b/i,
      /\binbound marketing\b/i,
    ],
  },
  {
    id: 'growth-funnel',
    label: 'Growth hacking e Funnel',
    categoryId: 'cat-marketing-automation',
    subcategoryIds: ['sub-funnel-marketing', 'sub-lead-generation'],
    tag: 'Growth & Funnel',
    weight: 3,
    patterns: [
      /\bgrowth hacking\b/i,
      /\bgrowth marketing\b/i,
      /\bfunnel marketing\b/i,
      /\bmarketing automation\b/i,
      /\blead generation\b/i,
      /\bcustomer journey\b/i,
      /\bconversion rate\b/i,
      /\bcro\b/i,
      /\bacquisizione clienti\b/i,
    ],
  },
  {
    id: 'personal-branding',
    label: 'Personal branding',
    categoryId: 'cat-personal-branding',
    subcategoryIds: ['sub-linkedin-pb'],
    tag: 'Personal Branding',
    weight: 3,
    patterns: [
      /\bpersonal branding\b/i,
      /\bpersonal brand\b/i,
      /\blinkedin\b/i,
      /\bbrand identity\b/i,
      /\bbrand positioning\b/i,
    ],
  },
  {
    id: 'email-marketing',
    label: 'Email marketing',
    categoryId: 'cat-email-marketing',
    subcategoryIds: ['sub-newsletter'],
    tag: 'Email Marketing',
    weight: 3,
    patterns: [
      /\bemail marketing\b/i,
      /\bnewsletter\b/i,
      /\bmailing list\b/i,
      /\bmailchimp\b/i,
      /\bactivecampaign\b/i,
      /\bklaviyo\b/i,
    ],
  },
  {
    id: 'ecommerce',
    label: 'E-commerce',
    categoryId: 'cat-ecommerce',
    subcategoryIds: ['sub-cro'],
    tag: 'E-commerce',
    weight: 2,
    patterns: [
      /\be commerce\b/i,
      /\becommerce\b/i,
      /\bshopify\b/i,
      /\bwoocommerce\b/i,
      /\bnegozio online\b/i,
      /\bvendere online\b/i,
      /\bamazon fba\b/i,
      /\bamazon seo\b/i,
    ],
  },
  {
    id: 'analytics',
    label: 'Web Analytics e GA4',
    categoryId: 'cat-analytics',
    subcategoryIds: ['sub-ga4'],
    tag: 'Web Analytics',
    weight: 3,
    patterns: [
      /\bgoogle analytics\b/i,
      /\bga4\b/i,
      /\bweb analytics\b/i,
      /\btag manager\b/i,
      /\blooker studio\b/i,
      /\bdigital analytics\b/i,
    ],
  },
  {
    id: 'digital-marketing',
    label: 'Digital marketing',
    categoryId: 'cat-digital-marketing',
    subcategoryIds: ['sub-strategie-digitali'],
    tag: 'Digital Marketing',
    weight: 2,
    patterns: [
      /\bdigital marketing\b/i,
      /\bweb marketing\b/i,
      /\bmarketing digitale\b/i,
      /\bmarketing strategico\b/i,
      /\bmarketing mix\b/i,
      /\bpiano di marketing\b/i,
      /\bmarketing turistico\b/i,
      /\bmarketing culturale\b/i,
      /\baffiliate marketing\b/i,
    ],
  },
  {
    id: 'ai-marketing',
    label: 'AI Marketing',
    categoryId: 'cat-ai-marketing',
    tag: 'AI Marketing',
    weight: 2,
    patterns: [
      /\bai marketing\b/i,
      /\bprompt engineering\b/i,
      /\bchatgpt\b.{0,30}\b(marketing|business|copy|contenuti|seo|social)\b/i,
      /\bintelligenza artificiale\b.{0,35}\b(marketing|business|copy|contenuti|seo|social|aziende)\b/i,
    ],
  },
  {
    id: 'web-canva',
    label: 'Creazione siti e visual',
    categoryId: 'cat-web-creation',
    tag: 'WordPress & Visual',
    weight: 2,
    patterns: [
      /\bwordpress\b/i,
      /\bcanva\b/i,
      /\belementor\b/i,
    ],
  },
  {
    id: 'cybersecurity-osint',
    label: 'Cybersecurity & OSINT',
    categoryId: 'cat-cybersecurity-osint',
    subcategoryIds: ['sub-cybersecurity-base', 'sub-osint-dark-web'],
    tag: 'Cybersecurity',
    weight: 3,
    patterns: [
      /\bcybersecurity\b/i,
      /\bcyber security\b/i,
      /\bsicurezza informatica\b/i,
      /\bosint\b/i,
      /\bopen source intelligence\b/i,
      /\bdark web\b/i,
      /\bdeep web\b/i,
      /\bethical hacking\b/i,
      /\bpenetration testing\b/i,
      /\bpentest\b/i,
      /\bcyber risk\b/i,
      /\bnis ?2\b/i,
      /\bsocial engineering\b/i,
      /\bthreat intelligence\b/i,
      /\bopsec\b/i,
      /\bdata breach\b/i,
    ],
  },
];

const EXCLUDED_NON_MARKETING_PATTERNS: { reason: string; pattern: RegExp }[] = [
  {
    reason: 'Contenuto di salute, benessere, meditazione o crescita personale non legato al digital marketing',
    pattern: /\b(meditare|monaco|shaolin|guarire|invecchiamento|seduzione|coppia|relazione|felicita|yoga|pilates|nutrizione|dieta|fitness|ipnosi|autostima|ansia|mindfulness)\b/i,
  },
  {
    reason: 'Contenuto amministrativo, fiscale, contabile o legale',
    pattern: /\b(adempimenti fiscali|contabilita|bilancio|busta paga|partita iva|fiscale|diritto|sicurezza sul lavoro|haccp|gdpr avvocati)\b/i,
  },
  {
    reason: 'Contenuto di finanza personale, trading o mercati finanziari',
    pattern: /\b(trading|forex|criptovalute|bitcoin|investire in borsa|azioni|opzioni binarie|immobiliare)\b/i,
  },
  {
    reason: 'Contenuto scolastico, linguistico, musicale, culinario o office generico',
    pattern: /\b(lingua inglese|lingua francese|lingua spagnola|lingua tedesca|matematica|chitarra|pianoforte|canto|dizione|cucina|pasticceria|pittura|disegno tecnico|pacchetto office|microsoft word|excel base|powerpoint|ricerca del lavoro)\b/i,
  },
];

export function normalizeForTopicMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_/.,:;!?()'"’“”]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface TopicEvaluationResult {
  relevant: boolean;
  score: number;
  matchedTopics: string[];
  categoryIds: string[];
  subcategoryIds: string[];
  tags: string[];
  excludedReason: string | null;
}

/**
 * Evaluates strictly whether a candidate course URL/title/description belongs exclusively
 * to Digital Marketing, SEO, Advertising, Copywriting, Growth Hacking, Personal Branding,
 * Social Media Marketing, Content/Email Marketing, E-commerce, Analytics or AI Marketing.
 */
export function evaluateDigitalMarketingRelevance(input: {
  url: string;
  title?: string;
  description?: string;
}): TopicEvaluationResult {
  let slugPart = '';
  try {
    slugPart = new URL(input.url).pathname;
  } catch {
    slugPart = input.url;
  }

  const normalizedSlug = normalizeForTopicMatch(slugPart);
  const normalizedTitle = normalizeForTopicMatch(input.title ?? '');
  const normalizedDesc = normalizeForTopicMatch(input.description ?? '');
  const primaryText = `${normalizedSlug} ${normalizedTitle}`.trim();
  const fullText = `${primaryText} ${normalizedDesc}`.trim();

  for (const rule of EXCLUDED_NON_MARKETING_PATTERNS) {
    if (rule.pattern.test(primaryText)) {
      return {
        relevant: false,
        score: 0,
        matchedTopics: [],
        categoryIds: [],
        subcategoryIds: [],
        tags: [],
        excludedReason: rule.reason,
      };
    }
  }

  const matchedTopics: string[] = [];
  const categorySet = new Set<string>();
  const subcategorySet = new Set<string>();
  const tagSet = new Set<string>();
  let score = 0;

  for (const rule of TOPIC_RULES) {
    const matchedInPrimary = rule.patterns.some((p) => p.test(primaryText));
    const matchedInFull = matchedInPrimary || rule.patterns.some((p) => p.test(fullText));
    if (matchedInFull) {
      matchedTopics.push(rule.label);
      categorySet.add(rule.categoryId);
      rule.subcategoryIds?.forEach((s) => subcategorySet.add(s));
      tagSet.add(rule.tag);
      // Higher confidence when the topic appears directly in URL slug or course title
      score += matchedInPrimary ? rule.weight : Math.max(1, rule.weight - 1);
    }
  }

  // When a page title is provided (second-stage check), require a topic signal in title or description too
  // so login/redirect pages on a marketing-looking URL can never pass.
  const titleDescText = `${normalizedTitle} ${normalizedDesc}`.trim();
  const hasTitleDescMatch =
    !normalizedTitle ||
    TOPIC_RULES.some((rule) => rule.patterns.some((p) => p.test(titleDescText)));

  // Require at least score >= 2 (strong domain match, never accidental single-word noise)
  const relevant = score >= 2 && categorySet.size > 0 && hasTitleDescMatch;
  if (
    relevant &&
    categorySet.size === 1 &&
    !categorySet.has('cat-digital-marketing') &&
    !categorySet.has('cat-cybersecurity-osint')
  ) {
    categorySet.add('cat-digital-marketing');
  }

  return {
    relevant,
    score,
    matchedTopics,
    categoryIds: Array.from(categorySet).slice(0, 3),
    subcategoryIds: Array.from(subcategorySet).slice(0, 4),
    tags: Array.from(tagSet).slice(0, 5),
    excludedReason: relevant ? null : 'Argomento fuori dai criteri tematici di digital marketing selezionati',
  };
}

export interface ExtractedRemoteCourse {
  title: string;
  originalDescription: string;
  imageUrl: string | null;
  hasCorsiPreviewPlayer: boolean;
  embedVideoUrl: string | null;
  price: number | null;
  duration: string | null;
  durationHours: number | null;
  instructor: string | null;
  level: CourseLevel;
  format: CourseFormat;
  rating: number | null;
  reviewCount: number | null;
  syllabus: string[];
}

function cleanPageTitle(raw: string, source: CourseSource): string {
  let cleaned = sanitizePlainText(raw);
  if (source === 'corsi-it') {
    cleaned = cleaned.replace(/\s*[|\-–]\s*Corsi\.it.*$/i, '').trim();
  } else {
    cleaned = cleaned.replace(/\s*[|\-–]\s*Lezione[\s-]?Online.*$/i, '').trim();
  }
  return cleaned;
}

/**
 * Pure Cheerio HTML extractor for Corsi.it and Lezione Online course pages.
 */
export function extractCourseMetadataFromHtml(
  source: CourseSource,
  _pageUrl: string,
  html: string
): ExtractedRemoteCourse | null {
  const $ = cheerio.load(html);

  const rawTitle =
    (source === 'corsi-it' ? $('h1').first().text().trim() : '') ||
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('h1').first().text().trim() ||
    $('title').text().trim();

  const title = cleanPageTitle(rawTitle, source);
  if (!title || title.length < 8) return null;
  if (/^(login|accedi|registrati|sign in|404|pagina non trovata|home|corsi\.it)$/i.test(title.trim())) {
    return null;
  }

  const rawDesc =
    $('meta[name="description"]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    $('p').first().text().trim() ||
    '';
  const originalDescription = sanitizePlainText(rawDesc).slice(0, 900);

  const posterImg = $('#course-player').attr('poster')?.trim() || null;
  const ogImg = $('meta[property="og:image"]').attr('content')?.trim() || null;
  const rawImg =
    (source === 'corsi-it' && posterImg && posterImg.startsWith('https://') ? posterImg : null) ||
    ogImg ||
    posterImg ||
    null;
  const isGenericSiteLogo = Boolean(rawImg && /corsi-og-image\.png|default-logo|placeholder/i.test(rawImg));
  const imageUrl = rawImg && rawImg.startsWith('https://') && !isGenericSiteLogo ? rawImg : null;

  const hasCorsiPreviewPlayer =
    source === 'corsi-it' && Boolean($('#course-player').attr('data-src')?.trim().startsWith('https://'));

  let embedVideoUrl: string | null = null;
  if (source === 'lezione-online') {
    $('iframe').each((_i, el) => {
      if (embedVideoUrl) return;
      const src = ($(el).attr('src') || $(el).attr('data-src') || '').trim();
      const safe = getSafeVideoEmbedUrl(src);
      if (safe) {
        embedVideoUrl = safe;
      }
    });
  }

  let price: number | null = null;
  let instructor: string | null = null;
  let rating: number | null = null;
  let reviewCount: number | null = null;

  // Parse JSON-LD structured data when published by the source
  $('script[type="application/ld+json"]').each((_i, el) => {
    const rawJson = $(el).html();
    if (!rawJson) return;
    try {
      const parsed = JSON.parse(rawJson);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
        ? parsed['@graph']
        : [parsed];
      for (const node of items) {
        if (!node || typeof node !== 'object') continue;
        if (price === null && node.offers) {
          const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
          const candidate = offer?.price ?? offer?.lowPrice;
          if (candidate !== undefined) {
            const normalized = normalizePrice(candidate);
            if (normalized !== null) price = normalized;
          }
        }
        if (!instructor && node.author?.name) {
          instructor = sanitizePlainText(String(node.author.name));
        }
        if (!instructor && node.instructor?.name) {
          instructor = sanitizePlainText(String(node.instructor.name));
        }
        if (rating === null && node.aggregateRating?.ratingValue) {
          const r = Number(node.aggregateRating.ratingValue);
          if (Number.isFinite(r) && r > 0 && r <= 5) rating = Math.round(r * 10) / 10;
        }
        if (reviewCount === null && (node.aggregateRating?.reviewCount || node.aggregateRating?.ratingCount)) {
          const c = Number(node.aggregateRating.reviewCount ?? node.aggregateRating.ratingCount);
          if (Number.isFinite(c) && c > 0) reviewCount = Math.round(c);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  // Fallback price extraction from visible meta / body snippet
  if (price === null) {
    const metaPrice = $('meta[property="product:price:amount"]').attr('content');
    if (metaPrice) price = normalizePrice(metaPrice);
  }

  // Extract duration pattern if visible
  const bodyText = sanitizePlainText($('body').text()).slice(0, 12_000);
  const durMatch = bodyText.match(/\b(\d{1,2}\s*h\s*\d{1,2}\s*m|\d{1,2}\s*ore(?:\s*e\s*\d{1,2}\s*min)?)\b/i);
  const duration = durMatch ? durMatch[1].replace(/\s+/g, ' ').trim() : null;
  const durationHours = parseDurationHours(duration);

  // Detect level from title/description
  const levelHaystack = `${title} ${originalDescription}`.toLowerCase();
  let level: CourseLevel = 'Tutti i livelli';
  if (/\bavanzat[oa]\b/.test(levelHaystack)) {
    level = 'Avanzato';
  } else if (/\bintermedi[oa]\b/.test(levelHaystack)) {
    level = 'Intermedio';
  } else if (/\b(base|principianti|da zero|fondamentale)\b/.test(levelHaystack)) {
    level = 'Base';
  }

  // Extract short syllabus headings if present
  const syllabus: string[] = [];
  $('h2, h3').each((_i, el) => {
    if (syllabus.length >= 4) return;
    const heading = sanitizePlainText($(el).text());
    if (
      heading.length >= 12 &&
      heading.length <= 110 &&
      !/recensioni|cookie|privacy|domande frequenti|corsi correlati|iscriviti|chi siamo/i.test(heading) &&
      heading.toLowerCase() !== title.toLowerCase()
    ) {
      if (!syllabus.includes(heading)) syllabus.push(heading);
    }
  });

  return {
    title,
    originalDescription,
    imageUrl,
    hasCorsiPreviewPlayer,
    embedVideoUrl,
    price,
    duration,
    durationHours,
    instructor,
    level,
    format: 'Video on-demand',
    rating,
    reviewCount,
    syllabus,
  };
}

/**
 * Generates an improved, persuasive yet honest Italian editorial description
 * strictly grounded in the real verified course metadata.
 */
export function buildPersuasiveItalianDescription(params: {
  title: string;
  originalDescription: string;
  sourceName: 'Corsi.it' | 'Lezione Online';
  matchedTopics: string[];
  instructor: string | null;
  duration: string | null;
}): string {
  const topicsLabel =
    params.matchedTopics.length > 0
      ? params.matchedTopics.slice(0, 3).join(', ')
      : 'digital marketing';

  const cleanOrig = params.originalDescription
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '');

  const introByInstructor = params.instructor
    ? `Curato da ${params.instructor} su ${params.sourceName}`
    : `Disponibile on-demand su ${params.sourceName}`;
  const durationClause = params.duration ? ` (${params.duration})` : '';

  if (cleanOrig.length >= 60) {
    const snippet = cleanOrig.length > 260 ? `${cleanOrig.slice(0, 257).trim()}...` : cleanOrig;
    return `${introByInstructor}${durationClause}, questo percorso dedicato a ${topicsLabel} trasforma la teoria in metodo operativo concreto. ${snippet}. Ideale per chi vuole applicare subito strategie chiare, misurabili e aggiornate ai propri progetti digitali.`;
  }

  return `${introByInstructor}${durationClause}, «${params.title}» offre un percorso pratico e strutturato nell’area ${topicsLabel}. Pensato per chi desidera passare dall’improvvisazione a un metodo replicabile, permette di approfondire strumenti e strategie operative direttamente sulla piattaforma ufficiale.`;
}

/**
 * Automated weekly discovery is strictly limited to Corsi.it and Lezione Online.
 * Udemy courses are intentionally excluded and must only be added manually by the user.
 */
export const AUTO_SYNC_ALLOWED_SOURCES = ['corsi-it', 'lezione-online'] as const;
export type AutoSyncCourseSource = (typeof AUTO_SYNC_ALLOWED_SOURCES)[number];

export function sanitizeWeeklySyncSources(sources?: readonly string[] | null): AutoSyncCourseSource[] {
  const allowed = new Set<string>(AUTO_SYNC_ALLOWED_SOURCES);
  const filtered = Array.from(
    new Set((sources ?? []).filter((s): s is AutoSyncCourseSource => allowed.has(s)))
  );
  return filtered.length > 0 ? filtered : [...AUTO_SYNC_ALLOWED_SOURCES];
}

export const DEFAULT_WEEKLY_SYNC_CONFIG: WeeklySyncConfig = {
  enabled: true,
  intervalDays: 7,
  maxNewPerRun: 4,
  sources: [...AUTO_SYNC_ALLOWED_SOURCES],
};

export function computeNextWeeklyRun(
  lastRunAt: string | null,
  intervalDays: number,
  now: Date = new Date()
): string {
  const safeDays = Math.min(30, Math.max(1, Math.round(intervalDays || 7)));
  const baseMs = lastRunAt ? Date.parse(lastRunAt) : now.getTime();
  const safeBase = Number.isFinite(baseMs) ? baseMs : now.getTime();
  return new Date(safeBase + safeDays * 24 * 60 * 60 * 1000).toISOString();
}

export function isWeeklySyncDue(
  config: WeeklySyncConfig,
  lastRunAt: string | null,
  now: Date = new Date()
): boolean {
  if (!config.enabled) return false;
  if (!lastRunAt) return false; // Wait for initial scheduled window or explicit admin run
  const nextRunMs = Date.parse(computeNextWeeklyRun(lastRunAt, config.intervalDays, now));
  return Number.isFinite(nextRunMs) && now.getTime() >= nextRunMs;
}
