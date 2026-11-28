import { SITE_CONFIG } from '../config/siteConfig';
import {
  EDITORIAL_ARTICLES,
  GLOSSARY_TERMS,
  HOME_FAQS,
  HOW_TO_CHOOSE_FAQS,
  HOW_TO_CHOOSE_STEPS,
  type FaqEntry,
} from '../data/editorialContent';
import type { Book, Category, Course } from '../types/models';

export const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/hero_digital_academy_1795772183193.jpg';
export const DEFAULT_OG_IMAGE_ALT =
  'Corsi Digital Marketing online – Portale editoriale italiano di corsi online e manuali di digital marketing';

export interface SeoCatalogSnapshot {
  categories: Category[];
  courses: Course[];
  books: Book[];
}

export interface RouteSeoPayload {
  statusCode: number;
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  jsonLd: Record<string, unknown>;
  noscriptHtml: string;
}

export function normalizeOrigin(rawOrigin: string): string {
  return rawOrigin.replace(/\/+$/, '');
}

export function toAbsoluteUrl(urlOrPath: string, origin: string): string {
  const cleanOrigin = normalizeOrigin(origin);
  if (/^https?:\/\//i.test(urlOrPath)) {
    return urlOrPath;
  }
  const normalizedPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${cleanOrigin}${normalizedPath}`;
}

/**
 * Trims meta descriptions cleanly to 120-158 chars without cutting mid-word.
 */
export function clampMetaDescription(text: string, maxLen = 158): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 90 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:–—-]+$/, '').trim()}…`;
}

/**
 * Converts numeric course duration hours to Schema.org ISO 8601 duration (e.g. 12.5 -> PT12H30M).
 */
export function hoursToIsoDuration(hours: number | null | undefined): string | null {
  if (hours === null || hours === undefined || !Number.isFinite(hours) || hours <= 0) {
    return null;
  }
  const wholeHours = Math.floor(hours);
  const mins = Math.round((hours - wholeHours) * 60);
  if (wholeHours === 0 && mins === 0) return null;
  const hPart = wholeHours > 0 ? `${wholeHours}H` : '';
  const mPart = mins > 0 ? `${mins}M` : '';
  return `PT${hPart}${mPart}`;
}

/**
 * Parses page count from Italian book format strings (e.g. "Copertina flessibile · 272 pagine").
 */
export function parseBookPageCount(format: string | null | undefined): number | null {
  if (!format) return null;
  const match = format.match(/(\d{2,4})\s*pagin/i);
  if (!match) return null;
  const count = Number(match[1]);
  return Number.isFinite(count) && count > 0 ? count : null;
}

/**
 * Returns a valid ISBN-10 when the Amazon ASIN is a standard 10-char book ISBN (not B0... ASIN).
 */
export function extractIsbn10(asin: string | null | undefined): string | null {
  if (!asin) return null;
  const clean = asin.trim().toUpperCase();
  if (/^\d{9}[\dX]$/.test(clean)) {
    return clean;
  }
  return null;
}

export function getCourseCanonicalPath(course: Course, categories: Category[]): string {
  const primaryCategory = categories.find((c) => c.id === course.categoryIds[0]);
  return primaryCategory ? `/corsi/${primaryCategory.slug}/${course.slug}` : `/corsi/${course.slug}`;
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildOrganizationSchema(origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  return {
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: SITE_CONFIG.name,
    url: `${base}/`,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, base),
    },
    description:
      'Portale editoriale e comparativo indipendente in lingua italiana dedicato a corsi online e manuali di digital marketing.',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'editorial support',
      url: `${base}/contatti`,
      availableLanguage: ['Italian'],
    },
    areaServed: {
      '@type': 'Country',
      name: 'Italy',
    },
    publishingPrinciples: `${base}/disclaimer-affiliazioni`,
    knowsAbout: [
      'Digital Marketing',
      'SEO (Search Engine Optimization)',
      'GEO (Generative Engine Optimization)',
      'AEO (Answer Engine Optimization)',
      'SEM e Google Ads',
      'Meta Ads e Social Advertising',
      'Social Media Marketing',
      'Copywriting e Content Marketing',
      'Email Marketing e Marketing Automation',
      'E-commerce e CRO',
      'Web Analytics e Google Analytics 4',
      'Personal Branding',
    ],
  };
}

export function buildWebSiteSchema(origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  return {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name: SITE_CONFIG.name,
    description: SITE_CONFIG.metaDescription,
    inLanguage: 'it-IT',
    publisher: { '@id': `${base}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${base}/corsi?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(
  items: { name: string; url: string }[],
  idSuffix?: string
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    ...(idSuffix ? { '@id': idSuffix } : {}),
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqPageSchema(faqs: FaqEntry[], pageUrl?: string): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    ...(pageUrl ? { '@id': `${pageUrl}#faq` } : {}),
    inLanguage: 'it-IT',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHowToSchema(origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/come-scegliere`;
  return {
    '@type': 'HowTo',
    '@id': `${pageUrl}#howto`,
    name: 'Come scegliere il corso di digital marketing giusto in 5 passaggi',
    description:
      'Metodo pratico in cinque criteri per confrontare e scegliere un corso online di digital marketing adatto a livello, obiettivi e formato di studio.',
    inLanguage: 'it-IT',
    totalTime: 'PT10M',
    step: HOW_TO_CHOOSE_STEPS.map((step, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: step.title,
      text: step.detail,
      url: `${pageUrl}#passo-${idx + 1}`,
    })),
  };
}

export function buildRichCourseSchema(
  course: Course,
  categories: Category[],
  origin: string
): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const canonicalPath = getCourseCanonicalPath(course, categories);
  const pageUrl = `${base}${canonicalPath}`;
  const isoDuration = hoursToIsoDuration(course.durationHours);
  const courseCategories = categories.filter((c) => course.categoryIds.includes(c.id));

  const courseMode =
    course.format === 'Live online'
      ? 'online'
      : course.format === 'Misto (Video + Live)'
        ? 'blended'
        : 'online';

  const schema: Record<string, unknown> = {
    '@type': 'Course',
    '@id': `${pageUrl}#course`,
    name: course.title,
    description: course.rewrittenDescription,
    url: pageUrl,
    sameAs: course.originalUrl,
    image: toAbsoluteUrl(course.imageUrl, base),
    inLanguage: course.language === 'Italiano' ? 'it' : 'en',
    dateModified: course.updatedAt,
    provider: {
      '@type': 'Organization',
      name: course.sourceName,
      sameAs:
        course.source === 'corsi-it'
          ? 'https://www.corsi.it/'
          : course.source === 'lezione-online'
            ? 'https://www.lezione-online.it/'
            : 'https://www.udemy.com/',
    },
    publisher: { '@id': `${base}/#organization` },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode,
      inLanguage: course.language === 'Italiano' ? 'it' : 'en',
      ...(isoDuration ? { courseWorkload: isoDuration } : {}),
      ...(course.instructor
        ? {
            instructor: {
              '@type': 'Person',
              name: course.instructor,
            },
          }
        : {}),
    },
  };

  if (course.level) {
    schema.educationalLevel = course.level;
  }
  if (isoDuration) {
    schema.timeRequired = isoDuration;
  }
  if (course.syllabus.length > 0) {
    schema.teaches = course.syllabus;
  }
  if (courseCategories.length > 0) {
    schema.about = courseCategories.map((cat) => ({
      '@type': 'Thing',
      name: cat.name,
      url: `${base}/categorie/${cat.slug}`,
    }));
  }
  if (course.certificate === true) {
    schema.educationalCredentialAwarded = 'Attestato di partecipazione (verificare dettagli sulla piattaforma ufficiale)';
  }
  if (course.price !== null && Number.isFinite(course.price)) {
    schema.offers = {
      '@type': 'Offer',
      price: course.price.toFixed(2),
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: course.originalUrl,
      category: 'Paid',
    };
  }

  return schema;
}

export function buildRichBookSchema(book: Book, origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/guide-e-manuali#${book.slug}`;
  const isbn = extractIsbn10(book.asin);
  const pages = parseBookPageCount(book.format);

  return {
    '@type': 'Book',
    '@id': pageUrl,
    name: book.title,
    description: book.description,
    url: pageUrl,
    sameAs: book.originalUrl,
    image: toAbsoluteUrl(book.imageUrl, base),
    inLanguage: 'it',
    bookFormat: 'https://schema.org/Paperback',
    author: {
      '@type': 'Person',
      name: book.author,
    },
    ...(book.publisher
      ? {
          publisher: {
            '@type': 'Organization',
            name: book.publisher,
          },
        }
      : {}),
    ...(book.publicationDate ? { datePublished: book.publicationDate } : {}),
    ...(isbn ? { isbn } : {}),
    ...(pages ? { numberOfPages: pages } : {}),
  };
}

export function buildHomeJsonLdGraph(origin: string, catalog: SeoCatalogSnapshot): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const activeCourses = catalog.courses.filter((c) => c.isActive);
  const topFeatured = activeCourses.filter((c) => c.isRecommended || c.isFeatured).slice(0, 8);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'WebPage',
        '@id': `${base}/#webpage`,
        url: `${base}/`,
        name: SITE_CONFIG.metaTitle,
        description: SITE_CONFIG.metaDescription,
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        about: { '@id': `${base}/#organization` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'main section p'],
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${base}/#featured-courses`,
        name: 'Corsi di digital marketing consigliati in italiano',
        numberOfItems: topFeatured.length,
        itemListElement: topFeatured.map((course, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: course.title,
          url: `${base}${getCourseCanonicalPath(course, catalog.categories)}`,
        })),
      },
      buildFaqPageSchema(HOME_FAQS, `${base}/`),
    ],
  };
}

export function buildCatalogJsonLdGraph(
  origin: string,
  catalog: SeoCatalogSnapshot,
  activeCategory?: Category
): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pagePath = activeCategory ? `/categorie/${activeCategory.slug}` : '/corsi';
  const pageUrl = `${base}${pagePath}`;
  const activeCourses = catalog.courses.filter((c) => {
    if (!c.isActive) return false;
    if (activeCategory && !c.categoryIds.includes(activeCategory.id)) return false;
    return true;
  });

  const breadcrumbs = activeCategory
    ? [
        { name: 'Home', url: `${base}/` },
        { name: 'Categorie', url: `${base}/categorie` },
        { name: activeCategory.name, url: pageUrl },
      ]
    : [
        { name: 'Home', url: `${base}/` },
        { name: 'Tutti i corsi', url: pageUrl },
      ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: activeCategory
          ? `Corsi di ${activeCategory.name} online in italiano`
          : 'Catalogo completo dei corsi di digital marketing online',
        description: activeCategory
          ? activeCategory.description
          : 'Confronta corsi online di digital marketing in italiano per livello, durata, formato, attestato e piattaforma.',
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'main header p'],
        },
      },
      buildBreadcrumbSchema(breadcrumbs, `${pageUrl}#breadcrumb`),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#itemlist`,
        name: activeCategory ? `Corsi di ${activeCategory.name}` : 'Corsi online di digital marketing',
        numberOfItems: activeCourses.length,
        itemListElement: activeCourses.slice(0, 24).map((course, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${base}${getCourseCanonicalPath(course, catalog.categories)}`,
          name: course.title,
        })),
      },
    ],
  };
}

export function buildCategoriesJsonLdGraph(origin: string, catalog: SeoCatalogSnapshot): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/categorie`;
  const mainCategories = catalog.categories.filter((c) => c.parentId === null && c.isActive);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Categorie e sottocategorie del digital marketing',
        description:
          'Esplora tutte le 18 discipline del digital marketing: SEO, social media, Google Ads, Meta Ads, copywriting, email marketing, e-commerce e analytics.',
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbSchema(
        [
          { name: 'Home', url: `${base}/` },
          { name: 'Categorie', url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`
      ),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#categories`,
        name: '18 categorie di digital marketing',
        numberOfItems: mainCategories.length,
        itemListElement: mainCategories.map((cat, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: cat.name,
          description: cat.description,
          url: `${base}/categorie/${cat.slug}`,
        })),
      },
    ],
  };
}

export function buildCourseDetailJsonLdGraph(
  origin: string,
  course: Course,
  categories: Category[]
): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const canonicalPath = getCourseCanonicalPath(course, categories);
  const pageUrl = `${base}${canonicalPath}`;
  const primaryCategory = categories.find((c) => c.id === course.categoryIds[0]);

  const crumbs = [
    { name: 'Home', url: `${base}/` },
    { name: 'Corsi', url: `${base}/corsi` },
    ...(primaryCategory ? [{ name: primaryCategory.name, url: `${base}/categorie/${primaryCategory.slug}` }] : []),
    { name: course.title, url: pageUrl },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${course.title} – ${SITE_CONFIG.name}`,
        description: clampMetaDescription(course.rewrittenDescription),
        inLanguage: 'it-IT',
        dateModified: course.updatedAt,
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        mainEntity: { '@id': `${pageUrl}#course` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'article p'],
        },
      },
      buildBreadcrumbSchema(crumbs, `${pageUrl}#breadcrumb`),
      buildRichCourseSchema(course, categories, base),
    ],
  };
}

export function buildBooksJsonLdGraph(origin: string, books: Book[]): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/guide-e-manuali`;
  const activeBooks = books.filter((b) => b.isActive);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Guide e manuali di digital marketing in italiano',
        description:
          'Selezione editoriale di manuali in italiano su SEO, copywriting, social media, Google Ads, analytics ed e-commerce di Apogeo, Flaccovio, Hoepli, Tecniche Nuove, Maggioli, LSWR e Il Mulino.',
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbSchema(
        [
          { name: 'Home', url: `${base}/` },
          { name: 'Guide e manuali', url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`
      ),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#booklist`,
        name: 'Manuali italiani di digital marketing',
        numberOfItems: activeBooks.length,
        itemListElement: activeBooks.map((book, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: buildRichBookSchema(book, base),
        })),
      },
    ],
  };
}

export function buildHowToChooseJsonLdGraph(origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/come-scegliere`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `Come scegliere un corso di digital marketing – ${SITE_CONFIG.name}`,
        description:
          'Percorso guidato in 5 passaggi per scegliere il corso di digital marketing più adatto al tuo livello, obiettivo e formato di studio.',
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'ol li h2', 'ol li p'],
        },
      },
      buildBreadcrumbSchema(
        [
          { name: 'Home', url: `${base}/` },
          { name: 'Come scegliere', url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`
      ),
      buildHowToSchema(base),
      buildFaqPageSchema(HOW_TO_CHOOSE_FAQS, pageUrl),
    ],
  };
}

export function buildEditorialJsonLdGraph(origin: string): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}/editoriale`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `Guide pratiche, percorsi e glossario del digital marketing – ${SITE_CONFIG.name}`,
        description:
          'Approfondimenti editoriali, percorsi per principianti e professionisti e glossario essenziale di SEO, GEO, AEO, advertising e analytics.',
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbSchema(
        [
          { name: 'Home', url: `${base}/` },
          { name: 'Sezione editoriale', url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`
      ),
      ...EDITORIAL_ARTICLES.map((article) => ({
        '@type': 'Article',
        '@id': `${pageUrl}#${article.slug}`,
        headline: article.title,
        description: article.summary,
        datePublished: article.publishedAt,
        dateModified: article.publishedAt,
        inLanguage: 'it-IT',
        timeRequired: `PT${article.readingMinutes}M`,
        articleSection: article.type,
        url: `${pageUrl}#${article.slug}`,
        author: { '@id': `${base}/#organization` },
        publisher: { '@id': `${base}/#organization` },
        image: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, base),
      })),
      {
        '@type': 'DefinedTermSet',
        '@id': `${pageUrl}#glossario`,
        name: 'Glossario del digital marketing in italiano',
        description:
          'Definizioni chiare e sintetiche dei termini fondamentali del digital marketing, SEO, GEO, AEO, advertising e web analytics.',
        inLanguage: 'it-IT',
        url: `${pageUrl}#glossario`,
        hasDefinedTerm: GLOSSARY_TERMS.map((term) => ({
          '@type': 'DefinedTerm',
          name: term.term,
          description: term.definition,
          inDefinedTermSet: `${pageUrl}#glossario`,
        })),
      },
    ],
  };
}

export function buildStaticPageJsonLdGraph(
  origin: string,
  canonicalPath: string,
  title: string,
  description: string,
  pageType: 'WebPage' | 'ContactPage' = 'WebPage'
): Record<string, unknown> {
  const base = normalizeOrigin(origin);
  const pageUrl = `${base}${canonicalPath}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(base),
      buildWebSiteSchema(base),
      {
        '@type': pageType,
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${title} – ${SITE_CONFIG.name}`,
        description,
        inLanguage: 'it-IT',
        isPartOf: { '@id': `${base}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbSchema(
        [
          { name: 'Home', url: `${base}/` },
          { name: title, url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`
      ),
    ],
  };
}

function buildNoscriptSummary(
  h1: string,
  summary: string,
  origin: string,
  links: { label: string; href: string }[] = []
): string {
  const base = normalizeOrigin(origin);
  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Tutti i corsi', href: '/corsi' },
    { label: 'Categorie', href: '/categorie' },
    { label: 'Guide e manuali', href: '/guide-e-manuali' },
    { label: 'Come scegliere', href: '/come-scegliere' },
    { label: 'Editoriale e glossario', href: '/editoriale' },
    { label: 'Sitemap XML', href: '/sitemap.xml' },
    { label: 'LLMs.txt', href: '/llms.txt' },
  ];
  const itemLinksHtml =
    links.length > 0
      ? `<ul>${links
          .slice(0, 20)
          .map((l) => `<li><a href="${escapeHtmlAttr(toAbsoluteUrl(l.href, base))}">${escapeHtmlAttr(l.label)}</a></li>`)
          .join('')}</ul>`
      : '';

  return `<noscript data-seo-fallback="true"><main><h1>${escapeHtmlAttr(h1)}</h1><p>${escapeHtmlAttr(
    summary
  )}</p>${itemLinksHtml}<nav aria-label="Navigazione portale"><ul>${navLinks
    .map((l) => `<li><a href="${escapeHtmlAttr(toAbsoluteUrl(l.href, base))}">${escapeHtmlAttr(l.label)}</a></li>`)
    .join('')}</ul></nav></main></noscript>`;
}

const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_FOLLOW_ROBOTS = 'noindex, follow';
const NOINDEX_NOFOLLOW_ROBOTS = 'noindex, nofollow';

/**
 * Resolves full server-side SEO/GEO/AEO metadata + JSON-LD + HTTP status for any route.
 */
export function resolveRouteSeo(
  rawPathname: string,
  queryParams: Record<string, unknown>,
  origin: string,
  catalog: SeoCatalogSnapshot
): RouteSeoPayload {
  const base = normalizeOrigin(origin);
  const pathname = rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '');
  const defaultOgImage = toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, base);
  const hasFacetedQuery = Object.keys(queryParams).some((key) =>
    ['q', 'categoria', 'livello', 'fonte', 'prezzo', 'durata', 'ordina'].includes(key)
  );

  // 1. Homepage
  if (pathname === '/') {
    const activeCourses = catalog.courses.filter((c) => c.isActive);
    return {
      statusCode: 200,
      title: SITE_CONFIG.metaTitle,
      description: clampMetaDescription(SITE_CONFIG.metaDescription),
      canonicalPath: '/',
      canonicalUrl: `${base}/`,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      jsonLd: buildHomeJsonLdGraph(base, catalog),
      noscriptHtml: buildNoscriptSummary(
        SITE_CONFIG.heroHeadline,
        SITE_CONFIG.metaDescription,
        base,
        activeCourses.slice(0, 12).map((c) => ({
          label: `${c.title} (${c.sourceName})`,
          href: getCourseCanonicalPath(c, catalog.categories),
        }))
      ),
    };
  }

  // 2. Full Course Catalog (/corsi)
  if (pathname === '/corsi') {
    const title = `Tutti i corsi di digital marketing online – ${SITE_CONFIG.name}`;
    const description = clampMetaDescription(
      `Confronta ${catalog.courses.filter((c) => c.isActive).length} corsi online di SEO, social media, Google Ads, Meta Ads, copywriting, email marketing ed e-commerce in italiano.`
    );
    return {
      statusCode: 200,
      title,
      description,
      canonicalPath: '/corsi',
      canonicalUrl: `${base}/corsi`,
      robots: hasFacetedQuery ? NOINDEX_FOLLOW_ROBOTS : INDEX_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      jsonLd: buildCatalogJsonLdGraph(base, catalog),
      noscriptHtml: buildNoscriptSummary(
        'Tutti i corsi di digital marketing online',
        description,
        base,
        catalog.courses
          .filter((c) => c.isActive)
          .map((c) => ({
            label: `${c.title} – ${c.sourceName}`,
            href: getCourseCanonicalPath(c, catalog.categories),
          }))
      ),
    };
  }

  // 3. Categories Hub (/categorie)
  if (pathname === '/categorie') {
    const title = `Categorie e sottocategorie del digital marketing – ${SITE_CONFIG.name}`;
    const description = clampMetaDescription(
      'Esplora tutte le 18 categorie del digital marketing: SEO, social media, Google Ads, Meta Ads, copywriting, email marketing, e-commerce e analytics.'
    );
    const mainCats = catalog.categories.filter((c) => c.parentId === null && c.isActive);
    return {
      statusCode: 200,
      title,
      description,
      canonicalPath: '/categorie',
      canonicalUrl: `${base}/categorie`,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      jsonLd: buildCategoriesJsonLdGraph(base, catalog),
      noscriptHtml: buildNoscriptSummary(
        'Categorie e tassonomia del digital marketing',
        description,
        base,
        mainCats.map((cat) => ({ label: cat.name, href: `/categorie/${cat.slug}` }))
      ),
    };
  }

  // 4. Category Detail (/categorie/:categorySlug)
  const catMatch = pathname.match(/^\/categorie\/([^/]+)$/);
  if (catMatch) {
    const catSlug = decodeURIComponent(catMatch[1]);
    const category = catalog.categories.find((c) => c.slug === catSlug && c.isActive);
    if (category) {
      const catCourses = catalog.courses.filter((c) => c.isActive && c.categoryIds.includes(category.id));
      const title = `Corsi di ${category.name} online in italiano – ${SITE_CONFIG.name}`;
      const description = clampMetaDescription(
        `${category.description} Confronta programmi, durata, livello e piattaforme dei corsi di ${category.name}.`
      );
      return {
        statusCode: 200,
        title,
        description,
        canonicalPath: `/categorie/${category.slug}`,
        canonicalUrl: `${base}/categorie/${category.slug}`,
        robots: hasFacetedQuery ? NOINDEX_FOLLOW_ROBOTS : INDEX_ROBOTS,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogImageAlt: `Corsi online di ${category.name} su ${SITE_CONFIG.name}`,
        jsonLd: buildCatalogJsonLdGraph(base, catalog, category),
        noscriptHtml: buildNoscriptSummary(
          `Corsi di ${category.name} online`,
          description,
          base,
          catCourses.map((c) => ({
            label: `${c.title} (${c.sourceName})`,
            href: getCourseCanonicalPath(c, catalog.categories),
          }))
        ),
      };
    }
  }

  // 5. Course Detail (/corsi/:slug or /corsi/:categorySlug/:slug)
  const courseMatch = pathname.match(/^\/corsi\/(?:([^/]+)\/)?([^/]+)$/);
  if (courseMatch) {
    const slug = decodeURIComponent(courseMatch[2]);
    const course = catalog.courses.find((c) => c.slug === slug && c.isActive);
    if (course) {
      const canonicalPath = getCourseCanonicalPath(course, catalog.categories);
      const title = `${course.title} – ${SITE_CONFIG.name}`;
      const description = clampMetaDescription(course.rewrittenDescription);
      return {
        statusCode: 200,
        title,
        description,
        canonicalPath,
        canonicalUrl: `${base}${canonicalPath}`,
        robots: INDEX_ROBOTS,
        ogType: 'article',
        ogImage: toAbsoluteUrl(course.imageUrl, base),
        ogImageAlt: `${course.title} – corso online su ${course.sourceName}`,
        jsonLd: buildCourseDetailJsonLdGraph(base, course, catalog.categories),
        noscriptHtml: buildNoscriptSummary(course.title, course.rewrittenDescription, base, [
          { label: `Vai al corso su ${course.sourceName}`, href: course.affiliateUrl },
          { label: 'Torna al catalogo corsi', href: '/corsi' },
        ]),
      };
    }
  }

  // 6. Books (/guide-e-manuali)
  if (pathname === '/guide-e-manuali') {
    const activeBooks = catalog.books.filter((b) => b.isActive);
    const title = `Guide e manuali di digital marketing in italiano – ${SITE_CONFIG.name}`;
    const description = clampMetaDescription(
      `Selezione di ${activeBooks.length} libri e manuali italiani su SEO, social media, copywriting, ads ed e-commerce: Apogeo, Flaccovio, Hoepli, Tecniche Nuove, Maggioli, LSWR e Il Mulino.`
    );
    return {
      statusCode: 200,
      title,
      description,
      canonicalPath: '/guide-e-manuali',
      canonicalUrl: `${base}/guide-e-manuali`,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: 'Manuali e libri italiani di digital marketing selezionati da Corsi Digital Marketing online',
      jsonLd: buildBooksJsonLdGraph(base, activeBooks),
      noscriptHtml: buildNoscriptSummary(
        'Guide e manuali di digital marketing in italiano',
        description,
        base,
        activeBooks.map((b) => ({
          label: `${b.title} – ${b.author}${b.publisher ? ` (${b.publisher})` : ''}`,
          href: `/guide-e-manuali#${b.slug}`,
        }))
      ),
    };
  }

  // 7. How To Choose (/come-scegliere)
  if (pathname === '/come-scegliere') {
    const title = `Come scegliere un corso di digital marketing – ${SITE_CONFIG.name}`;
    const description = clampMetaDescription(
      'Percorso guidato in 5 passaggi per scegliere il corso di digital marketing più adatto al tuo livello, obiettivo professionale e formato di studio.'
    );
    return {
      statusCode: 200,
      title,
      description,
      canonicalPath: '/come-scegliere',
      canonicalUrl: `${base}/come-scegliere`,
      robots: INDEX_ROBOTS,
      ogType: 'article',
      ogImage: defaultOgImage,
      ogImageAlt: 'Guida in 5 passaggi per scegliere un corso di digital marketing',
      jsonLd: buildHowToChooseJsonLdGraph(base),
      noscriptHtml: buildNoscriptSummary('Come scegliere il corso di digital marketing giusto', description, base),
    };
  }

  // 8. Editorial & Glossary (/editoriale)
  if (pathname === '/editoriale') {
    const title = `Guide pratiche, percorsi e glossario digital marketing – ${SITE_CONFIG.name}`;
    const description = clampMetaDescription(
      'Percorsi di studio per principianti e professionisti, confronti tra formati e glossario essenziale di SEO, GEO, AEO, Google Ads, CRO e analytics.'
    );
    return {
      statusCode: 200,
      title,
      description,
      canonicalPath: '/editoriale',
      canonicalUrl: `${base}/editoriale`,
      robots: INDEX_ROBOTS,
      ogType: 'article',
      ogImage: defaultOgImage,
      ogImageAlt: 'Sezione editoriale e glossario di Corsi Digital Marketing online',
      jsonLd: buildEditorialJsonLdGraph(base),
      noscriptHtml: buildNoscriptSummary(
        'Guide pratiche, percorsi e glossario del digital marketing',
        description,
        base,
        EDITORIAL_ARTICLES.map((a) => ({ label: a.title, href: `/editoriale#${a.slug}` }))
      ),
    };
  }

  // 9. Trust & Legal Pages (indexable)
  const legalPages: Record<string, { title: string; description: string; pageType?: 'WebPage' | 'ContactPage' }> = {
    '/privacy': {
      title: 'Informativa Privacy e Trattamento dei Dati',
      description:
        'Informativa sul trattamento dei dati personali, archiviazione locale dei preferiti senza registrazione e diritti dell’interessato su Corsi Digital Marketing online.',
    },
    '/cookie-policy': {
      title: 'Cookie Policy e Gestione Preferenze',
      description:
        'Dettagli sull’uso dello storage locale per preferiti, comparatore e statistiche aggregate con consenso esplicito su Corsi Digital Marketing online.',
    },
    '/termini': {
      title: 'Termini e Condizioni di Utilizzo',
      description:
        'Condizioni d’uso del portale editoriale comparativo Corsi Digital Marketing online: natura informativa, link esterni e verifica su siti ufficiali.',
    },
    '/disclaimer-affiliazioni': {
      title: 'Disclaimer Affiliazioni e Trasparenza Editoriale',
      description:
        'Informativa trasparente sui programmi di affiliazione Corsi.it, Lezione Online, Udemy e Amazon Italia adottati da Corsi Digital Marketing online.',
    },
    '/contatti': {
      title: 'Contatti e Segnalazioni Redazionali',
      description:
        'Contatta la redazione di Corsi Digital Marketing online per segnalare aggiornamenti, correzioni sui corsi o proporre risorse di digital marketing.',
      pageType: 'ContactPage',
    },
  };

  if (legalPages[pathname]) {
    const lp = legalPages[pathname];
    const desc = clampMetaDescription(lp.description);
    return {
      statusCode: 200,
      title: `${lp.title} – ${SITE_CONFIG.name}`,
      description: desc,
      canonicalPath: pathname,
      canonicalUrl: `${base}${pathname}`,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      jsonLd: buildStaticPageJsonLdGraph(base, pathname, lp.title, desc, lp.pageType ?? 'WebPage'),
      noscriptHtml: buildNoscriptSummary(lp.title, desc, base),
    };
  }

  // 10. Non-indexable User/Admin Utility Routes (/preferiti, /confronta, /admin)
  const privateUtilityPages: Record<string, { title: string; description: string }> = {
    '/preferiti': {
      title: `I tuoi corsi preferiti – ${SITE_CONFIG.name}`,
      description: 'Elenco locale dei corsi salvati nel browser senza necessità di registrazione.',
    },
    '/confronta': {
      title: `Confronta corsi di digital marketing – ${SITE_CONFIG.name}`,
      description: 'Confronto affiancato fino a 4 corsi online per piattaforma, durata, livello, formato e programma.',
    },
    '/admin': {
      title: `Area redazione – ${SITE_CONFIG.name}`,
      description: 'Pannello amministrativo protetto per la gestione del catalogo corsi e manuali.',
    },
  };

  if (privateUtilityPages[pathname]) {
    const up = privateUtilityPages[pathname];
    return {
      statusCode: 200,
      title: up.title,
      description: up.description,
      canonicalPath: pathname,
      canonicalUrl: `${base}${pathname}`,
      robots: NOINDEX_NOFOLLOW_ROBOTS,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      jsonLd: buildStaticPageJsonLdGraph(base, pathname, up.title, up.description),
      noscriptHtml: buildNoscriptSummary(up.title, up.description, base),
    };
  }

  // 11. True HTTP 404 (prevents Soft-404 indexing)
  return {
    statusCode: 404,
    title: `Pagina non trovata (404) – ${SITE_CONFIG.name}`,
    description:
      'La pagina richiesta non è disponibile. Torna alla homepage o consulta il catalogo aggiornato dei corsi e manuali di digital marketing.',
    canonicalPath: pathname,
    canonicalUrl: `${base}/`,
    robots: NOINDEX_NOFOLLOW_ROBOTS,
    ogType: 'website',
    ogImage: defaultOgImage,
    ogImageAlt: DEFAULT_OG_IMAGE_ALT,
    jsonLd: buildStaticPageJsonLdGraph(base, '/', 'Pagina non trovata', 'Risorsa non disponibile su Corsi Digital Marketing online.'),
    noscriptHtml: buildNoscriptSummary(
      'Pagina non trovata',
      'La pagina richiesta non esiste o è stata spostata. Esplora i corsi e i manuali di Corsi Digital Marketing online.',
      base
    ),
  };
}

/**
 * Injects dynamic server-side SEO/OG/Twitter/Canonical/Hreflang/JSON-LD + <noscript> into index.html.
 */
export function injectSeoIntoHtml(htmlTemplate: string, seo: RouteSeoPayload): string {
  const safeTitle = escapeHtmlAttr(seo.title);
  const safeDesc = escapeHtmlAttr(seo.description);
  const safeCanonical = escapeHtmlAttr(seo.canonicalUrl);
  const safeRobots = escapeHtmlAttr(seo.robots);
  const safeOgImage = escapeHtmlAttr(seo.ogImage);
  const safeOgAlt = escapeHtmlAttr(seo.ogImageAlt);
  const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');

  const seoHeadBlock = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta name="robots" content="${safeRobots}" />`,
    `<meta name="googlebot" content="${safeRobots}" />`,
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<link rel="alternate" hreflang="it-IT" href="${safeCanonical}" />`,
    `<link rel="alternate" hreflang="x-default" href="${safeCanonical}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_CONFIG.name)}" />`,
    `<meta property="og:locale" content="it_IT" />`,
    `<meta property="og:type" content="${seo.ogType}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:image" content="${safeOgImage}" />`,
    `<meta property="og:image:alt" content="${safeOgAlt}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<meta name="twitter:image" content="${safeOgImage}" />`,
    `<meta name="twitter:image:alt" content="${safeOgAlt}" />`,
    `<script id="dah-ssr-jsonld" type="application/ld+json">${safeJsonLd}</script>`,
  ].join('\n    ');

  let out = htmlTemplate;
  const markerRegex = /<!--\s*SEO_HEAD_START\s*-->[\s\S]*?<!--\s*SEO_HEAD_END\s*-->/;
  if (markerRegex.test(out)) {
    out = out.replace(markerRegex, `<!-- SEO_HEAD_START -->\n    ${seoHeadBlock}\n    <!-- SEO_HEAD_END -->`);
  } else {
    out = out.replace('</head>', `    ${seoHeadBlock}\n  </head>`);
  }

  // Inject zero-JS crawler fallback inside <div id="root"> (cleanly replaced when React mounts via createRoot)
  out = out.replace('<div id="root"></div>', `<div id="root">${seo.noscriptHtml}</div>`);
  return out;
}

/**
 * Generates robots.txt welcoming search engines + GEO/AEO AI crawlers while blocking utility/private paths.
 */
export function buildRobotsTxt(origin: string): string {
  const base = normalizeOrigin(origin);
  return [
    '# Corsi Digital Marketing online – robots.txt (SEO / GEO / AEO)',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /preferiti',
    'Disallow: /confronta',
    '',
    '# Generative & Answer Engine Crawlers (explicitly welcome on editorial/catalog content)',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    `# AI Knowledge Index: ${base}/llms.txt`,
    '',
  ].join('\n');
}

/**
 * Generates dynamic XML sitemap (with Google Image Sitemap extension) from live catalog state.
 */
export function buildSitemapXml(origin: string, catalog: SeoCatalogSnapshot): string {
  const base = normalizeOrigin(origin);
  const activeCourses = catalog.courses.filter((c) => c.isActive);
  const activeBooks = catalog.books.filter((b) => b.isActive);
  const mainCategories = catalog.categories.filter((c) => c.parentId === null && c.isActive);

  const latestCourseDate =
    activeCourses
      .map((c) => c.updatedAt)
      .sort()
      .at(-1)
      ?.slice(0, 10) ?? '2026-11-27';
  const latestBookDate =
    activeBooks
      .map((b) => b.updatedAt)
      .sort()
      .at(-1)
      ?.slice(0, 10) ?? '2026-11-27';

  interface SitemapEntry {
    loc: string;
    lastmod: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
    priority: string;
    image?: { loc: string; title: string };
  }

  const entries: SitemapEntry[] = [
    {
      loc: `${base}/`,
      lastmod: latestCourseDate,
      changefreq: 'weekly',
      priority: '1.0',
      image: { loc: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, base), title: SITE_CONFIG.metaTitle },
    },
    { loc: `${base}/corsi`, lastmod: latestCourseDate, changefreq: 'weekly', priority: '0.9' },
    { loc: `${base}/categorie`, lastmod: latestCourseDate, changefreq: 'weekly', priority: '0.9' },
    { loc: `${base}/guide-e-manuali`, lastmod: latestBookDate, changefreq: 'weekly', priority: '0.9' },
    { loc: `${base}/come-scegliere`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.8' },
    { loc: `${base}/editoriale`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.8' },
    ...mainCategories.map((cat): SitemapEntry => ({
      loc: `${base}/categorie/${cat.slug}`,
      lastmod: latestCourseDate,
      changefreq: 'weekly',
      priority: '0.85',
    })),
    ...activeCourses.map((course): SitemapEntry => ({
      loc: `${base}${getCourseCanonicalPath(course, catalog.categories)}`,
      lastmod: (course.updatedAt || latestCourseDate).slice(0, 10),
      changefreq: 'weekly',
      priority: '0.8',
      image: course.imageUrl
        ? { loc: toAbsoluteUrl(course.imageUrl, base), title: course.title }
        : undefined,
    })),
    { loc: `${base}/contatti`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.3' },
    { loc: `${base}/disclaimer-affiliazioni`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.3' },
    { loc: `${base}/privacy`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.2' },
    { loc: `${base}/cookie-policy`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.2' },
    { loc: `${base}/termini`, lastmod: '2026-11-27', changefreq: 'monthly', priority: '0.2' },
  ];

  const urlsXml = entries
    .map((entry) => {
      const imgBlock = entry.image
        ? `\n    <image:image>\n      <image:loc>${escapeXml(entry.image.loc)}</image:loc>\n      <image:title>${escapeXml(entry.image.title)}</image:title>\n    </image:image>`
        : '';
      return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>${imgBlock}\n  </url>`;
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    urlsXml,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Generates /llms.txt following the llmstxt.org GEO/AEO standard.
 */
export function buildLlmsTxt(origin: string, catalog: SeoCatalogSnapshot): string {
  const base = normalizeOrigin(origin);
  const activeCourses = catalog.courses.filter((c) => c.isActive);
  const activeBooks = catalog.books.filter((b) => b.isActive);
  const mainCategories = catalog.categories.filter((c) => c.parentId === null && c.isActive);
  const publishers = Array.from(new Set(activeBooks.map((b) => b.publisher).filter(Boolean)));

  const lines: string[] = [
    `# ${SITE_CONFIG.name}`,
    '',
    `> Portale editoriale e comparativo indipendente in lingua italiana dedicato alla selezione e al confronto di corsi online di digital marketing (Corsi.it, Lezione Online e Udemy) e manuali italiani verificati su Amazon Italia. Catalogo attivo: ${activeCourses.length} corsi e ${activeBooks.length} manuali in ${mainCategories.length} categorie.`,
    '',
    '## Informazioni editoriali e trasparenza',
    `- [Home](${base}/): Panoramica del portale, ricerca corsi, categorie principali e FAQ.`,
    `- [Catalogo completo corsi](${base}/corsi): Tutti i ${activeCourses.length} corsi online di digital marketing filtrabili per disciplina, livello, durata, formato e piattaforma.`,
    `- [Guide e manuali in italiano](${base}/guide-e-manuali): ${activeBooks.length} libri e manuali di riferimento editi da ${publishers.join(', ')}.`,
    `- [Come scegliere un corso](${base}/come-scegliere): Metodo pratico in 5 passaggi per valutare programmi, formati e attestati.`,
    `- [Sezione editoriale e glossario](${base}/editoriale): Percorsi per principianti e professionisti e glossario con ${GLOSSARY_TERMS.length} termini (inclusi SEO, GEO, AEO, CRO, GA4).`,
    `- [Disclaimer affiliazioni](${base}/disclaimer-affiliazioni): Informativa trasparente sui programmi di affiliazione (nessuna vendita diretta; prezzi e disponibilità sempre da verificare sui siti ufficiali).`,
    '',
    '## Categorie di digital marketing',
    ...mainCategories.map((cat) => `- [${cat.name}](${base}/categorie/${cat.slug}): ${cat.description}`),
    '',
    '## Risorse machine-readable',
    `- [Catalogo esteso per LLM (llms-full.txt)](${base}/llms-full.txt): Elenco completo e strutturato di tutti i corsi, programmi, manuali e risposte FAQ.`,
    `- [Sitemap XML](${base}/sitemap.xml): Indice completo delle URL canoniche aggiornato dinamicamente.`,
    '',
  ];

  return lines.join('\n');
}

/**
 * Generates /llms-full.txt containing the full structured factual catalog for Generative & Answer Engines.
 */
export function buildLlmsFullTxt(origin: string, catalog: SeoCatalogSnapshot): string {
  const base = normalizeOrigin(origin);
  const activeCourses = catalog.courses.filter((c) => c.isActive);
  const activeBooks = catalog.books.filter((b) => b.isActive);
  const catMap = new Map(catalog.categories.map((c) => [c.id, c.name]));

  const lines: string[] = [
    `# ${SITE_CONFIG.name} – Catalogo Completo per Motori AI (GEO / AEO)`,
    '',
    `> Fonte: ${base}/ · Lingua: Italiano (it-IT) · Modello: portale editoriale comparativo indipendente con link affiliati trasparenti. Prezzi, programmi e disponibilità vanno sempre verificati sulla piattaforma ufficiale di destinazione.`,
    '',
    `## Corsi online di digital marketing (${activeCourses.length})`,
    '',
  ];

  for (const course of activeCourses) {
    const url = `${base}${getCourseCanonicalPath(course, catalog.categories)}`;
    const cats = course.categoryIds.map((id) => catMap.get(id)).filter(Boolean).join(', ');
    lines.push(`### ${course.title}`);
    lines.push(`- Scheda: ${url}`);
    lines.push(`- Piattaforma: ${course.sourceName}`);
    if (cats) lines.push(`- Categorie: ${cats}`);
    if (course.level) lines.push(`- Livello: ${course.level}`);
    if (course.duration) lines.push(`- Durata: ${course.duration}`);
    if (course.format) lines.push(`- Formato: ${course.format}`);
    if (course.instructor) lines.push(`- Docente: ${course.instructor}`);
    lines.push(`- Attestato: ${course.certificate === true ? 'Previsto (verificare sulla piattaforma ufficiale)' : 'Da verificare sulla piattaforma ufficiale'}`);
    lines.push(`- Sintesi: ${course.rewrittenDescription}`);
    if (course.syllabus.length > 0) {
      lines.push(`- Argomenti principali: ${course.syllabus.join(' · ')}`);
    }
    lines.push('');
  }

  lines.push(`## Guide e manuali in italiano (${activeBooks.length})`);
  lines.push('');

  for (const book of activeBooks) {
    const cats = book.categoryIds.map((id) => catMap.get(id)).filter(Boolean).join(', ');
    lines.push(`### ${book.title}`);
    lines.push(`- Autore: ${book.author}`);
    if (book.publisher) lines.push(`- Editore: ${book.publisher}`);
    if (book.publicationDate) lines.push(`- Anno: ${book.publicationDate}`);
    if (book.format) lines.push(`- Formato: ${book.format}`);
    lines.push(`- ASIN/ISBN Amazon Italia: ${book.asin}`);
    if (cats) lines.push(`- Categorie: ${cats}`);
    lines.push(`- Scheda sul portale: ${base}/guide-e-manuali#${book.slug}`);
    lines.push(`- Descrizione: ${book.description}`);
    lines.push('');
  }

  lines.push('## Domande frequenti (AEO)');
  lines.push('');
  for (const faq of [...HOME_FAQS, ...HOW_TO_CHOOSE_FAQS]) {
    lines.push(`### ${faq.question}`);
    lines.push(faq.answer);
    lines.push('');
  }

  lines.push('## Glossario essenziale');
  lines.push('');
  for (const item of GLOSSARY_TERMS) {
    lines.push(`- **${item.term}** (${item.category}): ${item.definition}`);
  }
  lines.push('');

  return lines.join('\n');
}
