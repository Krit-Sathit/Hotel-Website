import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isSupabaseConfigured, uploadSupabaseFile } from '@/lib/db/supabase-client';
import { requireCmsSession } from '@/lib/auth/cms-session';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rate-limit';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

function detectImageMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // GIF: GIF87a / GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'image/gif';
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  // AVIF: ....ftypavif / ftypavis
  const box = buf.subarray(4, 12).toString('ascii');
  if (box === 'ftypavif' || box === 'ftypavis') {
    return 'image/avif';
  }

  return null;
}

export async function GET() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireCmsSession();
  if (!auth.ok) {
    return auth.response;
  }

  const rl = checkRateLimit(request, 'admin-media-upload', 30, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl.retryAfterSec);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'File size must be greater than 0 and at most 10 MB.' },
        { status: 413 }
      );
    }

    const declaredMime = (file.type || '').toLowerCase().trim();
    if (!ALLOWED_IMAGE_MIMES[declaredMime]) {
      return NextResponse.json(
        { error: 'Unsupported file format. Allowed formats: JPEG, PNG, WEBP, GIF, AVIF.' },
        { status: 415 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const verifiedMime = detectImageMimeFromMagicBytes(buffer);
    if (!verifiedMime || !ALLOWED_IMAGE_MIMES[verifiedMime]) {
      return NextResponse.json(
        { error: 'File content does not match a valid raster image signature.' },
        { status: 415 }
      );
    }

    const safeExt = ALLOWED_IMAGE_MIMES[verifiedMime];
    const baseStem = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60) || 'image';
    const filename = `${Date.now()}-${baseStem}${safeExt}`;

    if (isSupabaseConfigured) {
      try {
        const publicUrl = await uploadSupabaseFile('hotel-media', filename, buffer, verifiedMime);
        return NextResponse.json(
          { success: true, url: publicUrl },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      } catch (storageError) {
        console.error('Supabase Storage upload error:', storageError);
        return NextResponse.json(
          { error: 'Image could not be saved to persistent storage.' },
          { status: 502 }
        );
      }
    }

    if (process.env.VERCEL === '1') {
      return NextResponse.json(
        {
          error:
            'Persistent media storage is not configured. Connect Supabase before uploading images.',
        },
        { status: 503 }
      );
    }

    try {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const filePath = path.join(uploadsDir, filename);
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${filename}`;
      return NextResponse.json(
        { success: true, url: publicUrl },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } catch {
      return NextResponse.json({ error: 'Local media storage is unavailable.' }, { status: 500 });
    }
  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
