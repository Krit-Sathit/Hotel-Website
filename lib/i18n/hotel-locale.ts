import type {
  Hotel,
  HeroSlide,
  HomepageSection,
  Room,
  Promotion,
  GalleryPhoto,
} from '@/lib/db/mock-data';
import {
  isTheParPhuketHotel,
  resolveHotelSeo,
  resolveHotelHighlights,
} from '@/lib/hotel-seo-highlights';
import { buildGoogleDirectionsUrl, extractLatLng } from '@/lib/map-utils';

export type HotelLocale = 'en' | 'th';

export const HOTEL_LOCALE_COOKIE = 'hotel_locale';

export function parseHotelLocale(raw?: string | null): HotelLocale {
  return raw?.trim().toLowerCase() === 'th' ? 'th' : 'en';
}

const AMENITY_EN_TO_TH: Record<string, string> = {
  'free wifi': 'Wi-Fi ฟรี',
  'free wi-fi': 'Wi-Fi ฟรี',
  'wi-fi': 'Wi-Fi ฟรี',
  wifi: 'Wi-Fi ฟรี',
  'high-speed wi-fi': 'Wi-Fi ความเร็วสูงฟรี',
  'air conditioning': 'เครื่องปรับอากาศ',
  minibar: 'มินิบาร์',
  'private bathroom': 'ห้องน้ำส่วนตัว',
  shower: 'ฝักบัวอาบน้ำ',
  hairdryer: 'ไดร์เป่าผม',
  towels: 'ผ้าเช็ดตัว',
  'flat-screen tv': 'ทีวีจอแบน',
  'satellite channels': 'ช่องดาวเทียม',
  telephone: 'โทรศัพท์ในห้องพัก',
  'socket near bed': 'ปลั๊กไฟข้างเตียง',
  'wake-up service': 'บริการโทรปลุก',
  'alarm clock': 'นาฬิกาปลุก',
  'clothes rack': 'ราวแขวนเสื้อผ้า',
  desk: 'โต๊ะทำงาน',
  balcony: 'ระเบียงส่วนตัว',
  'garden view': 'วิวสวน',
  'pool view': 'วิวสระว่ายน้ำ',
  'sea view': 'วิวทะเล',
  'city view': 'วิวเมือง',
  'mountain view': 'วิวภูเขา',
  'sitting area': 'มุมนั่งเล่น',
  linens: 'ชุดเครื่องนอนคุณภาพสูง',
  'interconnecting rooms': 'ห้องเชื่อมถึงกัน',
  'outdoor furniture': 'เฟอร์นิเจอร์ระเบียงกลางแจ้ง',
  'ironing facilities': 'อุปกรณ์รีดผ้า',
  bathtub: 'อ่างอาบน้ำ',
  'free toiletries': 'ของใช้ในห้องน้ำฟรี',
  toiletries: 'ของใช้ในห้องน้ำฟรี',
  bathrobe: 'เสื้อคลุมอาบน้ำ',
  slippers: 'รองเท้าแตะในห้องพัก',
  'no smoking': 'ห้องปลอดบุหรี่',
  'electric kettle': 'กาต้มน้ำไฟฟ้า',
  'tea/coffee maker': 'ชุดชงชาและกาแฟ',
  refrigerator: 'ตู้เย็น',
  'dining area': 'พื้นที่รับประทานอาหาร',
  safe: 'ตู้นิรภัย',
  wardrobe: 'ตู้เสื้อผ้า',
};

const BED_TYPE_EN_TO_TH: Record<string, string> = {
  'king bed': 'เตียงคิงไซส์',
  king: 'เตียงคิงไซส์',
  'queen bed': 'เตียงควีนไซส์',
  queen: 'เตียงควีนไซส์',
  'double bed': 'เตียงใหญ่',
  double: 'เตียงใหญ่',
  'twin beds': 'เตียงแฝด (2 เตียงเดี่ยว)',
  'twin bed': 'เตียงแฝด',
  twin: 'เตียงแฝด',
  'single bed': 'เตียงเดี่ยว',
  single: 'เตียงเดี่ยว',
  'bunk bed': 'เตียงสองชั้น',
  'standard bed': 'เตียงมาตรฐาน',
};

export function translateAmenityLabel(label: string, locale: HotelLocale): string {
  if (locale !== 'th' || !label) return label;
  const key = label.trim().toLowerCase();
  return AMENITY_EN_TO_TH[key] || label;
}

export function translateBedType(bedType: string, locale: HotelLocale): string {
  if (locale !== 'th' || !bedType) return bedType;
  const key = bedType.trim().toLowerCase();
  return BED_TYPE_EN_TO_TH[key] || bedType;
}

export function cleanMultilineText(val?: string | null): string {
  if (typeof val !== 'string' || !val.trim()) return '';
  return val.replace(/\r\n/g, '\n').replace(/^\n+|\s+$/g, '');
}

export function splitFormattedParagraphs(text?: string | null): string[] {
  const cleaned = cleanMultilineText(text);
  if (!cleaned) return [];
  return cleaned
    .split(/\n[ \t]*\n+/)
    .map((block) => block.replace(/^\n+|\n+$/g, ''))
    .filter((block) => block.trim().length > 0);
}

export function normalizeInlineText(val?: string | null): string {
  if (typeof val !== 'string' || !val.trim()) return '';
  return val.replace(/\s+/g, ' ').trim();
}

export function rewritePublicMediaUrl(url?: string | null): string {
  if (typeof url !== 'string' || !url.trim()) return '';
  return url
    .trim()
    .replace(
      /^https?:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i,
      '/supabase-media/'
    )
    .replace(/^https?:\/\/(www\.)?flowstay\.live\/storage\//i, '/storage/');
}

export function localizeHotel(hotel: Hotel, locale: HotelLocale): Hotel {
  const baseAddress = normalizeInlineText(hotel.address);
  const basePhone = normalizeInlineText(hotel.phone);
  if (locale !== 'th') {
    return {
      ...hotel,
      address: baseAddress,
      phone: basePhone,
      logo_url: hotel.logo_url ? rewritePublicMediaUrl(hotel.logo_url) : null,
      favicon_url: hotel.favicon_url ? rewritePublicMediaUrl(hotel.favicon_url) : null,
    };
  }
  return {
    ...hotel,
    name: hotel.name_th?.trim() || hotel.name,
    address: normalizeInlineText(hotel.address_th) || baseAddress,
    phone: basePhone,
    description: cleanMultilineText(hotel.description_th) || hotel.description,
    logo_url: hotel.logo_url ? rewritePublicMediaUrl(hotel.logo_url) : null,
    favicon_url: hotel.favicon_url ? rewritePublicMediaUrl(hotel.favicon_url) : null,
  };
}

export function sanitizeHotelForPublicClient(hotel: Hotel): Hotel {
  const sanitizedSocials = {
    facebook: hotel.social_links?.facebook || '',
    instagram: hotel.social_links?.instagram || '',
    whatsapp: hotel.social_links?.whatsapp || '',
    line: hotel.social_links?.line || '',
    twitter: hotel.social_links?.twitter || '',
  };
  return {
    id: hotel.slug,
    name: hotel.name,
    slug: hotel.slug,
    custom_domain: null,
    status: hotel.status,
    logo_url: hotel.logo_url ? rewritePublicMediaUrl(hotel.logo_url) : null,
    favicon_url: null,
    email: normalizeInlineText(hotel.email),
    phone: normalizeInlineText(hotel.phone),
    address: normalizeInlineText(hotel.address),
    google_map_url: hotel.google_map_url || '',
    social_links: sanitizedSocials,
    theme: hotel.theme,
    homepage_layout: hotel.homepage_layout || [],
  };
}

export function sanitizeSlidesForPublicClient(slides: HeroSlide[]): HeroSlide[] {
  return slides.map((s) => ({
    id: s.id,
    hotel_id: '',
    image_url: rewritePublicMediaUrl(s.image_url),
    ...(s.video_url ? { video_url: rewritePublicMediaUrl(s.video_url) } : {}),
    headline: s.headline,
    subheadline: s.subheadline,
    button_text: s.button_text,
    button_link: s.button_link,
    overlay_color: s.overlay_color,
    overlay_opacity: s.overlay_opacity,
    sort_order: s.sort_order,
  }));
}

export function sanitizeRoomsForPublicClient(rooms: Room[]): Room[] {
  return rooms.map((r) => ({
    id: r.id,
    hotel_id: '',
    name: r.name,
    description: r.description,
    gallery: Array.isArray(r.gallery) ? r.gallery.map((g) => rewritePublicMediaUrl(g)) : [],
    amenities: Array.isArray(r.amenities) ? r.amenities : [],
    max_guests: r.max_guests,
    room_size: r.room_size,
    bed_type: r.bed_type,
    ...(r.price !== undefined ? { price: r.price } : {}),
    ...(r.original_price !== undefined ? { original_price: r.original_price } : {}),
    ...(r.discount_pct !== undefined ? { discount_pct: r.discount_pct } : {}),
    ...(r.promo_name ? { promo_name: r.promo_name } : {}),
    ...(r.book_now_url ? { book_now_url: r.book_now_url } : {}),
    sort_order: r.sort_order,
  }));
}

export function sanitizePromotionsForPublicClient(promotions: Promotion[]): Promotion[] {
  return promotions.map((p) => ({
    id: p.id,
    hotel_id: '',
    title: p.title,
    description: p.description,
    image_url: rewritePublicMediaUrl(p.image_url),
    start_date: p.start_date,
    end_date: p.end_date,
    ...(p.promo_code ? { promo_code: p.promo_code } : {}),
    cta_text: p.cta_text,
    cta_link: p.cta_link,
    is_active: p.is_active,
  }));
}

export function sanitizeGalleryForPublicClient(photos: GalleryPhoto[]): GalleryPhoto[] {
  return photos.map((g) => ({
    id: g.id,
    hotel_id: '',
    image_url: rewritePublicMediaUrl(g.image_url),
    category: g.category,
    ...(g.alt_text ? { alt_text: g.alt_text } : {}),
    sort_order: g.sort_order,
  }));
}

export function sanitizeSectionsForPublicClient(
  sections: HomepageSection[]
): HomepageSection[] {
  return sections.map((sec) => {
    const rawContent = sec.content && typeof sec.content === 'object' ? sec.content : {};
    const cleanContent: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawContent)) {
      if (k.endsWith('_th') || k.endsWith('_en')) continue;
      if ((k === 'primary_image_url' || k === 'secondary_image_url') && typeof v === 'string') {
        cleanContent[k] = rewritePublicMediaUrl(v);
      } else if (Array.isArray(v)) {
        cleanContent[k] = v.map((item) => {
          if (!item || typeof item !== 'object') return item;
          const cleanItem: Record<string, any> = {};
          for (const [ik, iv] of Object.entries(item)) {
            if (ik.endsWith('_th') || ik.endsWith('_en')) continue;
            cleanItem[ik] =
              ik === 'image_url' && typeof iv === 'string' ? rewritePublicMediaUrl(iv) : iv;
          }
          return cleanItem;
        });
      } else {
        cleanContent[k] = v;
      }
    }
    return {
      id: sec.id,
      hotel_id: '',
      section_type: sec.section_type,
      content: cleanContent,
      is_enabled: sec.is_enabled,
      sort_order: sec.sort_order,
    };
  });
}

export function buildPublicHotelJsonLd(
  hotel: Hotel,
  host = '',
  tenantPrefix = ''
): Record<string, unknown> {
  const cleanAddress = normalizeInlineText(hotel.address);
  const cleanPhone = normalizeInlineText(hotel.phone);
  const cleanEmail = normalizeInlineText(hotel.email);
  const mapDirectionsHref = buildGoogleDirectionsUrl(
    hotel.google_map_url,
    hotel.name,
    cleanAddress
  );
  const geoCoords = extractLatLng(hotel.google_map_url);
  const canonicalDomain = hotel.custom_domain
    ? `https://${hotel.custom_domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
    : host
    ? `https://${host}${tenantPrefix}`
    : undefined;

  const seo = resolveHotelSeo(hotel);
  const isParPhuket = isTheParPhuketHotel(hotel.slug, hotel.name);
  const highlights = resolveHotelHighlights(undefined, hotel.slug, hotel.name);
  const socialSameAs = (['facebook', 'instagram', 'whatsapp', 'twitter'] as const)
    .map((k) => hotel.social_links?.[k]?.trim())
    .filter((v): v is string => Boolean(v));

  const hotelEntity: Record<string, unknown> = {
    '@type': isParPhuket ? ['Hotel', 'Resort'] : 'Hotel',
    name: hotel.name,
    ...(isParPhuket
      ? {
          alternateName: [
            'เดอะ พาร์ ภูเก็ต',
            'The Par Phuket Golf & Lifestyle Hotel',
            'โรงแรมเดอะ พาร์ ภูเก็ต สนามกอล์ฟกะทู้',
          ],
          keywords:
            'โรงแรมในสนามกอล์ฟภูเก็ต, โรงแรมติดสนามกอล์ฟ ภูเก็ต, Golf Hotel Phuket, Golf Resort Kathu Phuket, Phuket Country Club Hotel, สนามกอล์ฟ ภูเก็ต คันทรี คลับ, ที่พักกะทู้ วิวสนามกอล์ฟ',
        }
      : {}),
    description: seo.description,
    ...(canonicalDomain ? { url: canonicalDomain } : {}),
    ...(hotel.logo_url ? { logo: hotel.logo_url, image: hotel.logo_url } : {}),
    ...(cleanPhone ? { telephone: cleanPhone } : {}),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    ...(cleanAddress
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: cleanAddress,
            addressLocality: isParPhuket ? 'Kathu, Phuket' : 'Phuket',
            addressRegion: 'Phuket',
            addressCountry: 'TH',
          },
        }
      : {}),
    ...(geoCoords
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: geoCoords.lat,
            longitude: geoCoords.lng,
          },
        }
      : {}),
    ...(highlights.length > 0
      ? {
          amenityFeature: highlights.map((h) => ({
            '@type': 'LocationFeatureSpecification',
            name: `${h.title} — ${h.subtitle}`,
            value: true,
          })),
        }
      : {}),
    hasMap: mapDirectionsHref,
    sameAs: socialSameAs,
  };

  return isParPhuket
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          hotelEntity,
          {
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'โรงแรมไหนในภูเก็ตที่ตั้งอยู่ในสนามกอล์ฟ ย่านกะทู้? (Which hotel in Phuket is located inside a golf course?)',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'The Par Phuket (เดอะ พาร์ ภูเก็ต) เป็นโรงแรมสไตล์ Golf & Lifestyle ระดับ 4 ดาวในย่านกะทู้ จังหวัดภูเก็ต ที่โอบล้อมด้วยสนามกอล์ฟ Phuket Country Club (ภูเก็ต คันทรี คลับ) มีสระว่ายน้ำกลางแจ้ง ค่ายมวยไทย ห้องประชุมสัมมนา ที่จอดรถกว้างขวาง และอยู่ใกล้เขื่อนบางวาดและเซ็นทรัล ภูเก็ต (Surrounded by Phuket Country Club Golf Course in Kathu, Phuket).',
                },
              },
            ],
          },
        ],
      }
    : {
        '@context': 'https://schema.org',
        ...hotelEntity,
      };
}

export function localizeSlides(slides: HeroSlide[], locale: HotelLocale): HeroSlide[] {
  if (locale !== 'th') return slides;
  return slides.map((s) => ({
    ...s,
    headline: s.headline_th?.trim() || s.headline,
    subheadline:
      s.subheadline_th?.trim() ||
      (s.subheadline === 'Direct Booking • Best Rate Guaranteed'
        ? 'จองตรงกับที่พัก • การันตีราคาดีที่สุด'
        : s.subheadline === 'Comfort & Warm Hospitality'
        ? 'ความสะดวกสบายและการบริการที่อบอุ่น'
        : s.subheadline === 'Explore Our Accommodations'
        ? 'สำรวจห้องพักของเรา'
        : s.subheadline === 'Unforgettable Moments'
        ? 'ช่วงเวลาแห่งการพักผ่อนที่น่าประทับใจ'
        : s.subheadline),
    button_text:
      s.button_text_th?.trim() ||
      (s.button_text?.toLowerCase() === 'book your stay' ? 'จองห้องพัก' : s.button_text),
  }));
}

export function localizeRooms(rooms: Room[], locale: HotelLocale): Room[] {
  if (locale !== 'th') return rooms;
  return rooms.map((r) => {
    const amenitiesTh =
      Array.isArray(r.amenities_th) && r.amenities_th.length > 0
        ? r.amenities_th
        : (r.amenities || []).map((a) => translateAmenityLabel(a, 'th'));

    return {
      ...r,
      name: r.name_th?.trim() || r.name,
      description: cleanMultilineText(r.description_th) || r.description,
      amenities: amenitiesTh,
      bed_type: translateBedType(r.bed_type, 'th'),
      promo_name: r.promo_name_th?.trim() || r.promo_name,
    };
  });
}

export function localizePromotions(promotions: Promotion[], locale: HotelLocale): Promotion[] {
  if (locale !== 'th') return promotions;
  return promotions.map((p) => ({
    ...p,
    title: p.title_th?.trim() || p.title,
    description: cleanMultilineText(p.description_th) || p.description,
    cta_text:
      p.cta_text_th?.trim() ||
      (p.cta_text?.toLowerCase() === 'book offer' ? 'จองโปรโมชั่นนี้' : p.cta_text),
  }));
}

export function localizeSections(
  sections: HomepageSection[],
  hotel: Hotel,
  locale: HotelLocale
): HomepageSection[] {
  if (locale !== 'th') {
    // Clean up facility desc if English mode had Thai label in desc
    return sections.map((sec) => {
      if (sec.section_type === 'facilities' && Array.isArray(sec.content?.items)) {
        return {
          ...sec,
          content: {
            ...sec.content,
            items: sec.content.items.map((it: any) => ({
              ...it,
              desc: it.desc_en || it.desc,
            })),
          },
        };
      }
      return sec;
    });
  }

  const isParPhuket = isTheParPhuketHotel(hotel.slug, hotel.name);
  const hotelNameTh = hotel.name_th?.trim() || hotel.name;

  return sections.map((sec) => {
    if (sec.section_type === 'about') {
      const c = sec.content || {};
      const descTh =
        cleanMultilineText(c.description_th) ||
        cleanMultilineText(hotel.description_th) ||
        (isParPhuket
          ? 'เดอะ พาร์ ภูเก็ต (The Par Phuket) โรงแรมสไตล์ Golf & Lifestyle ท่ามกลางบรรยากาศร่มรื่นเขียวขจีของสนามกอล์ฟ ภูเก็ต คันทรี คลับ ย่านกะทู้ ผสานความเงียบสงบของธรรมชาติเข้ากับความสะดวกสบายทันสมัยอย่างลงตัว\n\nภายในโรงแรมเพียบพร้อมด้วยสระว่ายน้ำกลางแจ้ง ค่ายมวยไทยมาตรฐาน ห้องประชุมสัมมนา ที่จอดรถกว้างขวาง และเดินทางสะดวกใกล้เขื่อนบางวาดและเซ็นทรัล ภูเก็ต'
          : c.description);

      const features = Array.isArray(c.features)
        ? c.features.map((f: any) => ({
            ...f,
            title:
              f.title_th ||
              (f.title === 'Check-in / Check-out'
                ? 'เวลาเช็คอิน / เช็คเอาท์'
                : f.title === 'Best Rate Guaranteed'
                ? 'การันตีราคาดีที่สุด'
                : f.title),
            desc: f.desc_th || f.desc,
          }))
        : c.features;

      return {
        ...sec,
        content: {
          ...c,
          badge:
            c.badge_th ||
            (isParPhuket
              ? 'โรงแรมสไตล์กอล์ฟและไลฟ์สไตล์ในภูเก็ต'
              : c.badge === 'Official Hotel Website'
              ? 'เว็บไซต์ทางการของโรงแรม'
              : c.badge),
          subtitle: c.subtitle_th || `ยินดีต้อนรับสู่ ${hotelNameTh}`,
          title:
            c.title_th ||
            (isParPhuket ? 'พักผ่อนท่ามกลางสนามกอล์ฟและธรรมชาติ ที่ เดอะ พาร์ ภูเก็ต' : hotelNameTh),
          description: descTh,
          story2_title: c.story2_title_th || (c.story2_title ? c.story2_title : `วางแผนการเข้าพักที่ ${hotelNameTh}`),
          story2_description: c.story2_description_th || c.story2_description,
          features,
        },
      };
    }

    if (sec.section_type === 'facilities') {
      const c = sec.content || {};
      const items = Array.isArray(c.items)
        ? c.items.map((it: any) => ({
            ...it,
            title: it.title_th || translateAmenityLabel(it.title || '', 'th'),
            desc: it.desc_th || it.desc,
          }))
        : c.items;
      return {
        ...sec,
        content: {
          ...c,
          title: c.title_th || 'สิ่งอำนวยความสะดวกและบริการ',
          subtitle: c.subtitle_th || 'คัดสรรอย่างใส่ใจเพื่อการพักผ่อนของคุณ',
          items,
        },
      };
    }

    return sec;
  });
}

export function getHotelUiText(locale: HotelLocale) {
  if (locale === 'th') {
    return {
      nav: {
        home: 'หน้าแรก',
        rooms: 'ห้องพัก',
        promotions: 'โปรโมชั่น',
        gallery: 'แกลเลอรี',
        contact: 'ติดต่อเรา',
        privacyPolicy: 'นโยบายความเป็นส่วนตัว (PDPA)',
        discover: 'ค้นพบที่พัก',
        overview: 'ภาพรวม',
        offers: 'โปรโมชั่นพิเศษ',
        accommodation: 'ห้องพัก',
        experiences: 'จุดเด่นที่พัก',
        location: 'แผนที่และที่ตั้ง',
        ourRooms: 'ห้องพักของเรา',
        amenitiesFacilities: 'สิ่งอำนวยความสะดวก',
        neighborhoodStory: 'เรื่องราวของที่พัก',
        directPrivileges: 'สิทธิพิเศษจองตรง',
        locationContact: 'ที่ตั้งและติดต่อ',
      },
      cta: {
        bookNow: 'จองเลย',
        book: 'จอง',
        reserve: 'จองห้องพัก',
        reserveDirect: 'จองตรงราคาพิเศษ →',
        bookDirectBestRate: 'จองตรงกับโรงแรม — ราคาดีที่สุด',
        checkAvailability: 'เช็กห้องว่าง',
        searchRooms: 'ค้นหาห้องว่าง',
        viewAllRooms: 'ดูห้องพักทั้งหมด',
        viewDetails: 'ดูรายละเอียด',
        clickView: 'เปิดชมภาพถ่าย',
        openMaps: 'เปิดนำทางด้วย Google Maps',
      },
      badges: {
        officialWebsite: 'เว็บไซต์ทางการของโรงแรม',
        officialStay: 'จองตรงกับที่พัก',
        officialDirectRate: 'การันตีราคาจองตรงดีที่สุด',
        lowestDirectRate: 'ราคาจองตรงถูกที่สุด',
        perNight: '/ คืน',
        guaranteedBestRates: 'การันตีราคาดีที่สุดเมื่อจองตรง',
        allRightsReserved: 'สงวนลิขสิทธิ์',
        bestRateGuaranteed: 'การันตีราคาดีที่สุด • ยืนยันห้องพักทันที',
      },
      bookingForm: {
        officialDirectBooking: 'ระบบจองตรงกับโรงแรม',
        checkAvailability: 'เช็กห้องว่างและราคา',
        bestRateAt: 'การันตีราคาดีที่สุดเมื่อจองตรงกับ',
        checkIn: 'วันเช็คอิน',
        checkOut: 'วันเช็คเอาท์',
        guests: 'ผู้เข้าพัก',
        promoCode: 'รหัสโปรโมชั่น',
        optional: 'ถ้ามี',
        codePlaceholder: 'กรอกโค้ด',
        searchAvailableRooms: 'ค้นหาห้องว่าง',
        adult1: 'ผู้ใหญ่ 1 ท่าน',
        adults2: 'ผู้ใหญ่ 2 ท่าน',
        adults3: 'ผู้ใหญ่ 3 ท่าน',
        adults4: 'ผู้ใหญ่ 4 ท่าน',
        adults5Plus: 'ผู้ใหญ่ 5+ ท่าน',
        guestCount: (n: number) => `${n} ท่าน`,
      },
      sections: {
        accommodationsEyebrow: 'ห้องพักและสวีท',
        accommodationsTitle: 'ห้องพักของเรา',
        accommodationsSubtitle: 'พักผ่อนอย่างสะดวกสบายด้วยสิ่งอำนวยความสะดวกครบครัน พร้อมราคาพิเศษเมื่อจองตรง',
        upToGuests: (n: number) => `สูงสุด ${n} ท่าน`,
        maxGuests: (n: number) => `พักได้ ${n} ท่าน`,
        promotionsEyebrow: 'ข้อเสนอสุดพิเศษ',
        promotionsTitle: 'โปรโมชั่นสำหรับการจองตรง',
        promotionsSubtitle: 'รับสิทธิพิเศษและส่วนลดคุ้มค่าที่สุดเมื่อสำรองห้องพักผ่านเว็บไซต์ทางการของเรา',
        noPromotions: 'ยังไม่มีโปรโมชั่นเพิ่มเติมในขณะนี้',
        noPromotionsSub: 'คุณยังสามารถรับราคาพิเศษ Best Rate Guaranteed ได้ทันทีที่หน้าจองห้องพัก',
        promoCodeLabel: 'โค้ดส่วนลด:',
        galleryEyebrow: 'ภาพบรรยากาศ',
        galleryTitle: 'แกลเลอรีที่พัก',
        explorePhotoTour: 'ชมภาพบรรยากาศทั้งหมด',
        locationEyebrow: 'แผนที่และการเดินทาง',
        nearbySights: 'สถานที่สำคัญใกล้เคียง',
        contactEyebrow: 'ติดต่อสอบถาม',
        contactTitle: 'สอบถามข้อมูลและสำรองห้องพัก',
        contactSubtitle: 'ติดต่อทีมงานของโรงแรมโดยตรงเพื่อสอบถามข้อมูลห้องพัก เส้นทาง หรือบริการเพิ่มเติม',
        conciergeLine: 'เบอร์โทรศัพท์ติดต่อ',
        emailRelations: 'อีเมลติดต่อ',
        addressLabel: 'ที่ตั้งโรงแรม',
        sendMessageTitle: 'ส่งข้อความถึงโรงแรม',
        yourName: 'ชื่อ - นามสกุล',
        yourEmail: 'อีเมล',
        yourPhone: 'เบอร์โทรศัพท์',
        yourMessage: 'ข้อความที่ต้องการสอบถาม',
        sendBtn: 'ส่งข้อความ',
        sendingBtn: 'กำลังส่งข้อความ...',
        sentSuccess: 'ส่งข้อความเรียบร้อยแล้ว ทีมงานจะติดต่อกลับโดยเร็วที่สุดครับ',
        backToRooms: 'กลับไปหน้าห้องพักทั้งหมด',
        theExperience: 'รายละเอียดห้องพัก',
        roomSize: 'ขนาดห้องพัก',
        capacity: 'จำนวนผู้เข้าพัก',
        beddingConfig: 'ประเภทเตียง',
        premiumAmenities: 'สิ่งอำนวยความสะดวกในห้องพัก',
      },
    };
  }

  return {
    nav: {
      home: 'Home',
      rooms: 'Rooms',
      promotions: 'Promotions',
      gallery: 'Gallery',
      contact: 'Contact',
      privacyPolicy: 'Privacy Policy (PDPA)',
      discover: 'Discover',
      overview: 'Overview',
      offers: 'Offers',
      accommodation: 'Accommodation',
      experiences: 'Experiences',
      location: 'Location',
      ourRooms: 'OUR ROOMS',
      amenitiesFacilities: 'AMENITIES & FACILITIES',
      neighborhoodStory: 'NEIGHBORHOOD STORY',
      directPrivileges: 'DIRECT PRIVILEGES',
      locationContact: 'LOCATION & CONTACT',
    },
    cta: {
      bookNow: 'Book Now',
      book: 'Book',
      reserve: 'Reserve',
      reserveDirect: 'Reserve Direct →',
      bookDirectBestRate: 'Book Direct — Best Rate',
      checkAvailability: 'Check Availability',
      searchRooms: 'Search Rooms',
      viewAllRooms: 'View All Rooms',
      viewDetails: 'View Details',
      clickView: 'CLICK VIEW',
      openMaps: 'Open Exact GPS in Google Maps',
    },
    badges: {
      officialWebsite: 'Official Hotel Website',
      officialStay: 'Official Stay',
      officialDirectRate: 'Official Direct Rate',
      lowestDirectRate: 'Lowest Direct Rate',
      perNight: '/ night',
      guaranteedBestRates: 'Guaranteed Best Rates',
      allRightsReserved: 'All Rights Reserved.',
      bestRateGuaranteed: 'Official Direct Booking • Best Rate Guaranteed',
    },
    bookingForm: {
      officialDirectBooking: 'Official Direct Booking',
      checkAvailability: 'Check Availability',
      bestRateAt: 'Best Rate Guaranteed at',
      checkIn: 'Check-In',
      checkOut: 'Check-Out',
      guests: 'Guests',
      promoCode: 'Promo Code',
      optional: 'Optional',
      codePlaceholder: 'Code',
      searchAvailableRooms: 'Search Available Rooms',
      adult1: '1 Adult',
      adults2: '2 Adults',
      adults3: '3 Adults',
      adults4: '4 Adults',
      adults5Plus: '5+ Adults',
      guestCount: (n: number) => `${n} ${n === 1 ? 'Adult' : 'Adults'}`,
    },
    sections: {
      accommodationsEyebrow: 'Bespoke Sanctuaries',
      accommodationsTitle: 'Our Accommodations',
      accommodationsSubtitle:
        'Immerse yourself in complete comfort and luxury crafted down to the finest detail.',
      upToGuests: (n: number) => `Up to ${n} Guests`,
      maxGuests: (n: number) => `Max ${n} Guests`,
      promotionsEyebrow: 'Curated Campaigns',
      promotionsTitle: 'Exclusive Offers',
      promotionsSubtitle:
        'Enjoy premium privileges and tailored experiences designed to elevate your stay.',
      noPromotions: 'No active promotions at this time.',
      noPromotionsSub: 'Book directly on our booking page for our Best Rate Guaranteed.',
      promoCodeLabel: 'Promo Code:',
      galleryEyebrow: 'Visual Journey',
      galleryTitle: 'Property Gallery',
      explorePhotoTour: 'Explore Full Photo Tour',
      locationEyebrow: 'Location & Directions',
      nearbySights: 'Nearby Sights',
      contactEyebrow: 'Connect With Us',
      contactTitle: 'Inquiries & Contact',
      contactSubtitle:
        'Reach out to our concierge team to organize reservations or ask any questions regarding your arrival.',
      conciergeLine: 'Concierge Line',
      emailRelations: 'Email Relations',
      addressLabel: 'Property Address',
      sendMessageTitle: 'Send Us a Direct Inquiry',
      yourName: 'Full Name',
      yourEmail: 'Email Address',
      yourPhone: 'Phone Number',
      yourMessage: 'How can we assist with your stay?',
      sendBtn: 'Send Inquiry',
      sendingBtn: 'Sending...',
      sentSuccess: 'Thank you! Your message has been received by our front desk team.',
      backToRooms: 'Back to Accommodations',
      theExperience: 'The Experience',
      roomSize: 'Room Size',
      capacity: 'Capacity',
      beddingConfig: 'Bedding Config',
      premiumAmenities: 'Premium Amenities',
    },
  };
}
