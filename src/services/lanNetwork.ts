export interface LanNetworkInfo {
  port: number;
  lanIps: string[];
  lanUrls: string[];
}

export interface NormalizedLanEndpoint {
  httpBase: string;
  wsUrl: string;
  displayHost: string;
}

export function isLoopbackHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0') return true;
  if (h.startsWith('127.')) return true;
  return false;
}

export function normalizeLanServerEndpoint(raw: string, fallbackPort = 3000): NormalizedLanEndpoint | null {
  let trimmed = String(raw ?? '').trim();
  if (!trimmed) return null;

  // Strip trailing slashes & known endpoint suffixes
  trimmed = trimmed.replace(/\/+$/, '').replace(/\/(ws|api)$/i, '');

  const hasScheme = /^[a-z]+:\/\//i.test(trimmed);
  let candidate = hasScheme ? trimmed : `http://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (!parsed.hostname) return null;

  const isSecure = parsed.protocol === 'https:' || parsed.protocol === 'wss:';
  const httpProto = isSecure ? 'https:' : 'http:';
  const wsProto = isSecure ? 'wss:' : 'ws:';

  // If bare IP/hostname without port was given over plain http, apply fallbackPort (default 3000)
  const hadExplicitPort = Boolean(parsed.port);
  const portPart = hadExplicitPort
    ? `:${parsed.port}`
    : !hasScheme && fallbackPort > 0
      ? `:${fallbackPort}`
      : '';

  const hostLower = parsed.hostname.includes(':') ? `[${parsed.hostname}]` : parsed.hostname;
  const hostWithPort = `${hostLower}${portPart}`;
  const httpBase = `${httpProto}//${hostWithPort}`;
  const wsUrl = `${wsProto}//${hostWithPort}/ws`;

  return {
    httpBase,
    wsUrl,
    displayHost: hostWithPort,
  };
}

export function buildLanShareUrl(options: {
  currentHref: string;
  preferredLanOrigin?: string | null;
  query: Record<string, string | undefined>;
}): string {
  let url: URL;
  try {
    url = new URL(options.currentHref);
  } catch {
    url = new URL('http://localhost:3000/');
  }

  if (options.preferredLanOrigin && isLoopbackHostname(url.hostname)) {
    try {
      const lan = new URL(options.preferredLanOrigin);
      url.protocol = lan.protocol;
      url.hostname = lan.hostname;
      url.port = lan.port;
    } catch {
      // Ignore malformed preferred origin and keep existing host
    }
  }

  url.search = '';
  url.hash = '';
  for (const [key, value] of Object.entries(options.query)) {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, value);
    }
  }

  return url.toString();
}

export async function fetchLanNetworkInfo(httpBase = ''): Promise<LanNetworkInfo | null> {
  if (typeof fetch === 'undefined') return null;
  const base = httpBase.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/network-info`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      port?: number;
      lanIps?: unknown;
      lanUrls?: unknown;
    };
    if (!data?.ok) return null;
    const lanIps = Array.isArray(data.lanIps)
      ? data.lanIps.filter((x): x is string => typeof x === 'string' && x.length > 0)
      : [];
    const lanUrls = Array.isArray(data.lanUrls)
      ? data.lanUrls.filter((x): x is string => typeof x === 'string' && x.length > 0)
      : [];
    return {
      port: typeof data.port === 'number' ? data.port : 3000,
      lanIps,
      lanUrls,
    };
  } catch {
    return null;
  }
}
