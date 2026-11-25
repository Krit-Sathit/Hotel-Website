import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

const FLOWSTAY_API_BASE =
  process.env.FLOWSTAY_API_URL ||
  process.env.NEXT_PUBLIC_FLOWSTAY_URL ||
  'https://flowstay.live';

async function fetchTrpcQuery(
  procedure: string,
  inputObj: Record<string, unknown>,
  timeoutMs = 6000
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const encoded = encodeURIComponent(JSON.stringify({ json: inputObj }));
    const res = await fetch(`${FLOWSTAY_API_BASE}/api/trpc/${procedure}?input=${encoded}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const payload = await res.json();
    return payload?.result?.data?.json ?? payload?.result?.data ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function maskEmail(email?: string | null): string {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '';
  const [local, domain] = email.trim().split('@');
  if (!local || !domain) return '';
  const visible = local.length <= 2 ? local[0] || '*' : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function maskLastName(lastName?: string | null): string {
  if (!lastName || typeof lastName !== 'string' || !lastName.trim()) return '';
  return `${lastName.trim()[0]}.`;
}

function toSafePublicBookingSummary(raw: any) {
  return {
    id: raw.id,
    confirmationNumber: raw.confirmationNumber,
    status: raw.status,
    paymentStatus: raw.paymentStatus,
    currency: raw.currency || 'THB',
    totalAmount: raw.totalAmount,
    hotelPayoutAmount: raw.hotelPayoutAmount ? 1 : 0,
    checkIn: raw.checkIn,
    checkOut: raw.checkOut,
    roomTypeName: raw.roomTypeName,
    roomTypeNameEn: raw.roomTypeNameEn,
    ratePlanName: raw.ratePlanName,
    ratePlanNameEn: raw.ratePlanNameEn,
    promotionName: raw.promotionName,
    promotionNameEn: raw.promotionNameEn,
    roomItems: Array.isArray(raw.roomItems)
      ? raw.roomItems.map((it: any) => ({
          quantity: it.quantity,
          roomTypeName: it.roomTypeName,
          roomTypeNameEn: it.roomTypeNameEn,
          ratePlanName: it.ratePlanName,
          ratePlanNameEn: it.ratePlanNameEn,
          totalPrice: it.totalPrice,
        }))
      : undefined,
    guestFirstName: raw.guestFirstName || '',
    guestLastName: maskLastName(raw.guestLastName),
    guestEmail: maskEmail(raw.guestEmail),
  };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(request, 'booking-status-get', 20, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!bookingId || !Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 });
  }

  const booking = await fetchTrpcQuery('booking.getById', { id: bookingId });
  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  return NextResponse.json(
    { booking: toSafePublicBookingSummary(booking) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(request, 'booking-status-verify', 15, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!bookingId || !Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${FLOWSTAY_API_BASE}/api/trpc/booking.verifyPayment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ json: { bookingId } }),
      signal: controller.signal,
    });

    const payload = await res.json();
    const result = payload?.result?.data?.json ?? payload?.result?.data ?? null;
    return NextResponse.json(
      {
        status: result?.status || 'pending',
        paymentStatus: result?.paymentStatus || 'pending',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  } finally {
    clearTimeout(timer);
  }
}
