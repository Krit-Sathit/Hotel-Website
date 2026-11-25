import { NextRequest, NextResponse } from 'next/server';
import { registerNewHotel, createUser, getUsers } from '@/lib/db/mock-data';
import { getVerifiedCmsSession, applyCmsSessionCookies } from '@/lib/auth/cms-session';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'hotel-register', 5, 10 * 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const existingSession = await getVerifiedCmsSession();
    const body = await request.json();
    const hotelName = typeof body?.hotelName === 'string' ? body.hotelName.trim() : '';
    const normalizedSlug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : '';
    const normalizedEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const ownerName = typeof body?.name === 'string' ? body.name.trim() : '';

    if (
      !hotelName ||
      hotelName.length > 120 ||
      !normalizedSlug ||
      normalizedSlug.length > 80 ||
      !normalizedEmail ||
      normalizedEmail.length > 160
    ) {
      return NextResponse.json(
        { error: 'Hotel name, subdomain, and email are required.' },
        { status: 400 }
      );
    }

    if (!existingSession && (!password || password.length < 8)) {
      return NextResponse.json(
        { error: 'A password of at least 8 characters is required.' },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
      return NextResponse.json(
        { error: 'The subdomain may only contain lowercase letters, numbers, and hyphens.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const hotelId = await registerNewHotel(hotelName, normalizedSlug, normalizedEmail);

    if (!existingSession && password) {
      const users = await getUsers();
      if (!users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        await createUser({
          email: normalizedEmail,
          password,
          name: ownerName || normalizedEmail.split('@')[0],
          role: 'hotel_admin',
          hotel_id: hotelId,
        });
      }
    }

    const response = NextResponse.json(
      { success: true, hotelId },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    if (existingSession) {
      applyCmsSessionCookies(response, {
        email: existingSession.email,
        role: existingSession.role,
        activeHotelId: hotelId,
      });
    } else {
      applyCmsSessionCookies(response, {
        email: normalizedEmail,
        role: 'hotel_admin',
        activeHotelId: hotelId,
      });
    }

    return response;
  } catch (error) {
    console.error('Hotel registration API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to create the hotel.' },
      { status: 500 }
    );
  }
}
