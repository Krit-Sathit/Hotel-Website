import { NextRequest, NextResponse } from 'next/server';
import { clearCmsSessionCookies } from '@/lib/auth/cms-session';

function getOrigin(request: NextRequest): string {
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    (request.url.startsWith('https') ? 'https' : 'http');
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host') ||
    'flowweb.flowhubhotel.com';
  return `${proto}://${host}`.replace(/\/$/, '');
}

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/auth/login', getOrigin(request)));
  clearCmsSessionCookies(response);
  return response;
}

export async function POST() {
  const response = NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  clearCmsSessionCookies(response);
  return response;
}
