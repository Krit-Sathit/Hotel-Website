import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SECURITY_RESPONSE_HEADERS } from './lib/security/http-headers';

const DOMAIN_TO_SLUG: Record<string, string> = {
  'theparphuket.com': 'the-par-phuket',
  'www.theparphuket.com': 'the-par-phuket',
  'phuketairportvilla.com': 'phuket-airport-villa',
  'www.phuketairportvilla.com': 'phuket-airport-villa',
  'phuketairvilla.com': 'phuket-airport-villa',
  'www.phuketairvilla.com': 'phuket-airport-villa',
  'annpatong.com': 'a-n-residence-patong',
  'www.annpatong.com': 'a-n-residence-patong',
  'cozydmk.com': 'cozy-donmueang-hotel',
  'www.cozydmk.com': 'cozy-donmueang-hotel',
  'rawandahotel.com': 'rawanda-resort',
  'www.rawandahotel.com': 'rawanda-resort',
  'whitecurvevilla.com': 'white-curve-villa',
  'www.whitecurvevilla.com': 'white-curve-villa',
};

const LEGACY_PATHS: Record<string, string> = {
  // These links were indexed before the public hotel routes were introduced.
  '/rc': '/',
  '/rooms/4': '/',
};

const PLATFORM_HOSTS = new Set([
  'flowweb.flowhubhotel.com',
  'www.flowweb.flowhubhotel.com',
  'hotel-website-gamma-five.vercel.app',
  'localhost',
  '127.0.0.1',
]);

function withSecurityHeaders(response: NextResponse): NextResponse {
  for (const { key, value } of SECURITY_RESPONSE_HEADERS) {
    if (!response.headers.has(key)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export default function proxy(request: NextRequest) {
  const rawHost =
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.hostname ||
    '';
  const host = rawHost.split(',')[0].trim().toLowerCase().split(':')[0];
  const normalizedHost = host.replace(/^www\./, '');
  const pathname = request.nextUrl.pathname;

  if (
    PLATFORM_HOSTS.has(host) ||
    PLATFORM_HOSTS.has(normalizedHost) ||
    host.endsWith('.flowhubhotel.com') ||
    host.endsWith('.flowstay.live') ||
    host.endsWith('.vercel.app')
  ) {
    if (pathname === '/favicon.ico') {
      const url = request.nextUrl.clone();
      url.pathname = '/hotel-icon.svg';
      return withSecurityHeaders(NextResponse.rewrite(url));
    }
    if (pathname.startsWith('/sites/')) {
      const seg = pathname.split('/')[2]?.trim().toLowerCase();
      if (seg) {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-tenant-slug', seg);
        return withSecurityHeaders(
          NextResponse.next({
            request: { headers: requestHeaders },
          })
        );
      }
    }
    return withSecurityHeaders(NextResponse.next());
  }

  const slug =
    DOMAIN_TO_SLUG[host] ||
    DOMAIN_TO_SLUG[normalizedHost] ||
    (host.includes('phuketairport') ||
    host.includes('phuketairvilla') ||
    host.includes('airportvilla')
      ? 'phuket-airport-villa'
      : host.includes('annpatong')
      ? 'a-n-residence-patong'
      : host.includes('cozydmk')
      ? 'cozy-donmueang-hotel'
      : host.includes('rawandahotel') || host.includes('rawanda')
      ? 'rawanda-resort'
      : host.includes('whitecurve')
      ? 'white-curve-villa'
      : host.includes('thepar')
      ? 'the-par-phuket'
      : null);

  if (slug) {
    if (pathname === '/favicon.ico') {
      const url = request.nextUrl.clone();
      url.pathname =
        slug === 'a-n-residence-patong'
          ? '/brands/annpatong-icon.png'
          : slug === 'cozy-donmueang-hotel'
          ? '/brands/cozydmk-icon.png'
          : '/hotel-icon.svg';
      return withSecurityHeaders(NextResponse.rewrite(url));
    }

    const legacyDestination = LEGACY_PATHS[pathname];
    if (legacyDestination) {
      const url = request.nextUrl.clone();
      url.pathname = legacyDestination;
      return withSecurityHeaders(NextResponse.redirect(url, 308));
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-tenant-slug', slug);

    if (pathname.startsWith('/sites/')) {
      return withSecurityHeaders(
        NextResponse.next({
          request: { headers: requestHeaders },
        })
      );
    }

    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? `/sites/${slug}` : `/sites/${slug}${pathname}`;

    return withSecurityHeaders(
      NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      })
    );
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    '/((?!api|storage|supabase-media|brands|_next/static|_next/image|sitemap.xml|robots.txt).*)',
  ],
};
