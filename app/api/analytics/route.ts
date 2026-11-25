import { NextRequest, NextResponse } from 'next/server';
import { trackAnalyticsEvent } from '@/lib/db/mock-data';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

const ALLOWED_EVENTS = new Set(['page_view', 'booking_click', 'widget_use']);

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'public-analytics', 60, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const body = await request.json();
    const hotelId = typeof body?.hotelId === 'string' ? body.hotelId.trim() : '';
    const eventType = typeof body?.eventType === 'string' ? body.eventType.trim() : '';
    const pagePath = typeof body?.pagePath === 'string' ? body.pagePath.trim() : '';
    const roomId = typeof body?.roomId === 'string' ? body.roomId.trim().slice(0, 80) : undefined;

    if (
      !hotelId ||
      hotelId.length > 120 ||
      !ALLOWED_EVENTS.has(eventType) ||
      !pagePath ||
      pagePath.length > 256 ||
      !pagePath.startsWith('/')
    ) {
      return NextResponse.json({ error: 'Invalid tracking parameters' }, { status: 400 });
    }

    await trackAnalyticsEvent(
      hotelId,
      eventType as 'page_view' | 'booking_click' | 'widget_use',
      pagePath,
      roomId
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Analytics tracking endpoint error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
