import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import {
  clampMetaDescription,
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_OG_IMAGE_PATH,
  toAbsoluteUrl,
} from '../utils/seoEngine';
import { getPublicSiteOrigin } from '../utils/basePath';

export interface PageMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  robots?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  ogImageAlt?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function upsertLink(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

export function usePageMeta({
  title,
  description,
  canonicalPath,
  robots = DEFAULT_ROBOTS,
  ogType = 'website',
  ogImage,
  ogImageAlt,
  jsonLd,
}: PageMetaOptions) {
  useEffect(() => {
    const fullTitle =
      title.includes(SITE_CONFIG.name) || title.toLowerCase().includes('digital marketing online')
        ? title
        : `${title} – ${SITE_CONFIG.name}`;
    const cleanDesc = clampMetaDescription(description);
    const siteOrigin = getPublicSiteOrigin();
    const canonicalHref = canonicalPath
      ? `${siteOrigin}${canonicalPath}`
      : `${window.location.origin}${window.location.pathname}`;
    const resolvedImage = toAbsoluteUrl(ogImage || DEFAULT_OG_IMAGE_PATH, siteOrigin);
    const resolvedImageAlt = ogImageAlt || DEFAULT_OG_IMAGE_ALT;

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: cleanDesc });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robots });
    upsertMeta('meta[name="googlebot"]', { name: 'googlebot', content: robots });

    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_CONFIG.name });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: SITE_CONFIG.locale });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalHref });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: cleanDesc });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: resolvedImage });
    upsertMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: resolvedImageAlt });

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: cleanDesc });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: resolvedImage });
    upsertMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: resolvedImageAlt });

    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalHref });
    upsertLink('link[rel="alternate"][hreflang="it-IT"]', {
      rel: 'alternate',
      hreflang: 'it-IT',
      href: canonicalHref,
    });
    upsertLink('link[rel="alternate"][hreflang="x-default"]', {
      rel: 'alternate',
      hreflang: 'x-default',
      href: canonicalHref,
    });

    const ssrScript = document.getElementById('dah-ssr-jsonld');
    const dynamicScriptId = 'dah-dynamic-jsonld';
    const existingDynamic = document.getElementById(dynamicScriptId);
    if (existingDynamic) existingDynamic.remove();

    if (jsonLd) {
      if (ssrScript) ssrScript.remove();
      const script = document.createElement('script');
      script.id = dynamicScriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
      document.head.appendChild(script);
    }

    return () => {
      const node = document.getElementById(dynamicScriptId);
      if (node) node.remove();
    };
  }, [title, description, canonicalPath, robots, ogType, ogImage, ogImageAlt, jsonLd]);
}
