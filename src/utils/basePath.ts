/**
 * Helpers for resolving subpath deployments (e.g. GitHub Pages /corsi-marketing/)
 * alongside root deployments (e.g. localhost:3000 or Cloud Run /).
 */

export function normalizeBaseUrl(rawBase: string | undefined | null): string {
  const trimmed = (rawBase ?? '/').trim();
  if (!trimmed || trimmed === '.' || trimmed === './' || trimmed === '/') {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function getBaseUrl(): string {
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  return normalizeBaseUrl(metaEnv?.BASE_URL);
}

export function isStaticHostingBuild(staticFlag?: string, rawBase?: string): boolean {
  const flag =
    staticFlag ??
    (import.meta as unknown as { env?: { VITE_STATIC_HOSTING?: string } }).env
      ?.VITE_STATIC_HOSTING;
  if (flag === 'true') {
    return true;
  }
  return normalizeBaseUrl(rawBase ?? getBaseUrl()) !== '/';
}

export function getRouterBasename(rawBase?: string): string {
  const normalized = normalizeBaseUrl(rawBase ?? getBaseUrl());
  return normalized === '/' ? '/' : normalized.replace(/\/+$/, '');
}

export function resolvePublicAssetUrl(url: string | null | undefined, rawBase?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (
    !trimmed ||
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('//')
  ) {
    return trimmed;
  }
  const base = normalizeBaseUrl(rawBase ?? getBaseUrl());
  if (base === '/') {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  const cleanRel = trimmed.replace(/^\/+/, '');
  if (trimmed.startsWith(base)) {
    return trimmed;
  }
  return `${base}${cleanRel}`;
}

export function getPublicSiteOrigin(windowOrigin?: string, rawBase?: string): string {
  const origin =
    windowOrigin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://corsidigitalmarketing.com');
  const basename = getRouterBasename(rawBase);
  const cleanOrigin = origin.replace(/\/+$/, '');
  return basename === '/' ? cleanOrigin : `${cleanOrigin}${basename}`;
}
