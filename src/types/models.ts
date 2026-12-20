export type CourseSource = 'corsi-it' | 'lezione-online' | 'udemy' | 'tryhackme' | 'digistore24';

export type CourseLevel = 'Base' | 'Intermedio' | 'Avanzato' | 'Tutti i livelli';

export type CourseFormat = 'Video on-demand' | 'Live online' | 'Misto (Video + Live)' | 'Testo e risorse';

export type CourseBadge = 'Nuovo' | 'In evidenza' | 'Consigliato' | 'Aggiornato';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  icon: string;
  imageUrl?: string;
  order: number;
  isActive: boolean;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface Course {
  id: string;
  title: string; // Titolo originale esatto, mai alterato
  slug: string;
  source: CourseSource;
  sourceName: 'Corsi.it' | 'Lezione Online' | 'Udemy' | 'TryHackMe' | 'Digistore24';
  originalUrl: string;
  affiliateUrl: string;
  imageUrl: string;
  videoUrl?: string | null;
  originalDescription: string;
  rewrittenDescription: string;
  editorialNote?: string;
  price: number | null;
  previousPrice?: number | null;
  currency: 'EUR';
  duration: string | null;
  durationHours: number | null;
  level: CourseLevel | null;
  format: CourseFormat | null;
  language: 'Italiano' | 'Inglese';
  instructor: string | null;
  certificate: boolean | null;
  rating: number | null; // Solo se realmente presente nella fonte
  reviewCount: number | null; // Solo se realmente presente nella fonte
  syllabus: string[];
  learningObjectives: string[];
  targetAudience: string[];
  categoryIds: string[];
  subcategoryIds: string[];
  tags: string[];
  badges: CourseBadge[];
  isFeatured: boolean;
  isRecommended: boolean;
  isActive: boolean;
  isDemo: boolean;
  clickCount: number;
  lastCheckedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  asin: string;
  title: string; // Titolo originale del libro, mai modificato
  slug: string;
  author: string;
  publisher: string | null;
  imageUrl: string;
  originalUrl: string;
  affiliateUrl: string;
  description: string;
  categoryIds: string[];
  publicationDate: string | null;
  format: string | null;
  price: number | null; // Mostrato solo se aggiornato/autorizzato, altrimenti null
  rating: number | null; // Solo se realmente disponibile da fonte autorizzata
  isFeatured: boolean;
  isActive: boolean;
  isDemo: boolean;
  clickCount: number;
  lastCheckedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportLog {
  id: string;
  source: CourseSource | 'manual-json';
  mode: 'single-url' | 'manual-json' | 'link-check' | 'weekly-sync';
  startedAt: string;
  completedAt: string;
  importedItems: number;
  updatedItems: number;
  skippedItems: number;
  failedItems: number;
  errors: string[];
}

export interface WeeklySyncConfig {
  enabled: boolean;
  intervalDays: number;
  maxNewPerRun: number;
  sources: ('corsi-it' | 'lezione-online')[];
}

export interface WeeklySyncSummary {
  runAt: string;
  trigger: 'scheduled' | 'manual' | 'cron-webhook';
  inspectedUrls: number;
  addedCourses: { id: string; title: string; slug: string; source: CourseSource; affiliateUrl: string }[];
  skippedDuplicates: number;
  excludedOffTopic: number;
  failedChecks: number;
  notes: string[];
}

export interface WeeklySyncStatus {
  config: WeeklySyncConfig;
  isRunning: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastSummary: WeeklySyncSummary | null;
  allowedTopics: string[];
}

export interface EditorialArticle {
  id: string;
  slug: string;
  title: string;
  type: 'Guida pratica' | 'Approfondimento' | 'Confronto' | 'Percorso principianti' | 'Percorso professionisti';
  summary: string;
  readingMinutes: number;
  publishedAt: string;
  categorySlug: string;
  sections: { heading: string; body: string }[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
}

export type SortOption =
  | 'relevance'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'duration_asc'
  | 'title_asc'
  | 'recommended';

export type PriceFilter = 'all' | 'under_50' | '50_150' | 'over_150' | 'unavailable';
export type DurationFilter = 'all' | 'short' | 'medium' | 'long';
export type ContentTypeFilter = 'all' | 'courses' | 'books';

export interface CourseFilterState {
  query: string;
  categorySlug: string;
  subcategorySlug: string;
  source: CourseSource | 'all';
  level: CourseLevel | 'all';
  priceRange: PriceFilter;
  durationRange: DurationFilter;
  format: CourseFormat | 'all';
  language: 'all' | 'Italiano' | 'Inglese';
  certificateOnly: boolean;
  contentType: ContentTypeFilter;
  sort: SortOption;
}

export interface AnalyticsSummary {
  pageViews: number;
  searches: number;
  affiliateCourseClicks: number;
  affiliateBookClicks: number;
  topCategories: { slug: string; count: number }[];
  topSearches: { query: string; count: number }[];
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  subscribedAt: string;
  unsubscribedAt: string | null;
  lastDigestSentAt: string | null;
  consentVersion: string;
  sourcePath: string;
}

export interface NewsletterDigestConfig {
  enabled: boolean;
  intervalDays: number;
  windowDays: number;
}

export interface NewsletterDigestItem {
  id: string;
  kind: 'course' | 'book';
  title: string;
  shortDescription: string;
  url: string;
  sourceLabel: string;
  createdAt: string;
}

export interface NewsletterDigestRun {
  id: string;
  runAt: string;
  trigger: 'scheduled' | 'manual' | 'cron-webhook';
  status: 'sent' | 'skipped-no-new-items' | 'skipped-no-subscribers' | 'skipped-smtp-unconfigured' | 'partial-error';
  subject: string;
  itemCount: number;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  note: string;
}

export interface NewsletterAdminOverview {
  subscribers: NewsletterSubscriber[];
  activeCount: number;
  unsubscribedCount: number;
  config: NewsletterDigestConfig;
  smtpConfigured: boolean;
  alertRecipient: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  previewItems: NewsletterDigestItem[];
  recentRuns: NewsletterDigestRun[];
}

