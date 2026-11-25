import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag, updateTag } from 'next/cache';
import { clearFlowStayCache } from '@/lib/db/mock-data';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

function buildCorsHeaders(origin?: string | null): Record<string, string> {
  const allowedOrigin =
    origin &&
    (origin === 'https://flowstay.live' ||
      origin === 'https://www.flowstay.live' ||
      origin.endsWith('.flowhubhotel.com'))
      ? origin
      : 'https://flowstay.live';

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function OPTIONS(request: NextRequest) {
  return NextResponse.json({}, { headers: buildCorsHeaders(request.headers.get('origin')) });
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'flowstay-sync', 20, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  const corsHeaders = buildCorsHeaders(request.headers.get('origin'));
  const configuredSecret = (process.env['FLOWSTAY_SYNC_SECRET'] || '').trim();
  if (configuredSecret) {
    const authHeader = request.headers.get('authorization') || '';
    if (authHeader !== `Bearer ${configuredSecret}`) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized sync request' },
        { status: 401, headers: corsHeaders }
      );
    }
  }

  try {
    const body = await request.json().catch(() => ({}));
    const rawHotelId = body?.hotelId ? String(body.hotelId).trim().slice(0, 80) : '';
    const rawSlug = body?.slug
      ? String(body.slug)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '')
          .slice(0, 80)
      : '';

    clearFlowStayCache(rawSlug || rawHotelId);
    if (rawHotelId && rawSlug) {
      clearFlowStayCache(rawHotelId);
      clearFlowStayCache(`hotel-${rawHotelId}`);
    }

    try {
      revalidateTag('hotel-content', { expire: 0 });
    } catch {
      try {
        updateTag('hotel-content');
      } catch {
        // ignore if neither is supported in current context
      }
    }

    revalidatePath('/', 'layout');
    if (rawSlug) {
      revalidatePath(`/sites/${rawSlug}`, 'layout');
    }
    if (rawHotelId) {
      revalidatePath(`/sites/hotel-${rawHotelId}`, 'layout');
      revalidatePath(`/sites/${rawHotelId}`, 'layout');
    }

    return NextResponse.json(
      {
        success: true,
        revalidated: true,
        hotelId: rawHotelId || null,
        slug: rawSlug || null,
        syncedAt: new Date().toISOString(),
      },
      { headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to sync' },
      { status: 500, headers: corsHeaders }
    );
  }
}
