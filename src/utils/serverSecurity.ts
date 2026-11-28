import net from 'node:net';

const FORBIDDEN_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'tostring',
  'valueof',
  'hasownproperty',
  'isprototypeof',
  'propertyisenumerable',
  'tolocalestring',
]);

function isPrivateIpv4Parts(parts: number[]): boolean {
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
  if (a >= 224) return true; // Multicast & reserved (224.0.0.0/4+)
  return false;
}

/**
 * Checks whether an IPv4 or IPv6 address (including IPv4-mapped IPv6 forms like
 * ::ffff:127.0.0.1 or ::ffff:7f00:1) belongs to a loopback, private, link-local,
 * metadata, or reserved network range.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const trimmed = ip.trim().toLowerCase();
  if (!trimmed) return true;

  if (net.isIPv4(trimmed)) {
    return isPrivateIpv4Parts(trimmed.split('.').map(Number));
  }

  if (net.isIPv6(trimmed)) {
    // Strip optional zone index (e.g., fe80::1%eth0)
    const clean = trimmed.split('%')[0];
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // Unique local (fc00::/7)
    if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // Link-local (fe80::/10)
    }
    if (clean.startsWith('ff')) return true; // Multicast (ff00::/8)

    // IPv4-mapped IPv6 in dotted form: ::ffff:127.0.0.1
    const dottedMapped = clean.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
    if (dottedMapped) {
      return isPrivateIpv4Parts(dottedMapped[1].split('.').map(Number));
    }

    // IPv4-mapped IPv6 in hex form: ::ffff:7f00:1 or ::ffff:a9fe:a9fe
    const hexMapped = clean.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMapped) {
      const hi = parseInt(hexMapped[1], 16);
      const lo = parseInt(hexMapped[2], 16);
      const parts = [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff];
      return isPrivateIpv4Parts(parts);
    }

    return false;
  }

  return true;
}

/**
 * Validates and builds a safe HTTP(S) origin from request proxy/Host headers.
 * Rejects header injection characters (CRLF, whitespace, quotes, slashes, @)
 * and restricts protocol strictly to http or https.
 */
export function sanitizeOriginHeader(
  rawProto: string | undefined,
  rawHost: string | undefined,
  fallbackOrigin: string
): string {
  const protoCandidate = (rawProto ?? '').split(',')[0]?.trim().toLowerCase();
  const proto = protoCandidate === 'https' || protoCandidate === 'http' ? protoCandidate : 'http';

  const hostCandidate = (rawHost ?? '').split(',')[0]?.trim().toLowerCase();
  if (!hostCandidate || hostCandidate.length > 253) {
    return fallbackOrigin;
  }

  // Allow strictly valid DNS hostnames or IPv4 addresses with an optional valid TCP port
  const validHostPattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)(?::(\d{1,5}))?$/;
  const match = hostCandidate.match(validHostPattern);
  if (!match) {
    return fallbackOrigin;
  }
  if (match[1]) {
    const port = Number(match[1]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return fallbackOrigin;
    }
  }
  return `${proto}://${hostCandidate}`;
}

/**
 * Blocks keys that could pollute or collide with Object.prototype properties.
 */
export function isForbiddenObjectKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  return !normalized || FORBIDDEN_KEYS.has(normalized);
}

/**
 * Validates that an image URL is either empty, a safe relative asset path under /src/assets/
 * without path traversal, or a valid HTTPS URL.
 */
export function isSafeImageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || !rawUrl.trim()) return true;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..') && !/[\r\n"'<>]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
