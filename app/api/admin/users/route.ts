import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getUsers, createUser, deleteUser, getAllHotels, type UserAccount } from '@/lib/db/mock-data';
import { requireCmsSession } from '@/lib/auth/cms-session';

function sanitizeUserRecord(user: UserAccount) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    hotel_id: user.hotel_id,
    created_at: user.created_at,
  };
}

export async function GET(request: Request) {
  const auth = await requireCmsSession();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const scope = new URL(request.url).searchParams.get('scope');
    const rawUsers = await getUsers();
    const safeUsers = rawUsers.map(sanitizeUserRecord);
    const hotels = await getAllHotels();

    if (scope === 'active' || auth.session.role !== 'super_admin') {
      const cookieStore = await cookies();
      const rawActiveId =
        auth.session.role === 'super_admin'
          ? cookieStore.get('active_hotel_id')?.value
          : auth.session.hotelId || cookieStore.get('active_hotel_id')?.value;
      const activeHotelId =
        !rawActiveId || rawActiveId === 'hotel-1784206393534' ? 'theparphuket' : rawActiveId;

      const activeHotel = hotels.find(
        (hotel) =>
          hotel.id === activeHotelId ||
          hotel.slug === activeHotelId ||
          hotel.slug.toLowerCase().replace(/[^a-z0-9]/g, '') ===
            activeHotelId.toLowerCase().replace(/[^a-z0-9]/g, '')
      );

      if (!activeHotel) {
        return NextResponse.json(
          { success: false, error: 'Selected hotel was not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          users: safeUsers.filter(
            (user) =>
              user.hotel_id === activeHotel.id ||
              user.hotel_id === activeHotel.slug ||
              (activeHotel.slug === 'theparphuket' &&
                (user.hotel_id === 'hotel-1784206393534' || user.hotel_id === 'the-par-phuket'))
          ),
          hotels: [{ id: activeHotel.id, name: activeHotel.name, slug: activeHotel.slug }],
          activeHotel: { id: activeHotel.id, name: activeHotel.name },
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        users: safeUsers,
        hotels: hotels.map((h) => ({ id: h.id, name: h.name, slug: h.slug })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireCmsSession();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const requestedRole = body?.role === 'super_admin' ? 'super_admin' : 'hotel_admin';
    const requestedHotelId = typeof body?.hotel_id === 'string' ? body.hotel_id.trim() : null;

    if (!email || !password || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Valid email and password (min 8 chars) are required' },
        { status: 400 }
      );
    }

    if (requestedRole === 'super_admin' && auth.session.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, error: 'Only super admins can grant super_admin role' },
        { status: 403 }
      );
    }

    const targetHotelId =
      auth.session.role === 'super_admin' ? requestedHotelId : auth.session.hotelId;

    const existingUsers = await getUsers();
    if (existingUsers.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    const newUser = await createUser({
      email,
      password,
      name: name || email.split('@')[0],
      role: requestedRole,
      hotel_id: targetHotelId,
    });

    return NextResponse.json({ success: true, user: sanitizeUserRecord(newUser) });
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to create user' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireCmsSession();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    const existingUsers = await getUsers();
    const target = existingUsers.find((u) => u.id === userId);
    if (!target) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    if (
      auth.session.role !== 'super_admin' &&
      (target.role === 'super_admin' || target.hotel_id !== auth.session.hotelId)
    ) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    await deleteUser(userId);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to delete user' }, { status: 500 });
  }
}
