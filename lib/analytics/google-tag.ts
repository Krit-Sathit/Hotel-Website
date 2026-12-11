const TENANT_GOOGLE_TAG_CONTAINERS: Record<string, string> = {
  'cozy-donmueang-hotel': 'GTM-KNT558RM',
  cozydonmueanghotel: 'GTM-KNT558RM',
  cozydmk: 'GTM-KNT558RM',
};

const VALID_GTM_ID_REGEX = /^GTM-[A-Z0-9]{4,16}$/;

export function resolveGoogleTagContainerId(params: {
  host?: string | null;
  tenantSlug?: string | null;
}): string | null {
  const rawHost = (params.host || '').split(',')[0].trim().toLowerCase().split(':')[0];
  let candidate: string | null = null;

  if (rawHost === 'cozydmk.com' || rawHost === 'www.cozydmk.com' || rawHost.includes('cozydmk')) {
    candidate = 'GTM-KNT558RM';
  } else if (params.tenantSlug) {
    const cleanSlug = params.tenantSlug.trim().toLowerCase();
    const normSlug = cleanSlug.replace(/[^a-z0-9]/g, '');
    candidate =
      TENANT_GOOGLE_TAG_CONTAINERS[cleanSlug] ||
      TENANT_GOOGLE_TAG_CONTAINERS[normSlug] ||
      null;
  }

  if (candidate && VALID_GTM_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return null;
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
