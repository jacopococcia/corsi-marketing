import { SITE_CONFIG } from '../config/siteConfig';
import type {
  Book,
  Category,
  Course,
  NewsletterDigestConfig,
  NewsletterDigestItem,
  NewsletterSubscriber,
} from '../types/models';
import { escapeHtmlAttr, getCourseCanonicalPath, normalizeOrigin } from './seoEngine';

const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;

export function normalizeSubscriberEmail(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  if (/[\r\n]/.test(raw)) return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 254) return null;
  if (!EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

export function clampBriefDescription(text: string, maxLen = 185): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 90 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:–—-]+$/, '').trim()}…`;
}

export interface RecentDigestSelection {
  items: NewsletterDigestItem[];
  coursesCount: number;
  booksCount: number;
  shouldSend: boolean;
  windowStartIso: string;
}

/**
 * Selects only newly added active courses and manuals whose createdAt falls within
 * the last `windowDays` (default: 14 days / 2 weeks) prior to `nowMs`.
 * Returns shouldSend=false whenever 0 new courses and 0 new manuals exist.
 */
export function selectRecentNewsletterItems(
  courses: Course[],
  books: Book[],
  categories: Category[],
  siteOrigin: string,
  options?: { nowMs?: number; windowDays?: number; maxItems?: number }
): RecentDigestSelection {
  const nowMs = options?.nowMs ?? Date.now();
  const windowDays = Math.max(1, Math.min(31, options?.windowDays ?? SITE_CONFIG.newsletter.recencyWindowDays));
  const maxItems = Math.max(1, Math.min(12, options?.maxItems ?? 6));
  const base = normalizeOrigin(siteOrigin);
  const cutoffMs = nowMs - windowDays * DAY_MS;

  const isInWindow = (isoDate: string | undefined): boolean => {
    if (!isoDate) return false;
    const ts = Date.parse(isoDate);
    if (!Number.isFinite(ts)) return false;
    return ts >= cutoffMs && ts <= nowMs + 60_000;
  };

  const recentCourses: NewsletterDigestItem[] = courses
    .filter((c) => c.isActive && !c.isDemo && isInWindow(c.createdAt))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((course) => ({
      id: course.id,
      kind: 'course' as const,
      title: course.title,
      shortDescription: clampBriefDescription(course.rewrittenDescription || course.originalDescription),
      url: `${base}${getCourseCanonicalPath(course, categories)}`,
      sourceLabel: course.sourceName,
      createdAt: course.createdAt,
    }));

  const recentBooks: NewsletterDigestItem[] = books
    .filter((b) => b.isActive && !b.isDemo && isInWindow(b.createdAt))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((book) => ({
      id: book.id,
      kind: 'book' as const,
      title: `${book.title} – ${book.author}`,
      shortDescription: clampBriefDescription(book.description),
      url: `${base}/guide-e-manuali#${book.slug}`,
      sourceLabel: book.publisher ? `Manuale · ${book.publisher}` : 'Manuale italiano',
      createdAt: book.createdAt,
    }));

  // Prioritize newly added courses first, then newly added manuals, capped cleanly
  const combined = [...recentCourses, ...recentBooks].slice(0, maxItems);

  return {
    items: combined,
    coursesCount: combined.filter((i) => i.kind === 'course').length,
    booksCount: combined.filter((i) => i.kind === 'book').length,
    shouldSend: combined.length > 0,
    windowStartIso: new Date(cutoffMs).toISOString(),
  };
}

export function computeNextMonthlyRun(lastRunAt: string | null, intervalDays = 30): string {
  const safeDays = Math.max(7, Math.min(60, intervalDays || 30));
  if (!lastRunAt) {
    return new Date(Date.now() + safeDays * DAY_MS).toISOString();
  }
  const lastMs = Date.parse(lastRunAt);
  if (!Number.isFinite(lastMs)) {
    return new Date(Date.now() + safeDays * DAY_MS).toISOString();
  }
  return new Date(lastMs + safeDays * DAY_MS).toISOString();
}

export function isMonthlyDigestDue(
  config: NewsletterDigestConfig,
  lastRunAt: string | null,
  nowMs = Date.now()
): boolean {
  if (!config.enabled) return false;
  if (!lastRunAt) return false; // Wait for the first scheduled cycle or manual send after activation
  const lastMs = Date.parse(lastRunAt);
  if (!Number.isFinite(lastMs)) return false;
  const intervalMs = Math.max(7, Math.min(60, config.intervalDays || 30)) * DAY_MS;
  return nowMs - lastMs >= intervalMs;
}

export interface ComposedEmail {
  subject: string;
  text: string;
  html: string;
}

export function buildSubscriptionAlertEmail(params: {
  subscriberEmail: string;
  subscribedAt: string;
  totalActiveSubscribers: number;
  siteOrigin: string;
}): ComposedEmail {
  const base = normalizeOrigin(params.siteOrigin);
  const subject = SITE_CONFIG.newsletter.alertSubject;
  const dateIt = new Date(params.subscribedAt).toLocaleString('it-IT', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const text = [
    'Nuova iscrizione alla newsletter "Aggiornamenti editoriali mensili".',
    '',
    `Email iscritto: ${params.subscriberEmail}`,
    `Data e ora: ${dateIt}`,
    `Totale iscritti attivi in lista: ${params.totalActiveSubscribers}`,
    `Gestisci la lista iscritti: ${base}/admin`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="it">
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; line-height: 1.6; max-width: 580px; margin: 0 auto; padding: 24px;">
  <h2 style="margin: 0 0 12px; font-size: 18px; color: #0F172A;">Nuova iscrizione newsletter</h2>
  <p style="margin: 0 0 16px; font-size: 14px; color: #475569;">Un utente si è iscritto al form <strong>Aggiornamenti editoriali mensili</strong> su ${escapeHtmlAttr(SITE_CONFIG.name)}.</p>
  <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; font-size: 14px;">
    <p style="margin: 0 0 8px;"><strong>Email:</strong> ${escapeHtmlAttr(params.subscriberEmail)}</p>
    <p style="margin: 0 0 8px;"><strong>Data:</strong> ${escapeHtmlAttr(dateIt)}</p>
    <p style="margin: 0;"><strong>Iscritti attivi in lista:</strong> ${params.totalActiveSubscribers}</p>
  </div>
  <p style="margin: 18px 0 0; font-size: 13px; color: #64748B;">
    <a href="${escapeHtmlAttr(`${base}/admin`)}" style="color: #0369A1;">Apri l’area redazione per gestire la lista iscritti</a>
  </p>
</body>
</html>`;

  return { subject, text, html };
}

export function buildMonthlyDigestEmail(params: {
  items: NewsletterDigestItem[];
  siteOrigin: string;
  unsubscribeUrl: string;
}): ComposedEmail {
  const base = normalizeOrigin(params.siteOrigin);
  const subject = SITE_CONFIG.newsletter.digestSubject;

  const textLines = [
    'Ciao,',
    '',
    `ecco le novità aggiunte nelle ultime due settimane su ${SITE_CONFIG.name}:`,
    '',
    ...params.items.flatMap((item, idx) => [
      `${idx + 1}. ${item.title} (${item.sourceLabel})`,
      `   ${item.shortDescription}`,
      `   Scopri di più: ${item.url}`,
      '',
    ]),
    `Esplora tutto il catalogo: ${base}/corsi`,
    '',
    '---',
    'Ricevi questa email perché ti sei iscritto agli aggiornamenti editoriali mensili.',
    `Per disiscriverti in qualsiasi momento: ${params.unsubscribeUrl}`,
  ];

  const itemsHtml = params.items
    .map(
      (item) => `
    <div style="border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; margin-bottom: 14px; background: #FFFFFF;">
      <p style="margin: 0 0 4px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #0369A1;">
        ${escapeHtmlAttr(item.kind === 'course' ? `Nuovo corso · ${item.sourceLabel}` : item.sourceLabel)}
      </p>
      <h3 style="margin: 0 0 8px; font-size: 16px; color: #0F172A; line-height: 1.35;">
        <a href="${escapeHtmlAttr(item.url)}" style="color: #0F172A; text-decoration: none;">${escapeHtmlAttr(item.title)}</a>
      </h3>
      <p style="margin: 0 0 12px; font-size: 14px; color: #475569; line-height: 1.55;">
        ${escapeHtmlAttr(item.shortDescription)}
      </p>
      <a href="${escapeHtmlAttr(item.url)}" style="display: inline-block; padding: 8px 14px; background: #0369A1; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; border-radius: 6px;">
        ${item.kind === 'course' ? 'Vai alla scheda corso' : 'Vai al manuale'}
      </a>
    </div>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="it">
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; background: #F8FAFC; margin: 0; padding: 24px 12px;">
  <div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 28px;">
    <p style="margin: 0 0 6px; font-size: 12px; font-weight: 600; color: #0369A1;">${escapeHtmlAttr(SITE_CONFIG.name)}</p>
    <h1 style="margin: 0 0 12px; font-size: 22px; color: #0F172A; line-height: 1.25;">${escapeHtmlAttr(subject)}</h1>
    <p style="margin: 0 0 22px; font-size: 14px; color: #475569; line-height: 1.6;">
      Ecco i nuovi percorsi aggiunti nelle ultime due settimane sul portale per aiutarti ad aggiornare le tue competenze di marketing digitale:
    </p>
    ${itemsHtml}
    <p style="margin: 20px 0 0; font-size: 13px; color: #475569;">
      Vuoi confrontare tutti i percorsi disponibili? <a href="${escapeHtmlAttr(`${base}/corsi`)}" style="color: #0369A1; font-weight: 600;">Apri il catalogo completo</a>.
    </p>
    <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0 16px;" />
    <p style="margin: 0; font-size: 11px; color: #64748B; line-height: 1.5;">
      Ricevi questa email perché hai richiesto gli aggiornamenti editoriali mensili su ${escapeHtmlAttr(SITE_CONFIG.name)}.
      Alcuni collegamenti rimandano alle piattaforme ufficiali tramite link affiliati, senza costi aggiuntivi per te.<br />
      <a href="${escapeHtmlAttr(params.unsubscribeUrl)}" style="color: #64748B;">Disiscriviti dalla newsletter</a>
    </p>
  </div>
</body>
</html>`;

  return { subject, text: textLines.join('\n'), html };
}

function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSubscribersCsv(subscribers: NewsletterSubscriber[]): string {
  const header = ['email', 'stato', 'data_iscrizione', 'ultimo_invio', 'pagina_origine'].join(',');
  const rows = subscribers.map((sub) =>
    [
      sanitizeCsvCell(sub.email),
      sanitizeCsvCell(sub.status),
      sanitizeCsvCell(sub.subscribedAt),
      sanitizeCsvCell(sub.lastDigestSentAt ?? ''),
      sanitizeCsvCell(sub.sourcePath ?? '/'),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
