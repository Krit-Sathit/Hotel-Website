import type { NextConfig } from 'next';
import { SECURITY_RESPONSE_HEADERS } from './lib/security/http-headers';

const supabaseOrigin = (
  process.env['SUPABASE_URL'] ||
  process.env['NEXT_PUBLIC_SUPABASE_URL'] ||
  'https://wtoxhcakphoqknzfelgq.supabase.co'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: SECURITY_RESPONSE_HEADERS,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/storage/:path*',
        destination: 'https://flowstay.live/storage/:path*',
      },
      {
        source: '/supabase-media/:path*',
        destination: `${supabaseOrigin}/storage/v1/object/public/:path*`,
      },
      {
        source: '/:tenant(the-par-phuket|theparphuket|hotel-a|hotel-b|phuket-airport-villa|a-n-residence-patong|cozy-donmueang-hotel|rawanda-resort|white-curve-villa)',
        destination: '/sites/:tenant',
      },
      {
        source: '/:tenant(the-par-phuket|theparphuket|hotel-a|hotel-b|phuket-airport-villa|a-n-residence-patong|cozy-donmueang-hotel|rawanda-resort|white-curve-villa)/:path*',
        destination: '/sites/:tenant/:path*',
      },
    ];
  },
};

export default nextConfig;
