export type HeroMediaInfo =
  | {
      kind: 'youtube';
      videoId: string;
      embedUrl: string;
      thumbnailUrl: string;
      rawUrl: string;
    }
  | {
      kind: 'vimeo';
      videoId: string;
      embedUrl: string;
      rawUrl: string;
    }
  | {
      kind: 'video';
      rawUrl: string;
    }
  | {
      kind: 'image';
      rawUrl: string;
    };

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|ogg)(?:$|[?#])/i;

export function extractYouTubeVideoId(rawUrl?: string | null): string | null {
  const input = (rawUrl || '').trim();
  if (!input) return null;

  try {
    const parsed = new URL(input);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_RE.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_ID_RE.test(vParam)) return vParam;

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v')
      ) {
        if (YOUTUBE_ID_RE.test(parts[1])) return parts[1];
      }
    }
  } catch {
    // Not a valid absolute URL
  }

  return null;
}

export function extractVimeoVideoId(rawUrl?: string | null): string | null {
  const input = (rawUrl || '').trim();
  if (!input) return null;

  try {
    const parsed = new URL(input);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const numeric = [...parts].reverse().find((seg) => /^\d{6,12}$/.test(seg));
      if (numeric) return numeric;
    }
  } catch {
    // Not a valid absolute URL
  }

  return null;
}

export function parseHeroMedia(rawUrl?: string | null): HeroMediaInfo {
  const clean = (rawUrl || '').trim();

  const ytId = extractYouTubeVideoId(clean);
  if (ytId) {
    return {
      kind: 'youtube',
      videoId: ytId,
      embedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1&fs=0`,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      rawUrl: clean,
    };
  }

  const vimeoId = extractVimeoVideoId(clean);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      videoId: vimeoId,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?background=1&autoplay=1&loop=1&muted=1&autopause=0&dnt=1`,
      rawUrl: clean,
    };
  }

  if (DIRECT_VIDEO_EXT_RE.test(clean)) {
    return {
      kind: 'video',
      rawUrl: clean,
    };
  }

  return {
    kind: 'image',
    rawUrl: clean,
  };
}

export function isHeroVideoUrl(rawUrl?: string | null): boolean {
  const info = parseHeroMedia(rawUrl);
  return info.kind !== 'image';
}

export function getMediaPreviewImageUrl(rawUrl?: string | null): string {
  const info = parseHeroMedia(rawUrl);
  if (info.kind === 'youtube') return info.thumbnailUrl;
  if (info.kind === 'image') return info.rawUrl;
  return '';
}
