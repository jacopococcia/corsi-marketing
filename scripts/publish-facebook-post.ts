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

interface ResolvedPageCredentials {
  pageId: string;
  pageName: string;
  pageAccessToken: string;
}

async function graphGetJson<T>(endpointPath: string, accessToken: string): Promise<T> {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${endpointPath.replace(/^\/+/, '')}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${accessToken}`,
        accept: 'application/json',
      },
    });
    const data = (await res.json().catch(() => ({}))) as T & {
      error?: { message?: string; code?: number; type?: string };
    };
    if (!res.ok) {
      const apiErr = data.error
        ? `${data.error.type ?? 'GraphError'} (codice ${data.error.code ?? res.status}): ${data.error.message ?? 'errore sconosciuto'}`
        : `HTTP ${res.status}`;
      throw new Error(`Meta Graph API (${endpointPath.split('?')[0]}): ${apiErr}`);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Resolves the target Facebook Page ID and Page Access Token safely:
 * - Queries /me?fields=id,name (valid on both User and Page nodes).
 * - Attempts /me/accounts?fields=id,name,access_token:
 *   - If the edge does not exist on the node (Page node), the token is already a Page Access Token
 *     and /me.id is the exact Facebook Page ID.
 *   - If /me/accounts succeeds (User node), extracts the managed Page's ID and Page Access Token.
 */
async function resolvePageCredentials(
  configuredPageId: string,
  configuredToken: string
): Promise<ResolvedPageCredentials> {
  const me = await graphGetJson<{ id?: string; name?: string }>('me?fields=id,name', configuredToken);
  if (!me.id || !SAFE_PAGE_ID_REGEX.test(me.id)) {
    throw new Error('Impossibile verificare il token Facebook tramite /me.');
  }

  let accounts: { data?: Array<{ id?: string; name?: string; access_token?: string }> };
  try {
    accounts = await graphGetJson<{
      data?: Array<{ id?: string; name?: string; access_token?: string }>;
    }>('me/accounts?fields=id,name,access_token', configuredToken);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    // On a Page node, Meta Graph API rejects the User-only "accounts" edge with code 100
    if (/node type \(Page\)|nonexisting field \(accounts\)|codice 100/i.test(msg)) {
      if (configuredPageId && configuredPageId !== me.id) {
        console.log(
          `[facebook] Nota: il token fornito appartiene già alla Pagina "${me.name ?? me.id}" (ID ${me.id}). Uso automaticamente questo ID Pagina.`
        );
      }
      return {
        pageId: me.id,
        pageName: me.name ?? me.id,
        pageAccessToken: configuredToken,
      };
    }
    throw err;
  }

  const pages = (accounts.data ?? []).filter(
    (p): p is { id: string; name?: string; access_token: string } =>
      typeof p.id === 'string' &&
      SAFE_PAGE_ID_REGEX.test(p.id) &&
      typeof p.access_token === 'string' &&
      p.access_token.length > 0
  );

  if (pages.length === 0) {
    throw new Error(
      'Il token in FB_PAGE_ACCESS_TOKEN è un Token Utente ma non ha alcuna Pagina Facebook autorizzata. In Esplora API Graph aggiungi i permessi pages_show_list, pages_read_engagement e pages_manage_posts, seleziona la tua Pagina quando autorizzi il popup di Facebook, poi scegli la Pagina dal menu "Utente o Pagina", estendi il token nel Debugger e aggiorna FB_PAGE_ACCESS_TOKEN.'
    );
  }

  const matched =
    (configuredPageId ? pages.find((p) => p.id === configuredPageId) : undefined) ??
    (pages.length === 1 ? pages[0] : undefined);

  if (!matched) {
    const availableList = pages.map((p) => `${p.name ?? 'Pagina'} (ID: ${p.id})`).join(', ');
    throw new Error(
      `FB_PAGE_ID non corrisponde a nessuna delle Pagine autorizzate dal token. Pagine disponibili: ${availableList}. Aggiorna il secret FB_PAGE_ID con uno di questi ID numerici.`
    );
  }

  if (configuredPageId && configuredPageId !== matched.id) {
    console.log(
      `[facebook] Nota: trovata automaticamente la Pagina "${matched.name ?? matched.id}" (ID ${matched.id}) dal tuo token.`
    );
  }

  return {
    pageId: matched.id,
    pageName: matched.name ?? matched.id,
    pageAccessToken: matched.access_token,
  };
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

  const configuredPageId = (process.env.FB_PAGE_ID ?? '').trim().replace(/^["']|["']$/g, '');
  const configuredToken = (process.env.FB_PAGE_ACCESS_TOKEN ?? '').trim().replace(/^["']|["']$/g, '');

  if (!configuredToken) {
    console.log(
      '[facebook] Credenziale FB_PAGE_ACCESS_TOKEN non ancora configurata nei GitHub Secrets: pubblicazione saltata senza errori.'
    );
    return;
  }

  const resolved = await resolvePageCredentials(configuredPageId, configuredToken);
  console.log(`[facebook] Pubblicazione su Pagina Facebook: "${resolved.pageName}" (ID ${resolved.pageId})`);

  const result = await publishToFacebookPage({
    pageId: resolved.pageId,
    accessToken: resolved.pageAccessToken,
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
