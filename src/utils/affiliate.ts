import { SITE_CONFIG } from '../config/siteConfig';
import type { CourseSource } from '../types/models';

export interface AffiliateBuildResult {
  valid: boolean;
  originalUrl: string;
  affiliateUrl: string | null;
  error?: string;
}

const ASIN_REGEX = /^[A-Z0-9]{10}$/;

function isSafeHttpsUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hasSpecificPath(pathname: string): boolean {
  const cleaned = pathname.replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
  return cleaned.length >= 2;
}

/**
 * Builds or validates an affiliate URL for Corsi.it (?ap_id=123147), Lezione Online (?ref=2593497),
 * or Udemy (pre-tagged coupon affiliate links on trk.udemy.com preserved verbatim without adding tags).
 * Enforces:
 * - HTTPS only (blocks javascript:, data:, http:)
 * - Exact domain match with the declared source
 * - Rejects homepage URLs without a specific course path
 * - Preserves existing query parameters without creating a duplicate '?' or duplicate param
 */
export function buildCourseAffiliateUrl(
  rawOriginalUrl: string,
  source: CourseSource,
  prebuiltAffiliateUrl?: string
): AffiliateBuildResult {
  const parsed = isSafeHttpsUrl(rawOriginalUrl);
  if (!parsed) {
    return {
      valid: false,
      originalUrl: rawOriginalUrl,
      affiliateUrl: null,
      error: 'URL non valido o protocollo HTTPS mancante.',
    };
  }

  if (source === 'udemy') {
    const udemy = SITE_CONFIG.affiliate.udemy;
    const origHost = parsed.hostname.toLowerCase();
    if (!(udemy.allowedHosts as readonly string[]).includes(origHost)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: `Il dominio ${origHost} non corrisponde alla fonte ${udemy.name}.`,
      };
    }
    if (!hasSpecificPath(parsed.pathname)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'Specifica l’URL del singolo corso Udemy, non la homepage generica.',
      };
    }

    const rawAffiliate = prebuiltAffiliateUrl?.trim() || rawOriginalUrl.trim();
    const parsedAffiliate = isSafeHttpsUrl(rawAffiliate);
    if (!parsedAffiliate) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'URL affiliato Udemy non valido o protocollo HTTPS mancante.',
      };
    }
    const affHost = parsedAffiliate.hostname.toLowerCase();
    if (!(udemy.allowedHosts as readonly string[]).includes(affHost) || !hasSpecificPath(parsedAffiliate.pathname)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'Il link affiliato Udemy deve puntare a una risorsa valida su trk.udemy.com o udemy.com.',
      };
    }

    // Preserve pre-tagged Udemy coupon affiliate link verbatim without appending any extra tag
    return {
      valid: true,
      originalUrl: rawOriginalUrl.trim(),
      affiliateUrl: rawAffiliate,
    };
  }

  if (source === 'tryhackme') {
    const thm = SITE_CONFIG.affiliate.tryhackme;
    const origHost = parsed.hostname.toLowerCase();
    if (!(thm.allowedHosts as readonly string[]).includes(origHost)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: `Il dominio ${origHost} non corrisponde alla fonte ${thm.name}.`,
      };
    }

    const rawAffiliate = prebuiltAffiliateUrl?.trim() || rawOriginalUrl.trim();
    const parsedAffiliate = isSafeHttpsUrl(rawAffiliate);
    if (!parsedAffiliate) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'URL affiliato TryHackMe non valido o protocollo HTTPS mancante.',
      };
    }
    const affHost = parsedAffiliate.hostname.toLowerCase();
    if (!(thm.allowedHosts as readonly string[]).includes(affHost) || !hasSpecificPath(parsedAffiliate.pathname)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'Il link affiliato TryHackMe deve includere un percorso tracciato valido su tryhackme.sjv.io o tryhackme.com.',
      };
    }

    // Preserve pre-tagged TryHackMe affiliate link verbatim without modifying or appending tags
    return {
      valid: true,
      originalUrl: rawOriginalUrl.trim(),
      affiliateUrl: rawAffiliate,
    };
  }

  if (source === 'digistore24') {
    const ds24 = SITE_CONFIG.affiliate.digistore24;
    const origHost = parsed.hostname.toLowerCase();
    if (!(ds24.allowedHosts as readonly string[]).includes(origHost)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: `Il dominio ${origHost} non corrisponde alla fonte ${ds24.name}.`,
      };
    }

    const rawAffiliate = prebuiltAffiliateUrl?.trim() || rawOriginalUrl.trim();
    const parsedAffiliate = isSafeHttpsUrl(rawAffiliate);
    if (!parsedAffiliate) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'URL affiliato Digistore24 non valido o protocollo HTTPS mancante.',
      };
    }
    const affHost = parsedAffiliate.hostname.toLowerCase();
    if (!(ds24.allowedHosts as readonly string[]).includes(affHost) || !hasSpecificPath(parsedAffiliate.pathname)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'Il link affiliato Digistore24 deve includere un percorso tracciato valido su checkout-ds24.com.',
      };
    }

    // Preserve pre-tagged Digistore24 affiliate link verbatim without modifying or appending tags
    return {
      valid: true,
      originalUrl: rawOriginalUrl.trim(),
      affiliateUrl: rawAffiliate,
    };
  }

  const partner =
    source === 'corsi-it'
      ? SITE_CONFIG.affiliate.corsiIt
      : SITE_CONFIG.affiliate.lezioneOnline;

  const hostname = parsed.hostname.toLowerCase();
  if (!(partner.allowedHosts as readonly string[]).includes(hostname)) {
    return {
      valid: false,
      originalUrl: rawOriginalUrl,
      affiliateUrl: null,
      error: `Il dominio ${hostname} non corrisponde alla fonte ${partner.name}.`,
    };
  }

  if (!hasSpecificPath(parsed.pathname)) {
    return {
      valid: false,
      originalUrl: rawOriginalUrl,
      affiliateUrl: null,
      error: 'Non è consentito applicare il codice affiliato alla homepage generica: specifica la pagina del singolo corso.',
    };
  }

  // Canonical original URL without our affiliate param
  const cleanOriginal = new URL(parsed.toString());
  cleanOriginal.searchParams.delete(partner.paramKey);

  // Affiliate URL preserving existing params without duplicating the affiliate key
  const affiliate = new URL(cleanOriginal.toString());
  affiliate.searchParams.set(partner.paramKey, partner.paramValue);

  return {
    valid: true,
    originalUrl: cleanOriginal.toString(),
    affiliateUrl: affiliate.toString(),
  };
}

/**
 * Builds an Amazon Italia affiliate URL using tracking ID 280177-21.
 * Enforces:
 * - Valid 10-character uppercase alphanumeric ASIN (never fabricated)
 * - Uses canonical https://www.amazon.it/dp/<ASIN>/?tag=280177-21 or preserves valid Amazon.it product URL params
 */
export function buildAmazonAffiliateUrl(
  asin: string,
  rawOriginalUrl?: string
): AffiliateBuildResult {
  const normalizedAsin = asin.trim().toUpperCase();
  if (!ASIN_REGEX.test(normalizedAsin)) {
    return {
      valid: false,
      originalUrl: rawOriginalUrl ?? '',
      affiliateUrl: null,
      error: 'ASIN non valido: deve contenere esattamente 10 caratteri alfanumerici.',
    };
  }

  const amazon = SITE_CONFIG.affiliate.amazonIt;
  let parsed: URL | null = null;

  if (rawOriginalUrl && rawOriginalUrl.trim().length > 0) {
    parsed = isSafeHttpsUrl(rawOriginalUrl);
    if (!parsed) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'URL Amazon non valido.',
      };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!(amazon.allowedHosts as readonly string[]).includes(hostname)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'Il dominio deve appartenere ad amazon.it.',
      };
    }
    if (!parsed.pathname.toUpperCase().includes(`/DP/${normalizedAsin}`)) {
      return {
        valid: false,
        originalUrl: rawOriginalUrl,
        affiliateUrl: null,
        error: 'L’URL Amazon deve puntare alla pagina prodotto coerente con l’ASIN indicato.',
      };
    }
  } else {
    parsed = new URL(`https://www.amazon.it/dp/${normalizedAsin}/`);
  }

  const cleanOriginal = new URL(parsed.toString());
  cleanOriginal.searchParams.delete(amazon.paramKey);

  const affiliate = new URL(cleanOriginal.toString());
  affiliate.searchParams.set(amazon.paramKey, amazon.paramValue);

  return {
    valid: true,
    originalUrl: cleanOriginal.toString(),
    affiliateUrl: affiliate.toString(),
  };
}

/**
 * Validates that an external link is safe to render in href attributes.
 */
export function isSafeExternalHref(url: string | null | undefined): boolean {
  if (!url) return false;
  const parsed = isSafeHttpsUrl(url);
  return parsed !== null;
}

/**
 * Checks whether a YouTube or Vimeo embed URL is safe and permitted to iframe.
 */
export function getSafeVideoEmbedUrl(videoUrl: string | null | undefined): string | null {
  if (!videoUrl) return null;
  const parsed = isSafeHttpsUrl(videoUrl);
  if (!parsed) return null;

  const host = parsed.hostname.toLowerCase();
  if (host === 'www.youtube-nocookie.com' && parsed.pathname.startsWith('/embed/')) {
    return parsed.toString();
  }
  if ((host === 'www.youtube.com' || host === 'youtube.com') && parsed.pathname === '/watch') {
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
      return `https://www.youtube-nocookie.com/embed/${v}`;
    }
  }
  if (host === 'youtu.be') {
    const id = parsed.pathname.replace('/', '');
    if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      return `https://www.youtube-nocookie.com/embed/${id}`;
    }
  }
  if (host === 'player.vimeo.com' && /^\/video\/\d+$/.test(parsed.pathname)) {
    return parsed.toString();
  }
  return null;
}

export type VideoMediaSource =
  | { kind: 'iframe'; src: string }
  | { kind: 'api-preview'; endpoint: string }
  | { kind: 'mp4'; src: string };

const SAFE_PREVIEW_API_REGEX = /^\/api\/courses\/[a-z0-9-]+\/preview-video$/;

export function getSafeVideoMedia(videoUrl: string | null | undefined): VideoMediaSource | null {
  if (!videoUrl) return null;
  const trimmed = videoUrl.trim();
  if (SAFE_PREVIEW_API_REGEX.test(trimmed)) {
    return { kind: 'api-preview', endpoint: trimmed };
  }
  const iframeSrc = getSafeVideoEmbedUrl(trimmed);
  if (iframeSrc) {
    return { kind: 'iframe', src: iframeSrc };
  }
  const parsed = isSafeHttpsUrl(trimmed);
  if (!parsed) return null;
  const host = parsed.hostname.toLowerCase();
  const isTrustedMp4Host =
    host === 'storage.googleapis.com' ||
    host === 'www.lezione-online.it' ||
    host === 'lezione-online.it' ||
    host.endsWith('.r2.cloudflarestorage.com');
  if (isTrustedMp4Host && parsed.pathname.toLowerCase().endsWith('.mp4')) {
    return { kind: 'mp4', src: parsed.toString() };
  }
  return null;
}

