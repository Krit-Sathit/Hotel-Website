import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

const FLOWSTAY_API_BASE =
  process.env.FLOWSTAY_API_URL ||
  process.env.NEXT_PUBLIC_FLOWSTAY_URL ||
  'https://flowstay.live';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'booking-create', 15, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const body = await request.json();
    const { tenantPrefix = '', ...bookingInput } = body || {};

    const hotelId = Number(bookingInput.hotelId);
    const roomTypeId = Number(bookingInput.roomTypeId);
    const ratePlanId = Number(bookingInput.ratePlanId);
    const checkIn = String(bookingInput.checkIn || '').trim();
    const checkOut = String(bookingInput.checkOut || '').trim();
    const guestFirstName = String(bookingInput.guestFirstName || '').trim();
    const guestLastName = String(bookingInput.guestLastName || '').trim();
    const guestEmail = String(bookingInput.guestEmail || '').trim();

    if (
      !Number.isFinite(hotelId) ||
      hotelId <= 0 ||
      !Number.isFinite(roomTypeId) ||
      roomTypeId <= 0 ||
      !Number.isFinite(ratePlanId) ||
      ratePlanId <= 0 ||
      !ISO_DATE_RE.test(checkIn) ||
      !ISO_DATE_RE.test(checkOut) ||
      checkOut <= checkIn ||
      !guestFirstName ||
      guestFirstName.length > 100 ||
      !guestLastName ||
      guestLastName.length > 100 ||
      !EMAIL_RE.test(guestEmail) ||
      guestEmail.length > 160
    ) {
      return NextResponse.json(
        { error: 'Invalid reservation details provided.' },
        { status: 400 }
      );
    }

    const proto =
      request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
      (request.url.startsWith('https') ? 'https' : 'http');
    const host =
      request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
      request.headers.get('host') ||
      'theparphuket.com';

    const siteOrigin = `${proto}://${host}`.replace(/\/$/, '');
    const cleanPrefix = tenantPrefix
      ? `/${String(tenantPrefix).replace(/[^a-zA-Z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '')}`
      : '';
    const returnOrigin = `${siteOrigin}${cleanPrefix}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(`${FLOWSTAY_API_BASE}/api/trpc/booking.create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Referer: `${returnOrigin}/`,
        },
        body: JSON.stringify({
          json: {
            ...bookingInput,
            guestFirstName,
            guestLastName,
            guestEmail,
            specialRequests: bookingInput.specialRequests
              ? String(bookingInput.specialRequests).slice(0, 1000)
              : undefined,
            returnOrigin,
          },
        }),
        signal: controller.signal,
      });

      const payload = await res.json();

      if (!res.ok || payload?.error) {
        const errMsg =
          payload?.error?.json?.message ||
          payload?.error?.message ||
          'Failed to create booking';
        return NextResponse.json({ error: errMsg }, { status: res.status || 400 });
      }

      const result = payload?.result?.data?.json ?? payload?.result?.data;
      return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    console.error('[Booking Create Proxy] Error:', error);
    return NextResponse.json(
      { error: 'Unable to process booking request' },
      { status: 500 }
    );
  }
}
