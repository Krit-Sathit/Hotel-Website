import { NextRequest, NextResponse } from 'next/server';
import { getHotelBySlug, saveContactMessage } from '@/lib/db/mock-data';
import { sendContactNotification } from '@/lib/email/contact-notification';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(request, 'contact-submit', 10, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const body = await request.json();
    const hotelId = typeof body?.hotelId === 'string' ? body.hotelId.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (
      !hotelId ||
      hotelId.length > 120 ||
      !name ||
      name.length > 120 ||
      !email ||
      email.length > 160 ||
      !message ||
      message.length > 4000
    ) {
      return NextResponse.json({ error: 'Missing or invalid contact fields' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email address format' }, { status: 400 });
    }

    const hotel = await getHotelBySlug(hotelId);
    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 });
    }

    await saveContactMessage(hotel.id, { name, email, phone, message });

    const delivery = await sendContactNotification({
      hotelName: hotel.name,
      recipient: hotel.email,
      senderName: name,
      senderEmail: email,
      senderPhone: phone,
      message,
    });

    if (!delivery.success) {
      return NextResponse.json(
        {
          error:
            'Your message was saved, but email delivery is temporarily unavailable. Please contact the hotel directly.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { success: true },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Contact form API endpoint error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
