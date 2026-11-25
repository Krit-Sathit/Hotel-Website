import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const CMS_SESSION_COOKIE = 'cms_session';

export interface CmsSessionPayload {
  email: string;
  role: 'super_admin' | 'hotel_admin';
  hotelId: string | null;
  exp: number;
}

function getSessionSecret(): string {
  const env = process.env;
  return (
    env['CMS_SESSION_SECRET'] ||
    env['SUPABASE_SERVICE_ROLE_KEY'] ||
    env['GEMINI_API_KEY'] ||
    'flowstay-cms-hmac-fallback-v1-9c7e4f2a8b1d'
  );
}

function signBase64Url(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createCmsSessionToken(params: {
  email: string;
  role: 'super_admin' | 'hotel_admin';
  hotelId?: string | null;
  ttlSeconds?: number;
}): string {
  const ttl = params.ttlSeconds ?? 60 * 60 * 24 * 30; // 30 days
  const payload: CmsSessionPayload = {
    email: params.email.trim().toLowerCase(),
    role: params.role,
    hotelId: params.hotelId ?? null,
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signBase64Url(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyCmsSessionToken(token?: string | null): CmsSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signBase64Url(payloadB64);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as CmsSessionPayload;
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.role !== 'super_admin' && parsed.role !== 'hotel_admin') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getVerifiedCmsSession(): Promise<CmsSessionPayload | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(CMS_SESSION_COOKIE)?.value;
  return verifyCmsSessionToken(rawToken);
}

export async function requireCmsSession(): Promise<
  | { ok: true; session: CmsSessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getVerifiedCmsSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication required' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }
  return { ok: true, session };
}

export function applyCmsSessionCookies(
  response: NextResponse,
  params: {
    email: string;
    role: 'super_admin' | 'hotel_admin';
    activeHotelId: string;
    rememberMe?: boolean;
  }
) {
  const maxAge = params.rememberMe === false ? 60 * 60 * 12 : 60 * 60 * 24 * 30;
  const isProd = process.env.NODE_ENV === 'production';

  const token = createCmsSessionToken({
    email: params.email,
    role: params.role,
    hotelId: params.role === 'super_admin' ? null : params.activeHotelId,
    ttlSeconds: maxAge,
  });

  response.cookies.set(CMS_SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge,
  });

  const uiCookieOpts = {
    path: '/',
    secure: isProd,
    sameSite: 'lax' as const,
    maxAge,
  };

  response.cookies.set('auth_session', 'authenticated', uiCookieOpts);
  response.cookies.set('user_role', params.role, uiCookieOpts);
  response.cookies.set('user_email', params.email.trim().toLowerCase(), uiCookieOpts);
  response.cookies.set('active_hotel_id', params.activeHotelId, uiCookieOpts);
}

export function clearCmsSessionCookies(response: NextResponse) {
  const expiredOpts = { path: '/', maxAge: 0 };
  response.cookies.set(CMS_SESSION_COOKIE, '', { ...expiredOpts, httpOnly: true });
  response.cookies.set('auth_session', '', expiredOpts);
  response.cookies.set('user_role', '', expiredOpts);
  response.cookies.set('user_email', '', expiredOpts);
}
