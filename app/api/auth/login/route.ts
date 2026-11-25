import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { authenticateUser } from '@/lib/db/mock-data';
import { applyCmsSessionCookies } from '@/lib/auth/cms-session';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

export async function GET() {
  return NextResponse.json(
    { error: 'Method Not Allowed' },
    { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'cms-login', 10, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const remember = body?.remember !== false;

    if (!email || !password || email.length > 200 || password.length > 200) {
      return NextResponse.json(
        { error: 'Invalid email address or security password. Access denied.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const adminEnvEmail = (process.env['CMS_ADMIN_EMAIL'] || '').trim().toLowerCase();
    const adminEnvPassword = process.env['CMS_ADMIN_PASSWORD'] || '';

    const isEnvSuperAdmin =
      Boolean(adminEnvEmail && adminEnvPassword) &&
      email === adminEnvEmail &&
      password === adminEnvPassword;

    const matchedUser = isEnvSuperAdmin ? null : await authenticateUser(email, password);

    if (!isEnvSuperAdmin && !matchedUser) {
      return NextResponse.json(
        { error: 'Invalid email address or security password. Access denied.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const role: 'super_admin' | 'hotel_admin' = isEnvSuperAdmin
      ? 'super_admin'
      : matchedUser?.role || 'hotel_admin';

    const cookieStore = await cookies();
    const existingActiveHotel = cookieStore.get('active_hotel_id')?.value;
    let activeHotelId = 'theparphuket';

    if (role === 'super_admin') {
      if (existingActiveHotel && existingActiveHotel !== 'hotel-1784206393534') {
        activeHotelId = existingActiveHotel;
      }
    } else if (matchedUser?.hotel_id) {
      activeHotelId =
        matchedUser.hotel_id === 'hotel-1784206393534'
          ? 'theparphuket'
          : matchedUser.hotel_id;
    }

    const response = NextResponse.json(
      {
        success: true,
        role,
        activeHotelId,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    applyCmsSessionCookies(response, {
      email,
      role,
      activeHotelId,
      rememberMe: remember,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: 'Authentication server error. Please try again.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
