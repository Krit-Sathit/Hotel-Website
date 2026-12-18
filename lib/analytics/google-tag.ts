const TENANT_GOOGLE_TAG_IDS: Record<string, string> = {
  'cozy-donmueang-hotel': 'AW-18628106252',
  cozydonmueanghotel: 'AW-18628106252',
  cozydmk: 'AW-18628106252',
};

const VALID_GOOGLE_TAG_ID_REGEX = /^(?:GTM|AW|G|GT)-[A-Z0-9]{4,20}$/;

export interface ResolvedGoogleTagConfig {
  id: string;
  scriptSrc: string;
  inlineInit: string;
}

export function resolveGoogleTagContainerId(params: {
  host?: string | null;
  tenantSlug?: string | null;
}): string | null {
  const rawHost = (params.host || '').split(',')[0].trim().toLowerCase().split(':')[0];
  let candidate: string | null = null;

  if (rawHost === 'cozydmk.com' || rawHost === 'www.cozydmk.com' || rawHost.includes('cozydmk')) {
    candidate = 'AW-18628106252';
  } else if (params.tenantSlug) {
    const cleanSlug = params.tenantSlug.trim().toLowerCase();
    const normSlug = cleanSlug.replace(/[^a-z0-9]/g, '');
    candidate =
      TENANT_GOOGLE_TAG_IDS[cleanSlug] ||
      TENANT_GOOGLE_TAG_IDS[normSlug] ||
      null;
  }

  if (candidate && VALID_GOOGLE_TAG_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return null;
}

export function resolveGoogleTagConfig(params: {
  host?: string | null;
  tenantSlug?: string | null;
}): ResolvedGoogleTagConfig | null {
  const id = resolveGoogleTagContainerId(params);
  if (!id) return null;

  const isGtmContainer = id.startsWith('GTM-');
  const scriptSrc = isGtmContainer
    ? `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`
    : `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  const inlineInit = isGtmContainer
    ? `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());`
    : `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', '${id}');`;

  return { id, scriptSrc, inlineInit };
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Safely dispatches a Google Tag / GA4 / Google Ads conversion event ONLY on
 * tenant sites where Google Tag (`window.gtag` / `window.dataLayer`) is active.
 */
export function trackGoogleTagEvent(
  eventName: string,
  params: Record<string, unknown> = {}
): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...params });
    }
  } catch {
    // Never allow analytics errors to disrupt guest UX
  }
}
