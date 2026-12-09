import fs from 'node:fs';
import path from 'node:path';
import {
  buildFacebookPostCopy,
  EMPTY_FACEBOOK_HISTORY,
  pickRandomCourseForFacebook,
  recordPublishedFacebookCourse,
  type FacebookPostHistory,
} from '../src/utils/facebookPost';
import {
  DEFAULT_PRODUCTION_ORIGIN,
  loadMergedSitemapCatalog,
} from './update-sitemap';

const HISTORY_FILE = path.resolve(process.cwd(), 'data/facebook-post-history.json');
const GRAPH_API_VERSION = 'v21.0';
const SAFE_PAGE_ID_REGEX = /^\d{5,32}$/;

function loadHistory(): FacebookPostHistory {
  if (!fs.existsSync(HISTORY_FILE)) {
    return { ...EMPTY_FACEBOOK_HISTORY, recentCourseIds: [], posts: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8')) as Partial<FacebookPostHistory>;
    return {
      recentCourseIds: Array.isArray(parsed.recentCourseIds)
        ? parsed.recentCourseIds.filter((id): id is string => typeof id === 'string')
        : [],
      lastCategoryId: typeof parsed.lastCategoryId === 'string' ? parsed.lastCategoryId : null,
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
    };
  } catch {
    return { ...EMPTY_FACEBOOK_HISTORY, recentCourseIds: [], posts: [] };
  }
}

function saveHistoryAtomically(history: FacebookPostHistory): void {
  fs.mkdirSync(path.dirname(HISTORY_FILE), { recursive: true });
  const tmpFile = `${HISTORY_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(history, null, 2), 'utf-8');
  fs.renameSync(tmpFile, HISTORY_FILE);
}

async function publishToFacebookPage(params: {
  pageId: string;
  accessToken: string;
  message: string;
  link: string;
}): Promise<{ id: string }> {
  const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${params.pageId}/feed`;
  const body = new URLSearchParams({
    message: params.message,
    link: params.link,
    access_token: params.accessToken,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
        accept: 'application/json',
      },
      body: body.toString(),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string; code?: number; type?: string };
    };

    if (!res.ok || !data.id) {
      const apiErr = data.error
        ? `${data.error.type ?? 'GraphError'} (codice ${data.error.code ?? res.status}): ${data.error.message ?? 'errore sconosciuto'}`
        : `HTTP ${res.status}`;
      throw new Error(`Pubblicazione Facebook rifiutata da Meta Graph API – ${apiErr}`);
    }

    return { id: data.id };
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.FB_DRY_RUN === 'true';
  const siteOrigin = (process.env.SITE_ORIGIN?.trim() || DEFAULT_PRODUCTION_ORIGIN).replace(/\/+$/, '');

  const catalog = loadMergedSitemapCatalog();
  const history = loadHistory();
  const course = pickRandomCourseForFacebook(catalog.courses, history);

  if (!course) {
    console.log('[facebook] Nessun corso attivo disponibile nel catalogo.');
    return;
  }

  const post = buildFacebookPostCopy(course, catalog.categories, siteOrigin);

  console.log(`[facebook] Corso selezionato: "${course.title}" (${course.sourceName}) [${post.categoryName}]`);
  console.log(`[facebook] Link scheda: ${post.link}`);
  console.log('--- ANTEPRIMA POST FACEBOOK ---');
  console.log(post.message);
  console.log('-------------------------------');

  if (dryRun) {
    console.log('[facebook] Modalità --dry-run attiva: nessun post inviato a Facebook e storico invariato.');
    return;
  }

  const pageId = process.env.FB_PAGE_ID?.trim() ?? '';
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN?.trim() ?? '';

  if (!pageId || !accessToken) {
    console.log(
      '[facebook] Credenziali FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN non ancora configurate nei GitHub Secrets: pubblicazione saltata senza errori.'
    );
    return;
  }

  if (!SAFE_PAGE_ID_REGEX.test(pageId)) {
    throw new Error('FB_PAGE_ID non valido: deve contenere solo l’ID numerico della Pagina Facebook.');
  }

  const result = await publishToFacebookPage({
    pageId,
    accessToken,
    message: post.message,
    link: post.link,
  });

  const nextHistory = recordPublishedFacebookCourse(history, {
    courseId: post.courseId,
    courseSlug: post.courseSlug,
    categoryId: post.categoryId,
    publishedAt: new Date().toISOString(),
    facebookPostId: result.id,
  });
  saveHistoryAtomically(nextHistory);

  console.log(`[facebook] Post pubblicato con successo! Facebook Post ID: ${result.id}`);
}

main().catch((err) => {
  console.error('[facebook] Errore:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
