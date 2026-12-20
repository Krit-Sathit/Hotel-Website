import fs from 'fs';
import path from 'path';
import { unstable_cache } from 'next/cache';
import {
  isSupabaseConfigured,
  deterministicEntityUuid,
  resolveSupabaseHotelUuid,
  getSupabaseHotelBySlug,
  getSupabaseHotelByDomain,
  getSupabaseAllHotels,
  getSupabaseHeroSlides,
  getSupabaseHomepageSections,
  saveSupabaseHomepageSection,
  getSupabaseRooms,
  getSupabaseRoomById,
  getSupabasePromotions,
  getSupabaseGalleryPhotos,
  getSupabaseBlogPosts,
  getSupabaseBlogPostBySlug,
  getSupabaseContactMessages,
  saveSupabaseContactMessage,
  updateSupabaseHotelGeneralSettings,
  updateSupabaseHotelTheme,
  updateSupabaseHomepageLayout,
  trackSupabaseAnalyticsEvent,
  getSupabaseAnalyticsOverview,
  registerSupabaseNewHotel,
  getSupabaseAllPromotions,
  saveSupabaseHeroSlides,
  saveSupabaseRoom,
  deleteSupabaseRoom,
  saveSupabasePromotion,
  deleteSupabasePromotion,
  deleteSupabaseHotel,
  getSupabaseMediaItems,
  saveSupabaseMediaOrder,
  saveSupabaseMediaItem,
  updateSupabaseMediaItemCategory,
  deleteSupabaseMediaItem
} from './supabase-client';
import { extractLatLng, normalizeMapEmbedUrl } from '@/lib/map-utils';

// Define TS Interfaces for our database schema
export interface HotelTheme {
  template_id?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  button_style: 'square' | 'rounded' | 'pill';
  border_radius: string;
  font_family: string;
  dark_mode: boolean;
  header_layout: 'centered' | 'minimal' | 'luxury';
  footer_layout: 'simple' | 'luxury' | 'columns';
  animation_style:
    | 'fade'
    | 'slide'
    | 'none'
    | 'ken-burns'
    | 'crossfade'
    | 'parallax-curtain'
    | 'zoom-out-fade'
    | 'blur-dissolve'
    | 'split-curtain'
    | 'iris-reveal'
    | 'cube-3d'
    | 'vertical-glide';
}

export interface Hotel {
  id: string;
  flowstay_id?: number;
  line_id?: string;
  name: string;
  name_th?: string;
  slug: string;
  custom_domain: string | null;
  status: 'active' | 'suspended' | 'draft';
  logo_url: string | null;
  favicon_url: string | null;
  email: string;
  phone: string;
  address: string;
  address_th?: string;
  description?: string;
  description_th?: string;
  google_map_url: string;
  social_links: {
    facebook: string;
    instagram: string;
    whatsapp: string;
    line?: string;
    twitter: string;
    seo_title?: string;
    seo_description?: string;
  };
  theme: HotelTheme;
  homepage_layout: string[];
}

export interface HeroSlide {
  id: string;
  hotel_id: string;
  image_url: string;
  video_url?: string;
  headline: string;
  headline_th?: string;
  subheadline: string;
  subheadline_th?: string;
  button_text: string;
  button_text_th?: string;
  button_link: string;
  overlay_color: string;
  overlay_opacity: number;
  sort_order: number;
}

export interface HomepageSection {
  id: string;
  hotel_id: string;
  section_type: string;
  content: any;
  is_enabled: boolean;
  sort_order: number;
}

export interface Room {
  id: string;
  hotel_id: string;
  name: string;
  name_th?: string;
  description: string;
  description_th?: string;
  gallery: string[];
  amenities: string[];
  amenities_th?: string[];
  max_guests: number;
  room_size: number;
  bed_type: string;
  price?: number;
  original_price?: number;
  discount_pct?: number;
  promo_name?: string;
  promo_name_th?: string;
  book_now_url?: string;
  sort_order: number;
}

export interface Promotion {
  id: string;
  hotel_id: string;
  title: string;
  title_th?: string;
  description: string;
  description_th?: string;
  image_url: string;
  start_date: string;
  end_date: string;
  promo_code?: string;
  cta_text: string;
  cta_text_th?: string;
  cta_link: string;
  is_active: boolean;
}

export interface GalleryPhoto {
  id: string;
  hotel_id: string;
  image_url: string;
  category: string;
  alt_text?: string;
  sort_order: number;
}

export interface BlogPost {
  id: string;
  hotel_id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featured_image: string;
  category: string;
  meta_title?: string;
  meta_description?: string;
  is_published: boolean;
  published_at?: string;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  hotel_id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  created_at: string;
}

export interface MediaItem {
  id: string;
  hotel_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  alt_text?: string;
  folder: string;
  sort_order?: number;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  hotel_id: string;
  event_type: 'page_view' | 'booking_click' | 'widget_use';
  page_path: string;
  room_id?: string;
  referrer?: string;
  created_at: string;
}

export interface UserAccount {
  id: string;
  email: string;
  password: string;
  name: string;
  role: 'super_admin' | 'hotel_admin';
  hotel_id: string | null;
  created_at: string;
}

export interface DatabaseState {
  hotels: Hotel[];
  hero_slides: HeroSlide[];
  homepage_sections: HomepageSection[];
  rooms: Room[];
  promotions: Promotion[];
  gallery_photos: GalleryPhoto[];
  blog_posts: BlogPost[];
  contact_messages: ContactMessage[];
  media_library: MediaItem[];
  analytics_events: AnalyticsEvent[];
  users?: UserAccount[];
}

// Default luxury data for Hotel A
const defaultHotelA: Hotel = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'The Grand Horizon Resort & Spa',
  slug: 'hotel-a',
  custom_domain: 'grandhorizon.com',
  status: 'active',
  logo_url: null,
  favicon_url: null,
  email: 'stay@grandhorizon.com',
  phone: '+1 (555) 123-4567',
  address: '100 Ocean Vista Drive, Malibu, California',
  google_map_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d105757.26629215006!2d-118.84711675820312!3d34.00768999999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x80c2a4c803d3f947%3A0xd6099df3d2e26b1!2sMalibu%2C%20CA!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus',
  social_links: {
    facebook: 'https://facebook.com/grandhorizon',
    instagram: 'https://instagram.com/grandhorizon',
    whatsapp: 'https://wa.me/15551234567',
    twitter: 'https://twitter.com/grandhorizon'
  },
  theme: {
    primary_color: '#1a1105', // Muted dark luxury brown
    secondary_color: '#433020',
    accent_color: '#c5a880', // Premium Champagne Gold
    background_color: '#fcfaf6', // Creamy luxury white
    text_color: '#2a1f15',
    button_style: 'square',
    border_radius: '0px',
    font_family: 'Cormorant Garamond',
    dark_mode: false,
    header_layout: 'luxury',
    footer_layout: 'luxury',
    animation_style: 'fade'
  },
  homepage_layout: ['hero', 'about', 'rooms', 'facilities', 'promotions', 'gallery', 'testimonials', 'contact']
};

// Default boutique/modern data for Hotel B
const defaultHotelB: Hotel = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Urban Nest Hotel',
  slug: 'hotel-b',
  custom_domain: 'urbannest.com',
  status: 'active',
  logo_url: null,
  favicon_url: null,
  email: 'stay@urbannest.com',
  phone: '+1 (555) 987-6543',
  address: '456 Broadway, Soho, New York City',
  google_map_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3023.2798606411516!2d-74.00194882343468!3d40.72396347139157!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c2598a58a69d67%3A0x6d5e1654ff456dc6!2sSoHo%2C%20New%20York%2C%20NY!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus',
  social_links: {
    facebook: 'https://facebook.com/urbannest',
    instagram: 'https://instagram.com/urbannest',
    whatsapp: 'https://wa.me/15559876543',
    twitter: 'https://twitter.com/urbannest'
  },
  theme: {
    primary_color: '#0f172a', // Charcoal slate
    secondary_color: '#334155',
    accent_color: '#0f766e', // Urban Teal
    background_color: '#f8fafc', // Modern cold white
    text_color: '#0f172a',
    button_style: 'pill',
    border_radius: '9999px',
    font_family: 'Outfit',
    dark_mode: false,
    header_layout: 'minimal',
    footer_layout: 'simple',
    animation_style: 'slide'
  },
  homepage_layout: ['hero', 'about', 'rooms', 'promotions', 'facilities', 'gallery', 'contact']
};

const defaultHotelTheParPhuket: Hotel = {
  id: 'hotel-1784206393534',
  name: 'The Par Phuket',
  slug: 'the-par-phuket',
  custom_domain: 'theparphuket.com',
  status: 'active',
  logo_url: null,
  favicon_url: null,
  email: 'theparpremium@gmail.com',
  phone: '076 510 960',
  address: '91/155 Moo 7 Kathu Phuket 83120',
  google_map_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d100000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTPCsDAwJzAwLjAiTiAwwrAwMCcwMC4wIkU!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus',
  social_links: {
    facebook: '',
    instagram: '',
    whatsapp: '',
    twitter: ''
  },
  theme: {
    primary_color: '#0f172a',
    secondary_color: '#475569',
    accent_color: '#c5a880',
    background_color: '#ffffff',
    text_color: '#0f172a',
    button_style: 'rounded',
    border_radius: 'md',
    font_family: 'Inter',
    dark_mode: false,
    header_layout: 'minimal',
    footer_layout: 'simple',
    animation_style: 'fade'
  },
  homepage_layout: ['hero', 'about', 'rooms', 'promotions', 'facilities', 'gallery', 'contact']
};

const defaultHotelPhuketAirportVilla: Hotel = {
  id: 'hotel-phuket-airport-villa',
  name: 'Phuket Airport Villa',
  slug: 'phuket-airport-villa',
  custom_domain: 'phuketairportvilla.com',
  status: 'active',
  logo_url: null,
  favicon_url: null,
  email: 'info@phuketairportvilla.com',
  phone: '082 444 8966',
  address: '96/67 Moo 1 Sakhu, Thalang District, 83110 Phuket, Thailand',
  address_th: '96/67 หมู่ 1 ตำบลสาคู อำเภอถลาง จ.ภูเก็ต 83110',
  google_map_url: 'https://maps.google.com/maps?q=8.09503,98.31231&z=17&output=embed',
  social_links: {
    facebook: 'https://facebook.com/phuketairportvilla',
    instagram: 'https://instagram.com/phuketairportvilla',
    whatsapp: '',
    twitter: ''
  },
  theme: {
    primary_color: '#0f172a',
    secondary_color: '#334155',
    accent_color: '#0d9488',
    background_color: '#ffffff',
    text_color: '#0f172a',
    button_style: 'rounded',
    border_radius: '8px',
    font_family: 'Inter',
    dark_mode: false,
    header_layout: 'minimal',
    footer_layout: 'simple',
    animation_style: 'fade'
  },
  homepage_layout: ['hero', 'about', 'rooms', 'promotions', 'facilities', 'gallery', 'contact']
};

const getInitialSlides = (): HeroSlide[] => [
  {
    id: 's1',
    hotel_id: defaultHotelA.id,
    image_url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=80',
    headline: 'Experience Coastal Luxury',
    subheadline: 'An oasis of serenity overlooking the Malibu coastline.',
    button_text: 'Discover Suites',
    button_link: '#rooms',
    overlay_color: '#000000',
    overlay_opacity: 0.35,
    sort_order: 0
  },
  {
    id: 's2',
    hotel_id: defaultHotelA.id,
    image_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80',
    headline: 'Indulge in Ultimate Relaxation',
    subheadline: 'Award-winning spa therapies tailored to your wellness journey.',
    button_text: 'Explore Spa',
    button_link: '#spa',
    overlay_color: '#000000',
    overlay_opacity: 0.4,
    sort_order: 1
  },
  {
    id: 's3',
    hotel_id: defaultHotelB.id,
    image_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1600&q=80',
    headline: 'Sleek. Modern. Soho.',
    subheadline: 'Your perfect design sanctuary in the heart of New York City.',
    button_text: 'View Rooms',
    button_link: '#rooms',
    overlay_color: '#000000',
    overlay_opacity: 0.4,
    sort_order: 0
  }
];

const getInitialRooms = (): Room[] => [
  {
    id: 'r1',
    hotel_id: defaultHotelA.id,
    name: 'Oceanfront King Suite',
    description: 'Breathe in the fresh Pacific breeze from your private terrace. This expansive suite features a plush king bed, deep soaking tub, and custom hardwood finishings.',
    gallery: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
    ],
    amenities: ['Ocean View', 'Private Terrace', 'Soaking Tub', 'Complimentary Wi-Fi', 'Nespresso Machine', '24h Room Service'],
    max_guests: 2,
    room_size: 55,
    bed_type: 'King Bed',
    price: 650,
    sort_order: 0
  },
  {
    id: 'r2',
    hotel_id: defaultHotelA.id,
    name: 'Horizon Two-Bedroom Villa',
    description: 'The pinnacle of Malibu luxury. A standalone sanctuary offering panoramic ocean views, a private heated plunge pool, a gourmet kitchen, and dedicated butler service.',
    gallery: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=800&q=80'
    ],
    amenities: ['Private Plunge Pool', 'Butler Service', 'Ocean View', 'Kitchenette', 'Wellness Bar', 'VIP Airport Transfer'],
    max_guests: 4,
    room_size: 120,
    bed_type: '2 King Beds',
    price: 1500,
    sort_order: 1
  },
  {
    id: 'r3',
    hotel_id: defaultHotelB.id,
    name: 'Soho Loft Studio',
    description: 'Featuring industrial-chic exposed brick walls, 12-foot ceilings, and massive factory-style windows. Includes high-performance workstation and designer furniture.',
    gallery: [
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80'
    ],
    amenities: ['City View', 'High-Speed Wi-Fi', 'Smart TV', 'Exposed Brick', 'Marshall Speaker', 'Premium Workspace'],
    max_guests: 2,
    room_size: 38,
    bed_type: 'Queen Bed',
    price: 299,
    sort_order: 0
  }
];

const getInitialPromotions = (): Promotion[] => [
  {
    id: 'p1',
    hotel_id: defaultHotelA.id,
    title: 'Summer Coast Sanctuary',
    description: 'Escape to Malibu this summer. Enjoy 20% off all suites when you book 3 nights or more, plus a complimentary $100 spa credit and daily oceanfront breakfast.',
    image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    start_date: '2026-06-01',
    end_date: '2026-08-31',
    promo_code: 'SUMMER26',
    cta_text: 'Claim Offer',
    cta_link: '#booking',
    is_active: true
  },
  {
    id: 'p2',
    hotel_id: defaultHotelB.id,
    title: 'Soho Midweek Escape',
    description: 'Ditch the routine. Book a midweek stay (Monday - Thursday) and receive 15% off, early check-in, late check-out, and two signature cocktails at our rooftop lounge.',
    image_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    start_date: '2026-05-01',
    end_date: '2026-12-31',
    promo_code: 'MIDWEEK',
    cta_text: 'Book Escape',
    cta_link: '#booking',
    is_active: true
  }
];

const getInitialHomepageSections = (): HomepageSection[] => [
  {
    id: 'hs1',
    hotel_id: defaultHotelA.id,
    section_type: 'about',
    content: {
      title: 'A Legacy of Coastal Elegance',
      subtitle: 'Malibu’s Premier Luxury Retreat',
      description: 'Poised majestically on the cliffs of Malibu, The Grand Horizon Resort & Spa blends timeless sophistication with the raw beauty of the Pacific. For over three decades, we have provided an ultra-exclusive haven for discerning travelers seeking complete restoration. Here, days are measured by the tides, and every detail is curated to deliver an unparalleled luxury experience.',
      badge: 'Welcome to Paradise',
      features: [
        { title: 'Oceanfront Dining', desc: 'Savor Michelin-starred coastal cuisine curated by renowned chefs.' },
        { title: 'Therapeutic Spa', desc: 'Holistic wellness therapies using organic, marine-infused minerals.' },
        { title: 'Private Beach', desc: 'Direct, secluded access to Malibu’s most pristine white-sand shoreline.' }
      ]
    },
    is_enabled: true,
    sort_order: 1
  },
  {
    id: 'hs2',
    hotel_id: defaultHotelB.id,
    section_type: 'about',
    content: {
      title: 'Designed for the Urban Explorer',
      subtitle: 'Where Soho Soul Meets Modern Comfort',
      description: 'Tucked away in the iconic fashion capital of Soho, Urban Nest Hotel is a masterpiece of industrial aesthetics and high-end minimalism. We cater to creative minds, digital nomads, and global seekers who crave connection, design excellence, and instant access to Manhattan’s beating heart. Step outside into cobblestone streets; step inside into absolute tranquility.',
      badge: 'Artisanal Urban Living',
      features: [
        { title: 'Rooftop Lounge', desc: 'Craft mixology overlooking the Manhattan skyline.' },
        { title: 'Coworking Hub', desc: 'Ultra-fast fiber network, ergonomic spaces, and artisan coffee.' },
        { title: 'Local Curation', desc: 'In-room gallery walls featuring rotating works from Soho artists.' }
      ]
    },
    is_enabled: true,
    sort_order: 1
  }
];

const getInitialGallery = (): GalleryPhoto[] => [];

const getInitialBlog = (): BlogPost[] => [
  {
    id: 'b1',
    hotel_id: defaultHotelA.id,
    title: 'The Art of Mindful Travel: Oceanfront Wellness',
    slug: 'art-of-mindful-travel',
    content: '<p>In today’s hyper-connected world, travel has shifted from a mere escape to an essential avenue for restoring mental and physical health. The sounds of breaking waves do more than provide a peaceful background—scientific research proves that "blue spaces" like coastlines trigger immediate, therapeutic shifts in brain chemistry. Here at The Grand Horizon, we have structured our guest experience around ocean-centric mindfulness...</p>',
    excerpt: 'Discover how the soothing power of coastal blue spaces rewires our neurochemistry, reduces cortisol, and brings absolute clarity.',
    featured_image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
    category: 'Wellness',
    is_published: true,
    published_at: '2026-06-15T12:00:00Z',
    created_at: '2026-06-15T12:00:00Z'
  },
  {
    id: 'b2',
    hotel_id: defaultHotelB.id,
    title: 'A Local Guide to Soho’s Secret Galleries',
    slug: 'sohos-secret-galleries',
    content: '<p>While the broader NYC art scene often gravitates towards major institutional museums, Soho remains the true historical heartbeat of avant-garde American art. Behind unlabelled cast-iron doors and up creaky freight elevators lie some of the world’s most influential, privately-owned gallery spaces. As a guest of Urban Nest, you are steps away from these secret collections. Let’s dive into four hidden art spaces you won’t find in mainstream tour guides...</p>',
    excerpt: 'Step off the beaten path. Our curated guide reveals Soho’s most exclusive, hidden art collections tucked behind cast-iron facades.',
    featured_image: 'https://images.unsplash.com/photo-1499781350541-7783f6c6a0c8?auto=format&fit=crop&w=800&q=80',
    category: 'Local Guide',
    is_published: true,
    published_at: '2026-06-20T10:00:00Z',
    created_at: '2026-06-20T10:00:00Z'
  }
];

const getInitialAnalytics = (): AnalyticsEvent[] => {
  const events: AnalyticsEvent[] = [];
  const hotelIds = [defaultHotelA.id, defaultHotelB.id];
  
  // Seed some realistic analytics events for the past 7 days
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(now.getDate() - i);
    const dateString = date.toISOString();
    
    hotelIds.forEach(hotelId => {
      const multiplier = hotelId === defaultHotelA.id ? 1.5 : 1.0;
      // Add page views
      const viewsCount = Math.floor((40 + Math.random() * 50) * multiplier);
      for (let j = 0; j < viewsCount; j++) {
        events.push({
          id: `view-${i}-${j}-${hotelId}`,
          hotel_id: hotelId,
          event_type: 'page_view',
          page_path: Math.random() > 0.6 ? '/rooms' : '/',
          created_at: dateString
        });
      }
      
      // Add widget usage
      const widgetCount = Math.floor((10 + Math.random() * 15) * multiplier);
      for (let j = 0; j < widgetCount; j++) {
        events.push({
          id: `widget-${i}-${j}-${hotelId}`,
          hotel_id: hotelId,
          event_type: 'widget_use',
          page_path: '/',
          created_at: dateString
        });
      }
      
      // Add booking clicks
      const bookingCount = Math.floor((3 + Math.random() * 8) * multiplier);
      for (let j = 0; j < bookingCount; j++) {
        events.push({
          id: `booking-${i}-${j}-${hotelId}`,
          hotel_id: hotelId,
          event_type: 'booking_click',
          page_path: '/rooms',
          room_id: hotelId === defaultHotelA.id ? 'r1' : 'r3',
          created_at: dateString
        });
      }
    });
  }
  return events;
};

const getInitialUsers = (): UserAccount[] => [
  {
    id: 'user-super-admin',
    email: 'sathit2527@gmail.com',
    password: 'Krit075388271',
    name: 'Sathit (Platform Owner)',
    role: 'super_admin',
    hotel_id: null,
    created_at: new Date().toISOString()
  },
  {
    id: 'user-the-par-phuket',
    email: 'theparpremium@gmail.com',
    password: 'Krit075388271',
    name: 'The Par Phuket Admin',
    role: 'hotel_admin',
    hotel_id: 'theparphuket',
    created_at: new Date().toISOString()
  },
  {
    id: 'user-grand-horizon',
    email: 'stay@grandhorizon.com',
    password: 'password123',
    name: 'Grand Horizon Admin',
    role: 'hotel_admin',
    hotel_id: '11111111-1111-1111-1111-111111111111',
    created_at: new Date().toISOString()
  },
  {
    id: 'user-urban-nest',
    email: 'stay@urbannest.com',
    password: 'password123',
    name: 'Urban Nest Admin',
    role: 'hotel_admin',
    hotel_id: '22222222-2222-2222-2222-222222222222',
    created_at: new Date().toISOString()
  }
];

// Complete Default State (The Par Phuket is provisioned live from FlowStay)
const defaultState: DatabaseState = {
  hotels: [defaultHotelA, defaultHotelB, defaultHotelPhuketAirportVilla],
  hero_slides: getInitialSlides(),
  homepage_sections: getInitialHomepageSections(),
  rooms: getInitialRooms(),
  promotions: getInitialPromotions(),
  gallery_photos: getInitialGallery(),
  blog_posts: getInitialBlog(),
  contact_messages: [],
  media_library: [],
  analytics_events: getInitialAnalytics(),
  users: getInitialUsers()
};

// File-based & In-memory DB helper
const DB_FILE_PATH = path.join(process.cwd(), 'database.json');
let memoryDb: DatabaseState | null = (globalThis as any).__GLOBAL_DB_STATE__ || null;
const isVercelDeployment = process.env.VERCEL === '1';
let pendingSaveTimeout: ReturnType<typeof setTimeout> | null = null;

function requirePersistentMediaStorage(): void {
  if (isVercelDeployment && !isSupabaseConfigured) {
    throw new Error('Persistent media storage is not configured. Connect Supabase before uploading images.');
  }
}

export function getDb(): DatabaseState {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(fileContent);
      if (parsed && parsed.hotels && parsed.hotels.length > 0) {
        if (!Array.isArray(parsed.analytics_events) || parsed.analytics_events.length === 0) {
          parsed.analytics_events = getInitialAnalytics();
        }
        memoryDb = parsed;
        (globalThis as any).__GLOBAL_DB_STATE__ = memoryDb;
        return memoryDb!;
      }
    }
  } catch (error) {
    console.warn('Error reading filesystem DB, falling back to defaultState');
  }
  memoryDb = defaultState;
  (globalThis as any).__GLOBAL_DB_STATE__ = memoryDb;
  return memoryDb!;
}

export function saveDb(state: DatabaseState): void {
  // Keep analytics_events bounded in memory/file to prevent multi-MB bloat
  if (state.analytics_events && state.analytics_events.length > 500) {
    state.analytics_events = state.analytics_events.slice(-500);
  }
  memoryDb = state;
  (globalThis as any).__GLOBAL_DB_STATE__ = state;
  if (isVercelDeployment) return;

  if (pendingSaveTimeout) {
    clearTimeout(pendingSaveTimeout);
  }
  pendingSaveTimeout = setTimeout(() => {
    pendingSaveTimeout = null;
    fs.promises
      .writeFile(DB_FILE_PATH, JSON.stringify(state, null, 2), 'utf-8')
      .catch(() => {
        // Ignore read-only filesystem errors
      });
  }, 300);
}

// -----------------------------------------------------------------------------
// FLOWSTAY LIVE AUTO-PROVISIONING & SYNC CLIENT
// -----------------------------------------------------------------------------

const FLOWSTAY_API_BASE = (
  process.env.FLOWSTAY_API_URL ||
  process.env.NEXT_PUBLIC_FLOWSTAY_URL ||
  'https://flowstay.live'
).replace(/\/+$/, '');

interface FlowStayWebsiteBundle {
  hotel: Hotel & {
    flowstay_hotel_id?: number;
    hero_image_url?: string | null;
    description?: string;
    star_rating?: number;
    check_in_time?: string;
    check_out_time?: string;
    currency?: string;
    amenities?: string[];
    latitude?: string | null;
    longitude?: string | null;
    website_url?: string;
    booking_url?: string;
  };
  slides: HeroSlide[];
  sections: HomepageSection[];
  rooms: Room[];
  promotions: Promotion[];
  gallery: GalleryPhoto[];
  media: any[];
}

const FLOWSTAY_CACHE_TTL_MS = 180_000;
const FLOWSTAY_NEGATIVE_CACHE_TTL_MS = 180_000;
const FLOWSTAY_FETCH_TIMEOUT_MS = 2500;
const flowStayBundleCache = new Map<string, { expiresAt: number; data: FlowStayWebsiteBundle | null }>();
const flowStayInFlight = new Map<string, Promise<FlowStayWebsiteBundle | null>>();
let flowStayAllHotelsCache: { expiresAt: number; data: Hotel[] } | null = null;
let flowStayAllHotelsInFlight: Promise<Hotel[]> | null = null;

const FLOWSTAY_LEGACY_ALIASES: Record<string, string> = {
  'hotel-1784206393534': 'theparphuket',
  'the-par-phuket': 'theparphuket',
  'theparphuket.com': 'theparphuket',
  'www.theparphuket.com': 'theparphuket',
  'annpatong.com': 'a-n-residence-patong',
  'www.annpatong.com': 'a-n-residence-patong',
  'cozydmk.com': 'cozy-donmueang-hotel',
  'www.cozydmk.com': 'cozy-donmueang-hotel',
  'rawandahotel.com': 'rawanda-resort',
  'www.rawandahotel.com': 'rawanda-resort',
  'whitecurvevilla.com': 'white-curve-villa',
  'www.whitecurvevilla.com': 'white-curve-villa',
};

const NON_FLOWSTAY_KEYS = new Set([
  'hotel-a',
  'hotel-b',
  'grandhorizon.com',
  'urbannest.com',
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
]);

function isLocalOrSupabaseOnlyKey(key: string): boolean {
  if (!key) return true;
  if (NON_FLOWSTAY_KEYS.has(key)) return true;
  // Supabase UUIDs are never FlowStay numeric IDs or slugs
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key);
}

function normalizeHttpsUrl(url: string | null | undefined): string {
  if (!url) return '';
  return url.replace(/^http:\/\/(www\.)?flowstay\.live\//i, 'https://flowstay.live/');
}

function normalizeFlowStayBundleUrls(bundle: FlowStayWebsiteBundle): FlowStayWebsiteBundle {
  if (bundle.hotel) {
    if (bundle.hotel.logo_url) bundle.hotel.logo_url = normalizeHttpsUrl(bundle.hotel.logo_url);
    if (bundle.hotel.favicon_url) bundle.hotel.favicon_url = normalizeHttpsUrl(bundle.hotel.favicon_url);
    if (bundle.hotel.hero_image_url) bundle.hotel.hero_image_url = normalizeHttpsUrl(bundle.hotel.hero_image_url);
  }
  if (Array.isArray(bundle.slides)) {
    bundle.slides = bundle.slides.map((s) => ({
      ...s,
      image_url: normalizeHttpsUrl(s.image_url) || s.image_url,
    }));
  }
  if (Array.isArray(bundle.rooms)) {
    bundle.rooms = bundle.rooms.map((r) => ({
      ...r,
      gallery: Array.isArray(r.gallery) ? r.gallery.map((g) => normalizeHttpsUrl(g) || g) : [],
    }));
  }
  if (Array.isArray(bundle.sections)) {
    bundle.sections = bundle.sections.map((sec) => {
      if (sec.content && typeof sec.content === 'object') {
        const c = { ...sec.content };
        if (c.primary_image_url) c.primary_image_url = normalizeHttpsUrl(c.primary_image_url);
        if (c.secondary_image_url) c.secondary_image_url = normalizeHttpsUrl(c.secondary_image_url);
        return { ...sec, content: c };
      }
      return sec;
    });
  }
  if (Array.isArray(bundle.promotions)) {
    bundle.promotions = bundle.promotions.map((p) => ({
      ...p,
      image_url: normalizeHttpsUrl(p.image_url) || p.image_url,
    }));
  }
  if (Array.isArray(bundle.gallery)) {
    bundle.gallery = bundle.gallery.map((g) => ({
      ...g,
      image_url: normalizeHttpsUrl(g.image_url) || g.image_url,
    }));
  }
  if (Array.isArray(bundle.media)) {
    bundle.media = bundle.media.map((m) => ({
      ...m,
      url: normalizeHttpsUrl(m.url) || m.url,
    }));
  }
  return bundle;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('FlowStay fetch timeout')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function normalizeFlowStayIdentifier(slugOrId: string): string {
  const clean = String(slugOrId || '').trim().toLowerCase();
  return FLOWSTAY_LEGACY_ALIASES[clean] || clean;
}

let hotelCustomizationCache: {
  expiresAt: number;
  byNormalizedSlug: Map<string, Partial<Hotel>>;
} | null = null;

export function clearFlowStayCache(slugOrId?: string) {
  hotelCustomizationCache = null;
  // Always clear all FlowStay bundle cache keys (both numeric ID and slug aliases)
  flowStayBundleCache.clear();
  flowStayAllHotelsCache = null;
  if (slugOrId) {
    const rawKey = String(slugOrId).trim().toLowerCase();
    flowStayInFlight.delete(rawKey);
    flowStayInFlight.delete(normalizeFlowStayIdentifier(rawKey));
  }
}

async function getHotelCustomizationMap(): Promise<Map<string, Partial<Hotel>>> {
  if (hotelCustomizationCache && hotelCustomizationCache.expiresAt > Date.now()) {
    return hotelCustomizationCache.byNormalizedSlug;
  }

  const map = new Map<string, Partial<Hotel>>();
  const norm = (s: string) => (s || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

  const extractOverrides = (h: Hotel): Partial<Hotel> => ({
    name: h.name,
    logo_url: h.logo_url,
    favicon_url: h.favicon_url,
    email: h.email,
    phone: h.phone,
    address: h.address,
    google_map_url: h.google_map_url,
    custom_domain: h.custom_domain,
    social_links: h.social_links,
    theme: h.theme,
    homepage_layout: h.homepage_layout,
  });

  // Local db overrides first
  try {
    const db = getDb();
    for (const h of db.hotels || []) {
      const k = norm(h.slug);
      if (k) {
        map.set(k, extractOverrides(h));
      }
    }
  } catch {
    // ignore
  }

  // Supabase overrides take highest priority
  if (isSupabaseConfigured) {
    try {
      const sbHotels = await getSupabaseAllHotels();
      for (const h of sbHotels || []) {
        const k = norm(h.slug);
        if (k) {
          map.set(k, extractOverrides(h));
        }
      }
    } catch {
      // ignore
    }
  }

  hotelCustomizationCache = {
    expiresAt: Date.now() + FLOWSTAY_CACHE_TTL_MS,
    byNormalizedSlug: map,
  };
  return map;
}

async function applyHotelThemeOverride(hotel: Hotel): Promise<Hotel> {
  const normSlug = (hotel.slug || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!normSlug) return hotel;
  const map = await getHotelCustomizationMap();
  const override = map.get(normSlug);
  const isAnnPatong =
    normSlug === 'anresidencepatong' || normSlug === 'anresidencepatongphuket';
  const isCozyDmk = normSlug === 'cozydonmueanghotel' || normSlug === 'cozydmk';
  const isRawanda = normSlug === 'rawandaresort' || normSlug === 'rawandahotel';
  const isWhiteCurve = normSlug === 'whitecurvevilla';
  const isPhuketAirportVilla = normSlug === 'phuketairportvilla';
  const sanitizeCustomDomain = (raw?: string | null): string | null => {
    const clean = String(raw || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+.*$/, '');
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(clean) ? clean : null;
  };
  const PHUKET_AIRPORT_VILLA_EXACT_MAP_URL =
    'https://maps.google.com/maps?q=8.09503,98.31231&z=17&output=embed';
  const isStalePavCoords = (rawUrl?: string | null): boolean => {
    const c = extractLatLng(rawUrl);
    if (!c) return true;
    // Reject legacy wrong FlowStay pin (8.0911648, 98.3099266), old Mai Khao dummy (8.1111), and Sugar Marina Aviator pin (~8.101)
    return (
      (Math.abs(c.lat - 8.0911648) < 0.002 && Math.abs(c.lng - 98.3099266) < 0.002) ||
      Math.abs(c.lat - 8.1111) < 0.005 ||
      Math.abs(c.lat - 8.101) < 0.004
    );
  };
  const resolveVerifiedMapUrl = (
    primaryCandidate?: string | null,
    secondaryCandidate?: string | null,
    addr?: string
  ): string => {
    if (isPhuketAirportVilla) {
      if (primaryCandidate && !isStalePavCoords(primaryCandidate)) {
        return normalizeMapEmbedUrl(primaryCandidate, addr);
      }
      if (secondaryCandidate && !isStalePavCoords(secondaryCandidate)) {
        return normalizeMapEmbedUrl(secondaryCandidate, addr);
      }
      return PHUKET_AIRPORT_VILLA_EXACT_MAP_URL;
    }
    const chosen =
      (extractLatLng(primaryCandidate) ? primaryCandidate : null) ||
      (extractLatLng(secondaryCandidate) ? secondaryCandidate : null) ||
      primaryCandidate?.trim() ||
      secondaryCandidate?.trim() ||
      '';
    return normalizeMapEmbedUrl(chosen, addr);
  };

  const fallbackCustomDomain = isAnnPatong
    ? 'www.annpatong.com'
    : isCozyDmk
    ? 'www.cozydmk.com'
    : isRawanda
    ? 'www.rawandahotel.com'
    : isWhiteCurve
    ? 'www.whitecurvevilla.com'
    : sanitizeCustomDomain(hotel.custom_domain);
  const fallbackLogoUrl = isAnnPatong
    ? '/brands/annpatong-logo.png'
    : isCozyDmk
    ? '/brands/cozydmk-logo.png'
    : hotel.logo_url;
  const fallbackFaviconUrl = isAnnPatong
    ? '/brands/annpatong-icon.png'
    : isCozyDmk
    ? '/brands/cozydmk-icon.png'
    : hotel.favicon_url;
  const cozyBrandTheme: Partial<HotelTheme> | null = isCozyDmk
    ? {
        primary_color: '#1E4264',
        secondary_color: '#15314B',
        accent_color: '#B58952',
        background_color: '#F5EDE2',
        text_color: '#162F48',
        dark_mode: false,
      }
    : null;
  if (!override) {
    return {
      ...hotel,
      logo_url: hotel.logo_url || fallbackLogoUrl,
      favicon_url: hotel.favicon_url || fallbackFaviconUrl,
      custom_domain: sanitizeCustomDomain(hotel.custom_domain) || fallbackCustomDomain,
      google_map_url: resolveVerifiedMapUrl(hotel.google_map_url, undefined, hotel.address),
      theme: cozyBrandTheme ? { ...hotel.theme, ...cozyBrandTheme } : hotel.theme,
    };
  }

  const nextAddress = hotel.address?.trim() || override.address?.trim() || '';
  const nextMapUrl = resolveVerifiedMapUrl(
    override.google_map_url,
    hotel.google_map_url,
    nextAddress
  );

  const mergedSocials = { ...hotel.social_links };
  if (override.social_links) {
    for (const key of [
      'facebook',
      'instagram',
      'whatsapp',
      'line',
      'twitter',
      'seo_title',
      'seo_description',
    ] as const) {
      const val = override.social_links[key];
      if (typeof val === 'string' && val.trim() !== '') {
        mergedSocials[key] = val.trim();
      }
    }
  }

  const baseMergedTheme = override.theme
    ? {
        ...hotel.theme,
        ...override.theme,
      }
    : hotel.theme;
  const shouldApplyCozyBrandPalette =
    Boolean(cozyBrandTheme) &&
    (!override.theme ||
      ['#ffffff', '#f2ecd4', ''].includes(
        String(override.theme.background_color || '').trim().toLowerCase()
      ) ||
      ['#0f172a', '#0c4a6e', ''].includes(
        String(override.theme.primary_color || '').trim().toLowerCase()
      ));
  const resolvedTheme =
    shouldApplyCozyBrandPalette && cozyBrandTheme
      ? {
          ...baseMergedTheme,
          ...cozyBrandTheme,
        }
      : baseMergedTheme;

  return {
    ...hotel,
    name: hotel.name?.trim() || override.name?.trim() || hotel.name,
    logo_url: hotel.logo_url || override.logo_url || fallbackLogoUrl,
    favicon_url: hotel.favicon_url || override.favicon_url || fallbackFaviconUrl,
    email: hotel.email?.trim() || override.email?.trim() || '',
    phone: hotel.phone?.trim() || override.phone?.trim() || '',
    address: nextAddress,
    google_map_url: nextMapUrl,
    custom_domain:
      sanitizeCustomDomain(override.custom_domain) ||
      sanitizeCustomDomain(hotel.custom_domain) ||
      fallbackCustomDomain,
    social_links: mergedSocials,
    theme: resolvedTheme,
    homepage_layout:
      Array.isArray(override.homepage_layout) && override.homepage_layout.length > 0
        ? override.homepage_layout
        : hotel.homepage_layout,
  };
  }

function cacheFlowStayBundle(requestedKey: string, bundle: FlowStayWebsiteBundle | null) {
  const ttl = bundle ? FLOWSTAY_CACHE_TTL_MS : FLOWSTAY_NEGATIVE_CACHE_TTL_MS;
  const entry = {
    expiresAt: Date.now() + ttl,
    data: bundle,
  };
  flowStayBundleCache.set(requestedKey.toLowerCase(), entry);
  if (bundle?.hotel) {
    if (bundle.hotel.id) flowStayBundleCache.set(String(bundle.hotel.id).toLowerCase(), entry);
    if (bundle.hotel.slug) {
      const s = String(bundle.hotel.slug).toLowerCase();
      flowStayBundleCache.set(s, entry);
      if (s === 'theparphuket') {
        flowStayBundleCache.set('the-par-phuket', entry);
        flowStayBundleCache.set('hotel-1784206393534', entry);
      }
    }
    if (bundle.hotel.flowstay_hotel_id) {
      flowStayBundleCache.set(String(bundle.hotel.flowstay_hotel_id), entry);
      flowStayBundleCache.set(`hotel-${bundle.hotel.flowstay_hotel_id}`, entry);
    }
  }
}

interface LowestRoomRateInfo {
  price: number;
  original_price?: number;
  discount_pct?: number;
  promo_name?: string;
}

function getThailandDateStr(daysAhead: number): string {
  // Thailand UTC+7 date string YYYY-MM-DD
  const thTime = new Date(Date.now() + (7 * 3600 + daysAhead * 86400) * 1000);
  return thTime.toISOString().slice(0, 10);
}

async function fetchFlowStayTrpcDetailWindow(
  slug: string,
  checkIn: string,
  checkOut: string
): Promise<any[] | null> {
  try {
    const encoded = encodeURIComponent(
      JSON.stringify({ json: { slug, checkIn, checkOut } })
    );
    const res = await withTimeout(
      fetch(`${FLOWSTAY_API_BASE}/api/trpc/hotelBySlug.getDetail?input=${encoded}`, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 180, tags: ['hotel-content'] },
      }),
      FLOWSTAY_FETCH_TIMEOUT_MS
    );
    if (!res.ok) return null;
    const payload = await res.json();
    const detail = payload?.result?.data?.json ?? payload?.result?.data ?? null;
    const rawRooms = detail?.roomDetails || detail?.roomTypes;
    return Array.isArray(rawRooms) ? rawRooms : null;
  } catch {
    return null;
  }
}

function extractLowestFromRatePlans(ratePlans: any[]): LowestRoomRateInfo | null {
  if (!Array.isArray(ratePlans) || ratePlans.length === 0) return null;
  let best: LowestRoomRateInfo | null = null;

  for (const rp of ratePlans) {
    const finalPrice = Math.round(Number(rp?.price || 0));
    if (finalPrice <= 0) continue;

    const origPrice = Math.round(Number(rp?.originalPrice || finalPrice));
    const discPct = Math.round(Number(rp?.discountPct || 0));
    const promoName = String(rp?.promoNameEn || rp?.promoName || '').trim() || undefined;

    if (!best || finalPrice < best.price || (finalPrice === best.price && discPct > (best.discount_pct || 0))) {
      best = {
        price: finalPrice,
        original_price: origPrice > finalPrice ? origPrice : undefined,
        discount_pct: discPct > 0 ? discPct : undefined,
        promo_name: promoName,
      };
    }
  }
  return best;
}

async function fetchFlowStayLowestRoomRates(
  slug: string,
  roomCount: number
): Promise<Map<string, LowestRoomRateInfo>> {
  const rateMap = new Map<string, LowestRoomRateInfo>();
  if (!slug || roomCount <= 0) return rateMap;

  // 1. Primary window: tomorrow -> day after tomorrow (Channel Manager live rate + active FlowStay promotions)
  const ci1 = getThailandDateStr(1);
  const co1 = getThailandDateStr(2);
  let rawRooms = await fetchFlowStayTrpcDetailWindow(slug, ci1, co1);
  if (!rawRooms && slug.includes('-')) {
    rawRooms = await fetchFlowStayTrpcDetailWindow(slug.replace(/-/g, ''), ci1, co1);
  }

  if (rawRooms) {
    for (const rm of rawRooms) {
      const lowest = extractLowestFromRatePlans(rm?.ratePlans);
      if (lowest) {
        rateMap.set(String(rm.id), lowest);
      }
    }
  }

  // 2. Fallback window (+7d -> +8d) ONLY if some rooms had no ratePlans tomorrow (e.g. min-stay / closed tomorrow)
  if (rateMap.size < roomCount) {
    const ci7 = getThailandDateStr(7);
    const co7 = getThailandDateStr(8);
    const fallbackRooms = await fetchFlowStayTrpcDetailWindow(slug, ci7, co7);
    if (fallbackRooms) {
      for (const rm of fallbackRooms) {
        const rmKey = String(rm.id);
        if (!rateMap.has(rmKey)) {
          const lowest = extractLowestFromRatePlans(rm?.ratePlans);
          if (lowest) {
            rateMap.set(rmKey, lowest);
          }
        }
      }
    }
  }

  return rateMap;
}

const fetchCachedFlowStayBundleRemote = unstable_cache(
  async (key: string): Promise<FlowStayWebsiteBundle | null> => {
    const res = await withTimeout(
      fetch(`${FLOWSTAY_API_BASE}/api/public/hotel-website/${encodeURIComponent(key)}`, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 180, tags: ['hotel-content'] },
      }),
      FLOWSTAY_FETCH_TIMEOUT_MS
    );
    if (!res.ok) return null;
    const data = (await res.json()) as FlowStayWebsiteBundle;
    if (!data || !data.hotel) return null;

    // NEVER display roomTypes.basePrice! Always strip basePrice first, then populate ONLY from
    // FlowStay Channel Manager lowest rate with FlowStay promotions already deducted.
    if (Array.isArray(data.rooms) && data.rooms.length > 0) {
      const hotelSlug = data.hotel.slug || key;
      const lowestRatesByRoomId = await fetchFlowStayLowestRoomRates(
        hotelSlug,
        data.rooms.length
      );

      data.rooms = data.rooms.map((rm) => {
        const cmRate = lowestRatesByRoomId.get(String(rm.id));
        return {
          ...rm,
          price: cmRate ? cmRate.price : 0,
          original_price: cmRate?.original_price,
          discount_pct: cmRate?.discount_pct,
          promo_name: cmRate?.promo_name,
        };
      });
    }

    return normalizeFlowStayBundleUrls(data);
  },
  ['flowstay-website-bundle-v5'],
  { revalidate: 180, tags: ['hotel-content'] }
);

const fetchCachedFlowStayAllHotelsRemote = unstable_cache(
  async (): Promise<Hotel[]> => {
    const res = await withTimeout(
      fetch(`${FLOWSTAY_API_BASE}/api/public/hotel-websites`, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 180, tags: ['hotel-content'] },
      }),
      FLOWSTAY_FETCH_TIMEOUT_MS
    );
    if (!res.ok) return [];
    const data = await res.json();
    const hotels = data && Array.isArray(data.hotels) ? (data.hotels as Hotel[]) : [];
    return hotels.map((h) => ({
      ...h,
      logo_url: h.logo_url ? normalizeHttpsUrl(h.logo_url) : null,
      favicon_url: h.favicon_url ? normalizeHttpsUrl(h.favicon_url) : null,
    }));
  },
  ['flowstay-all-hotels-v2'],
  { revalidate: 180, tags: ['hotel-content'] }
);

export async function fetchFlowStayWebsiteBundle(slugOrId: string): Promise<FlowStayWebsiteBundle | null> {
  if (!slugOrId) return null;
  const rawKey = String(slugOrId).trim().toLowerCase();
  const key = normalizeFlowStayIdentifier(rawKey);
  if (!key || isLocalOrSupabaseOnlyKey(key)) return null;

  const cached = flowStayBundleCache.get(key) || flowStayBundleCache.get(rawKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const existingPromise = flowStayInFlight.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const fetchPromise = (async (): Promise<FlowStayWebsiteBundle | null> => {
    try {
      const data = await fetchCachedFlowStayBundleRemote(key);
      cacheFlowStayBundle(key, data);
      return data;
    } catch (err) {
      console.warn('[FlowStay Sync] Failed to fetch hotel bundle for', key, err);
      cacheFlowStayBundle(key, null);
      return null;
    } finally {
      flowStayInFlight.delete(key);
    }
  })();

  flowStayInFlight.set(key, fetchPromise);
  return fetchPromise;
}

export async function fetchFlowStayAllHotels(): Promise<Hotel[]> {
  if (flowStayAllHotelsCache && flowStayAllHotelsCache.expiresAt > Date.now()) {
    return flowStayAllHotelsCache.data;
  }
  if (flowStayAllHotelsInFlight) {
    return flowStayAllHotelsInFlight;
  }

  flowStayAllHotelsInFlight = (async (): Promise<Hotel[]> => {
    try {
      const hotels = await fetchCachedFlowStayAllHotelsRemote();
      flowStayAllHotelsCache = {
        expiresAt: Date.now() + (hotels.length > 0 ? FLOWSTAY_CACHE_TTL_MS : 30_000),
        data: hotels,
      };
      return hotels;
    } catch (err) {
      console.warn('[FlowStay Sync] Failed to fetch all hotels from FlowStay:', err);
      flowStayAllHotelsCache = { expiresAt: Date.now() + 30_000, data: [] };
      return [];
    } finally {
      flowStayAllHotelsInFlight = null;
    }
  })();

  return flowStayAllHotelsInFlight;
}

// -----------------------------------------------------------------------------
// DATA ACCESS LAYER (DAL) METHODS
// -----------------------------------------------------------------------------

export async function getHotelBySlug(slug: string): Promise<Hotel | null> {
  // 1. Primary Source: Live FlowStay Hotel Data (auto-generates website for any hotel in FlowStay)
  const flowstayBundle = await fetchFlowStayWebsiteBundle(slug);
  if (flowstayBundle?.hotel) {
    return applyHotelThemeOverride(flowstayBundle.hotel);
  }

  // 2. Secondary Source: Supabase (for non-FlowStay custom hotels)
  if (isSupabaseConfigured && slug !== 'hotel-1784206393534') {
    try {
      const hotel = await getSupabaseHotelBySlug(slug);
      if (hotel) {
        cacheFlowStayBundle(hotel.id, null);
        cacheFlowStayBundle(hotel.slug, null);
        return hotel;
      }
    } catch (e) {
      console.error('getHotelBySlug Supabase error:', e);
    }
  }

  // 3. Fallback: Local / Mock Database
  const db = getDb();
  const normalizedSlug = slug ? slug.toLowerCase() : '';
  const found = db.hotels.find(h => 
    h.slug.toLowerCase() === normalizedSlug || 
    h.id === slug ||
    h.slug.toLowerCase().replace(/-/g, '') === normalizedSlug.replace(/-/g, '')
  );
  const fallbackHotel = found || db.hotels[0] || defaultHotelTheParPhuket;

  if (isSupabaseConfigured && fallbackHotel?.slug && fallbackHotel.id !== 'hotel-1784206393534') {
    try {
      const migratedHotel = await getSupabaseHotelBySlug(fallbackHotel.slug);
      if (migratedHotel) {
        cacheFlowStayBundle(migratedHotel.id, null);
        cacheFlowStayBundle(migratedHotel.slug, null);
        return migratedHotel;
      }
    } catch (e) {
      console.error('getHotelBySlug legacy tenant resolution error:', e);
    }
  }

  if (fallbackHotel) {
    cacheFlowStayBundle(fallbackHotel.id, null);
    cacheFlowStayBundle(fallbackHotel.slug, null);
  }

  return fallbackHotel;
}

export async function getHotelByDomain(domain: string): Promise<Hotel | null> {
  const normalized = domain.toLowerCase().split(':')[0].replace(/^www\./, '');

  // 1. Check FlowStay by custom domain or subdomain prefix
  const flowstayByDomain = await fetchFlowStayWebsiteBundle(normalized);
  if (flowstayByDomain?.hotel) {
    return applyHotelThemeOverride(flowstayByDomain.hotel);
  }
  const firstPart = normalized.split('.')[0];
  if (firstPart && firstPart !== normalized) {
    const flowstayBySubdomain = await fetchFlowStayWebsiteBundle(firstPart);
    if (flowstayBySubdomain?.hotel) {
      return applyHotelThemeOverride(flowstayBySubdomain.hotel);
    }
  }

  if (isSupabaseConfigured) {
    try {
      const hotel = (await getSupabaseHotelByDomain(normalized)) || (await getSupabaseHotelByDomain(domain));
      if (hotel) return hotel;
    } catch (e) {
      console.error('getHotelByDomain Supabase error:', e);
    }
  }
  const db = getDb();
  let hotel = db.hotels.find(h => {
    if (!h.custom_domain) return false;
    const cd = h.custom_domain.toLowerCase().replace(/^www\./, '');
    return cd === normalized;
  });
  if (!hotel) {
    hotel = db.hotels.find(h => h.slug.toLowerCase() === firstPart);
  }
  return hotel || null;
}

export async function getHeroSlides(hotelId: string): Promise<HeroSlide[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);

  // 1. Highest priority: Admin-saved / reordered Hero Slides in Supabase
  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const slides = await getSupabaseHeroSlides(hotelId, flowstayBundle?.hotel);
      if (slides && slides.length > 0) return slides;
    } catch (e) {
      console.error('getHeroSlides Supabase error:', e);
    }
  }

  // 2. Fallback: Auto-generated slides from FlowStay PMS
  if (flowstayBundle?.slides && flowstayBundle.slides.length > 0) {
    return flowstayBundle.slides;
  }

  const db = getDb();
  return db.hero_slides
    .filter(s => s.hotel_id === hotelId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

interface CmsHiddenItems {
  promotions: string[];
  rooms: string[];
}

async function getCmsHiddenItems(
  hotelId: string,
  fallbackHotel?: Hotel | null
): Promise<CmsHiddenItems> {
  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const sbSections = await getSupabaseHomepageSections(hotelId, fallbackHotel);
      const hiddenSec = (sbSections || []).find(
        (s) => s.section_type === 'cms_hidden_items'
      );
      if (hiddenSec?.content) {
        return {
          promotions: Array.isArray(hiddenSec.content.promotions)
            ? hiddenSec.content.promotions
            : [],
          rooms: Array.isArray(hiddenSec.content.rooms)
            ? hiddenSec.content.rooms
            : [],
        };
      }
    } catch {
      // ignore
    }
  }
  const db = getDb();
  const localSec = db.homepage_sections.find(
    (s) => s.hotel_id === hotelId && s.section_type === 'cms_hidden_items'
  );
  return {
    promotions: Array.isArray(localSec?.content?.promotions)
      ? localSec!.content.promotions
      : [],
    rooms: Array.isArray(localSec?.content?.rooms)
      ? localSec!.content.rooms
      : [],
  };
}

async function updateCmsHiddenItems(
  hotelId: string,
  kind: 'promotions' | 'rooms',
  mode: 'hide' | 'unhide' | 'clear',
  keys: string[],
  fallbackHotel?: Hotel | null
): Promise<void> {
  const current = await getCmsHiddenItems(hotelId, fallbackHotel);
  const normKeys = keys.map((k) => k.trim().toLowerCase()).filter(Boolean);
  let nextList = current[kind].map((k) => k.trim().toLowerCase());

  if (mode === 'clear') {
    nextList = [];
  } else if (mode === 'hide') {
    const set = new Set([...nextList, ...normKeys]);
    nextList = Array.from(set);
  } else if (mode === 'unhide') {
    const removeSet = new Set(normKeys);
    nextList = nextList.filter((k) => !removeSet.has(k));
  }

  const nextContent: CmsHiddenItems = {
    ...current,
    [kind]: nextList,
  };

  if (isSupabaseConfigured) {
    await saveSupabaseHomepageSection(
      hotelId,
      'cms_hidden_items',
      nextContent,
      fallbackHotel
    );
    return;
  }

  const db = getDb();
  const existing = db.homepage_sections.find(
    (s) => s.hotel_id === hotelId && s.section_type === 'cms_hidden_items'
  );
  if (existing) {
    existing.content = nextContent;
  } else {
    db.homepage_sections.push({
      id: `section-${Date.now()}`,
      hotel_id: hotelId,
      section_type: 'cms_hidden_items',
      content: nextContent,
      is_enabled: false,
      sort_order: 999,
    });
  }
  saveDb(db);
}

export async function getHomepageSections(hotelId: string): Promise<HomepageSection[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);
  const flowstaySections = Array.isArray(flowstayBundle?.sections)
    ? flowstayBundle!.sections
    : [];

  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const rawSbSections = await getSupabaseHomepageSections(
        hotelId,
        flowstayBundle?.hotel
      );
      const sbSections = (rawSbSections || []).filter(
        (s) => s.section_type !== 'cms_hidden_items'
      );
      if (sbSections.length > 0) {
        if (flowstaySections.length === 0) return sbSections;
        const byType = new Map<string, HomepageSection>();
        for (const sec of flowstaySections) {
          byType.set(sec.section_type, sec);
        }
        for (const sec of sbSections) {
          const existing = byType.get(sec.section_type);
          byType.set(sec.section_type, {
            ...sec,
            content:
              existing?.content && typeof existing.content === 'object'
                ? { ...existing.content, ...(sec.content || {}) }
                : sec.content,
          });
        }
        return Array.from(byType.values()).sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
        );
      }
    } catch (e) {
      console.error('getHomepageSections Supabase error:', e);
    }
  }

  if (flowstaySections.length > 0) {
    return flowstaySections;
  }

  const db = getDb();
  return db.homepage_sections
    .filter(s => s.hotel_id === hotelId && s.section_type !== 'cms_hidden_items')
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function saveHomepageSection(
  hotelId: string,
  sectionType: string,
  content: HomepageSection['content']
): Promise<void> {
  const currentHotel = await getHotelBySlug(hotelId);
  if (isSupabaseConfigured) {
    await saveSupabaseHomepageSection(hotelId, sectionType, content, currentHotel);
    clearFlowStayCache(hotelId);
    return;
  }

  const db = getDb();
  const existing = db.homepage_sections.find(
    section => section.hotel_id === hotelId && section.section_type === sectionType
  );
  if (existing) {
    existing.content = content;
  } else {
    db.homepage_sections.push({
      id: `section-${Date.now()}`,
      hotel_id: hotelId,
      section_type: sectionType,
      content,
      is_enabled: true,
      sort_order: 1
    });
  }
  saveDb(db);
  clearFlowStayCache(hotelId);
}

export async function getRooms(hotelId: string): Promise<Room[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);
  const flowstayRooms = Array.isArray(flowstayBundle?.rooms)
    ? flowstayBundle!.rooms
    : [];
  const hidden = await getCmsHiddenItems(hotelId, flowstayBundle?.hotel);
  const hiddenSet = new Set(hidden.rooms.map((k) => k.toLowerCase()));

  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const targetUuid = await resolveSupabaseHotelUuid(
        hotelId,
        flowstayBundle?.hotel,
        false
      );
      const sbRooms = await getSupabaseRooms(hotelId, flowstayBundle?.hotel);

      if (flowstayRooms.length > 0) {
        const matchedSbIds = new Set<string>();
        const mergedRooms: Room[] = [];

        for (const fr of flowstayRooms) {
          const normName = (fr.name || '').trim().toLowerCase();
          const detId = targetUuid
            ? deterministicEntityUuid(`${targetUuid}:room:${fr.id}`)
            : '';

          const matchingSb = (sbRooms || []).filter(
            (sr) =>
              sr.id === fr.id ||
              (detId && sr.id === detId) ||
              (normName && (sr.name || '').trim().toLowerCase() === normName)
          );
          for (const m of matchingSb) matchedSbIds.add(m.id);

          if (
            hiddenSet.has(`id:${String(fr.id).toLowerCase()}`) ||
            (detId && hiddenSet.has(`id:${detId.toLowerCase()}`)) ||
            (normName && hiddenSet.has(`title:${normName}`))
          ) {
            continue;
          }

          if (matchingSb.length > 0) {
            const override = matchingSb[0];
            mergedRooms.push({
              ...fr,
              name: override.name || fr.name,
              description: override.description ?? fr.description,
              gallery:
                Array.isArray(override.gallery) && override.gallery.length > 0
                  ? override.gallery
                  : fr.gallery,
              amenities:
                Array.isArray(override.amenities) && override.amenities.length > 0
                  ? override.amenities
                  : fr.amenities,
              max_guests: override.max_guests || fr.max_guests,
              room_size: override.room_size || fr.room_size,
              bed_type: override.bed_type || fr.bed_type,
              // STRICT RULE: Always preserve live Channel Manager rate & FlowStay discount!
              price: fr.price,
              original_price: fr.original_price,
              discount_pct: fr.discount_pct,
              promo_name: fr.promo_name,
            });
          } else {
            mergedRooms.push(fr);
          }
        }

        // FlowStay PMS is the strict single source of truth for Room Types.
        // Never append orphan/stale Supabase rooms (e.g. old test rows like "Private Garden Villa"
        // or rooms deleted in FlowStay), and automatically purge them from Supabase in the background.
        for (const sr of sbRooms || []) {
          if (!matchedSbIds.has(sr.id)) {
            void deleteSupabaseRoom(
              sr.id,
              hotelId,
              sr.name,
              flowstayBundle?.hotel
            ).catch(() => {});
          }
        }

        return mergedRooms;
      }

      if (sbRooms && sbRooms.length > 0) {
        return sbRooms.filter((sr) => {
          const normName = (sr.name || '').trim().toLowerCase();
          return (
            !hiddenSet.has(`id:${sr.id.toLowerCase()}`) &&
            !(normName && hiddenSet.has(`title:${normName}`))
          );
        });
      }
    } catch (e) {
      console.error('getRooms Supabase error:', e);
    }
  }

  if (flowstayRooms.length > 0) {
    return flowstayRooms.filter((fr) => {
      const normName = (fr.name || '').trim().toLowerCase();
      return (
        !hiddenSet.has(`id:${String(fr.id).toLowerCase()}`) &&
        !(normName && hiddenSet.has(`title:${normName}`))
      );
    });
  }

  const db = getDb();
  return db.rooms
    .filter(r => r.hotel_id === hotelId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function getRoomById(id: string): Promise<Room | null> {
  if (isSupabaseConfigured) {
    try {
      const room = await getSupabaseRoomById(id);
      if (room) return room;
    } catch (e) {
      console.error('getRoomById Supabase error:', e);
    }
  }

  // Check FlowStay room endpoint
  try {
    const res = await fetch(
      `${FLOWSTAY_API_BASE}/api/public/hotel-website-room/${encodeURIComponent(id)}`,
      {
        next: { revalidate: 60, tags: ['hotel-content'] },
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(FLOWSTAY_FETCH_TIMEOUT_MS),
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.room) {
        const rm = data.room as Room;
        // Strip basePrice from single-room endpoint and hydrate from cached Channel Manager bundle if available
        const bundle = rm.hotel_id ? await fetchFlowStayWebsiteBundle(String(rm.hotel_id)) : null;
        const matched = bundle?.rooms?.find((r) => String(r.id) === String(rm.id));
        return {
          ...rm,
          price: matched ? matched.price : 0,
          original_price: matched?.original_price,
          discount_pct: matched?.discount_pct,
          promo_name: matched?.promo_name,
        };
      }
    }
  } catch (err) {
    console.warn('[FlowStay Sync] Failed to fetch room by id', id, err);
  }

  const db = getDb();
  return db.rooms.find(r => r.id === id) || null;
}

export async function getPromotions(hotelId: string): Promise<Promotion[]> {
  const all = await getAllPromotions(hotelId);
  return all.filter((p) => p.is_active !== false);
}

export async function getGalleryPhotos(hotelId: string): Promise<GalleryPhoto[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);
  if (flowstayBundle && Array.isArray(flowstayBundle.gallery) && flowstayBundle.gallery.length > 0) {
    return flowstayBundle.gallery;
  }

  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const items = await getSupabaseMediaItems(hotelId);
      if (items && items.length > 0) {
        const sortedItems = [...items].sort((a, b) => {
          const aOrder = a.sort_order !== undefined ? a.sort_order : 999999;
          const bOrder = b.sort_order !== undefined ? b.sort_order : 999999;
          if (aOrder !== bOrder) return aOrder - bOrder;
          return new Date(b.dateAdded || 0).getTime() - new Date(a.dateAdded || 0).getTime();
        });
        return sortedItems.map((item, index) => ({
          id: item.id,
          hotel_id: hotelId,
          image_url: item.url,
          category: item.category,
          alt_text: item.altText,
          sort_order: index
        }));
      }
    } catch (e) {
      console.error('getGalleryPhotos Edge error:', e);
    }
  }

  if (isVercelDeployment) return [];

  const db = getDb();
  const list = db.media_library || [];

  // Filter valid media photos for this hotel (exclude broken local /uploads/ paths)
  const validMediaPhotos = list.filter((item: any) => 
    item.hotel_id === hotelId && 
    (item.file_path || item.url) && 
    !(item.file_path || item.url).startsWith('/uploads/')
  );

  if (validMediaPhotos.length > 0) {
    return validMediaPhotos
      .sort((a: any, b: any) => {
        const aOrder = a.sort_order !== undefined ? a.sort_order : 999999;
        const bOrder = b.sort_order !== undefined ? b.sort_order : 999999;
        if (aOrder !== bOrder) return aOrder - bOrder;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      })
      .map((item: any, index: number) => ({
        id: item.id,
        hotel_id: hotelId,
        image_url: item.file_path || item.url,
        category: item.folder || item.category || 'General',
        alt_text: item.alt_text || '',
        sort_order: index
      }));
  }

  // Fallback to db.gallery_photos with valid URLs
  const fallbackGallery = (db.gallery_photos || []).filter(
    (p) => p.hotel_id === hotelId && p.image_url && !p.image_url.startsWith('/uploads/')
  );

  if (fallbackGallery.length > 0) {
    return fallbackGallery;
  }

  // Guaranteed fallback for The Par Phuket / Resorts
  return [
    { id: 'g1', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Night Pool & Resort Facade', sort_order: 0 },
    { id: 'g2', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Sunset Pool Landscape', sort_order: 1 },
    { id: 'g3', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Golf Course & Mountain Landscape', sort_order: 2 },
    { id: 'g4', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Modern Hotel Architecture', sort_order: 3 },
    { id: 'g5', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80', category: 'Rooms', alt_text: 'Deluxe King Suite', sort_order: 4 },
    { id: 'g6', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', category: 'Rooms', alt_text: 'Executive Suite Lounge', sort_order: 5 },
    { id: 'g7', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80', category: 'Rooms', alt_text: 'Grand Master Suite Bed', sort_order: 6 },
    { id: 'g8', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Pool Deck Sunbeds', sort_order: 7 },
    { id: 'g9', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80', category: 'General', alt_text: 'Luxury Bathroom Suite', sort_order: 8 },
    { id: 'g10', hotel_id: hotelId, image_url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80', category: 'Exterior', alt_text: 'Lush Resort Gardens', sort_order: 9 }
  ];
}

export async function getBlogPosts(hotelId: string): Promise<BlogPost[]> {
  if (isSupabaseConfigured) {
    return getSupabaseBlogPosts(hotelId);
  }
  const db = getDb();
  return db.blog_posts
    .filter(b => b.hotel_id === hotelId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function getBlogPostBySlug(hotelId: string, slug: string): Promise<BlogPost | null> {
  if (isSupabaseConfigured) {
    return getSupabaseBlogPostBySlug(hotelId, slug);
  }
  const db = getDb();
  return db.blog_posts.find(b => b.hotel_id === hotelId && b.slug === slug) || null;
}

export async function getContactMessages(hotelId: string): Promise<ContactMessage[]> {
  if (isSupabaseConfigured) {
    const currentHotel = await getHotelBySlug(hotelId);
    return getSupabaseContactMessages(hotelId, currentHotel);
  }
  const db = getDb();
  return db.contact_messages
    .filter(m => m.hotel_id === hotelId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function saveContactMessage(hotelId: string, data: Omit<ContactMessage, 'id' | 'hotel_id' | 'created_at'>): Promise<ContactMessage> {
  if (isSupabaseConfigured) {
    const currentHotel = await getHotelBySlug(hotelId);
    return saveSupabaseContactMessage(hotelId, data, currentHotel);
  }
  const db = getDb();
  const newMessage: ContactMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    hotel_id: hotelId,
    ...data,
    created_at: new Date().toISOString()
  };
  db.contact_messages.push(newMessage);
  saveDb(db);
  return newMessage;
}

export async function updateHotelTheme(hotelId: string, theme: Partial<HotelTheme>): Promise<HotelTheme> {
  const currentHotel = await getHotelBySlug(hotelId);
  const mergedTheme: HotelTheme = {
    primary_color: '#0f172a',
    secondary_color: '#475569',
    accent_color: '#c5a880',
    background_color: '#ffffff',
    text_color: '#0f172a',
    button_style: 'rounded',
    border_radius: '8px',
    font_family: 'Inter',
    dark_mode: false,
    header_layout: 'minimal',
    footer_layout: 'simple',
    animation_style: 'fade',
    ...(currentHotel?.theme || {}),
    ...theme,
  };

  if (isSupabaseConfigured) {
    const updated = await updateSupabaseHotelTheme(hotelId, mergedTheme, currentHotel);
    if (updated) {
      hotelCustomizationCache = null;
      return updated;
    }
  }

  const db = getDb();
  const normSlug = (currentHotel?.slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const hotelIndex = db.hotels.findIndex(
    (h) =>
      h.id === hotelId ||
      (normSlug && h.slug.toLowerCase().replace(/[^a-z0-9]/g, '') === normSlug)
  );

  if (hotelIndex !== -1) {
    db.hotels[hotelIndex].theme = mergedTheme;
  } else if (currentHotel) {
    db.hotels.push({
      ...currentHotel,
      theme: mergedTheme,
    });
  }
  saveDb(db);
  hotelCustomizationCache = null;
  return mergedTheme;
}

export async function updateHotelGeneralSettings(
  hotelId: string,
  data: Partial<Omit<Hotel, 'id' | 'theme' | 'homepage_layout' | 'slug'>>
): Promise<Hotel> {
  const currentHotel = await getHotelBySlug(hotelId);
  const normalizedData = {
    ...data,
    ...(data.google_map_url !== undefined
      ? {
          google_map_url: normalizeMapEmbedUrl(
            data.google_map_url,
            data.address || currentHotel?.address
          ),
        }
      : {}),
  };

  if (isSupabaseConfigured) {
    const updated = await updateSupabaseHotelGeneralSettings(
      hotelId,
      normalizedData,
      currentHotel
    );
    if (updated) {
      hotelCustomizationCache = null;
      clearFlowStayCache(hotelId);
      if (currentHotel?.slug) clearFlowStayCache(currentHotel.slug);
      return updated;
    }
  }

  const db = getDb();
  const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const targetSlug = norm(currentHotel?.slug || hotelId);
  const hotelIndex = db.hotels.findIndex(
    (h) => h.id === hotelId || (targetSlug && norm(h.slug) === targetSlug)
  );

  let savedHotel: Hotel;
  if (hotelIndex !== -1) {
    db.hotels[hotelIndex] = {
      ...db.hotels[hotelIndex],
      ...normalizedData,
    } as Hotel;
    savedHotel = db.hotels[hotelIndex];
  } else if (currentHotel) {
    savedHotel = {
      ...currentHotel,
      ...normalizedData,
    } as Hotel;
    db.hotels.push(savedHotel);
  } else {
    throw new Error('Hotel not found');
  }

  saveDb(db);
  hotelCustomizationCache = null;
  clearFlowStayCache(hotelId);
  if (currentHotel?.slug) clearFlowStayCache(currentHotel.slug);
  return savedHotel;
}

export async function trackAnalyticsEvent(hotelId: string, event_type: AnalyticsEvent['event_type'], page_path: string, room_id?: string): Promise<void> {
  if (isSupabaseConfigured) {
    const currentHotel = await getHotelBySlug(hotelId);
    return trackSupabaseAnalyticsEvent(hotelId, event_type, page_path, room_id, currentHotel);
  }
  const db = getDb();
  const newEvent: AnalyticsEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    hotel_id: hotelId,
    event_type,
    page_path,
    room_id,
    created_at: new Date().toISOString()
  };
  db.analytics_events.push(newEvent);
  saveDb(db);
}

export async function getAnalyticsOverview(hotelId: string) {
  if (isSupabaseConfigured) {
    const currentHotel = await getHotelBySlug(hotelId);
    return getSupabaseAnalyticsOverview(hotelId, currentHotel);
  }
  const db = getDb();
  const events = db.analytics_events.filter(e => e.hotel_id === hotelId);
  
  const pageViews = events.filter(e => e.event_type === 'page_view');
  const bookingClicks = events.filter(e => e.event_type === 'booking_click');
  const widgetUsage = events.filter(e => e.event_type === 'widget_use');
  
  // Top page paths
  const pagePaths: Record<string, number> = {};
  pageViews.forEach(v => {
    pagePaths[v.page_path] = (pagePaths[v.page_path] || 0) + 1;
  });
  
  // Conversion Rate (clicks / views)
  const totalViews = pageViews.length || 1;
  const totalClicks = bookingClicks.length;
  const conversionRate = parseFloat(((totalClicks / totalViews) * 100).toFixed(2));
  
  // Group views by day (last 7 days)
  const viewsByDay: Record<string, number> = {};
  const clicksByDay: Record<string, number> = {};
  const now = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    viewsByDay[key] = 0;
    clicksByDay[key] = 0;
  }
  
  events.forEach(e => {
    const d = new Date(e.created_at);
    const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (key in viewsByDay) {
      if (e.event_type === 'page_view') {
        viewsByDay[key]++;
      } else if (e.event_type === 'booking_click') {
        clicksByDay[key]++;
      }
    }
  });

  return {
    totalViews: pageViews.length,
    totalClicks: bookingClicks.length,
    totalWidgetUse: widgetUsage.length,
    conversionRate,
    topPages: Object.entries(pagePaths)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    viewsChart: Object.entries(viewsByDay).map(([date, value]) => ({ date, value })),
    clicksChart: Object.entries(clicksByDay).map(([date, value]) => ({ date, value }))
  };
}

export async function getAllHotels(): Promise<Hotel[]> {
  const [flowstayHotels, rawLocalHotels] = await Promise.all([
    fetchFlowStayAllHotels(),
    (async (): Promise<Hotel[]> => {
      if (isSupabaseConfigured) {
        try {
          return await getSupabaseAllHotels();
        } catch {
          return getDb().hotels;
        }
      }
      return getDb().hotels;
    })(),
  ]);

  // Filter out the legacy duplicate mock record 'hotel-1784206393534' (fake The Par Phuket)
  const localHotels = rawLocalHotels.filter(
    (h) => h.id !== 'hotel-1784206393534'
  );

  if (flowstayHotels.length === 0) {
    return localHotels;
  }

  // Merge FlowStay hotels first, deduplicating by exact slug, normalized slug (ignoring hyphens), and normalized name
  const seenSlugs = new Set<string>();
  const seenNormalizedSlugs = new Set<string>();
  const seenNames = new Set<string>();
  const merged: Hotel[] = [];

  const registerHotel = (h: Hotel) => {
    const slugLower = (h.slug || '').trim().toLowerCase();
    const normSlug = slugLower.replace(/[^a-z0-9]/g, '');
    const normName = (h.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (slugLower) seenSlugs.add(slugLower);
    if (normSlug) seenNormalizedSlugs.add(normSlug);
    if (normName) seenNames.add(normName);
    merged.push(h);
  };

  const isDuplicateHotel = (h: Hotel): boolean => {
    const slugLower = (h.slug || '').trim().toLowerCase();
    const normSlug = slugLower.replace(/[^a-z0-9]/g, '');
    const normName = (h.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return (
      (!!slugLower && seenSlugs.has(slugLower)) ||
      (!!normSlug && seenNormalizedSlugs.has(normSlug)) ||
      (!!normName && seenNames.has(normName))
    );
  };

  for (const h of flowstayHotels) {
    if (!isDuplicateHotel(h)) {
      registerHotel(h);
    }
  }
  for (const h of localHotels) {
    if (!isDuplicateHotel(h)) {
      registerHotel(h);
    }
  }
  return merged;
}

// -----------------------------------------------------------------------------
// NEW MUTATION HELPER FUNCTIONS FOR DUAL-DATABASE SYNC
// -----------------------------------------------------------------------------

export async function getAllPromotions(hotelId: string): Promise<Promotion[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);
  const flowstayPromos = Array.isArray(flowstayBundle?.promotions)
    ? flowstayBundle!.promotions
    : [];
  const hidden = await getCmsHiddenItems(hotelId, flowstayBundle?.hotel);
  const hiddenSet = new Set(hidden.promotions.map((k) => k.toLowerCase()));

  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const targetUuid = await resolveSupabaseHotelUuid(
        hotelId,
        flowstayBundle?.hotel,
        false
      );
      const sbPromos = await getSupabaseAllPromotions(
        hotelId,
        flowstayBundle?.hotel
      );

      if (flowstayPromos.length > 0) {
        const consumedSbIds = new Set<string>();
        const mergedPromos: Promotion[] = [];

        for (const fp of flowstayPromos) {
          const normTitle = (fp.title || '').trim().toLowerCase();
          const detId = targetUuid
            ? deterministicEntityUuid(`${targetUuid}:promo:${fp.id}`)
            : '';

          if (
            hiddenSet.has(`id:${String(fp.id).toLowerCase()}`) ||
            (detId && hiddenSet.has(`id:${detId.toLowerCase()}`)) ||
            (normTitle && hiddenSet.has(`title:${normTitle}`))
          ) {
            // Also mark any matching Supabase rows consumed so they don't reappear below
            for (const sp of sbPromos || []) {
              if (
                sp.id === fp.id ||
                (detId && sp.id === detId) ||
                (normTitle && (sp.title || '').trim().toLowerCase() === normTitle)
              ) {
                consumedSbIds.add(sp.id);
              }
            }
            continue;
          }

          const matchingSb = (sbPromos || []).filter(
            (sp) =>
              sp.id === fp.id ||
              (detId && sp.id === detId) ||
              (normTitle && (sp.title || '').trim().toLowerCase() === normTitle)
          );

          if (matchingSb.length > 0) {
            for (const m of matchingSb) consumedSbIds.add(m.id);
            // Replace FlowStay promo in-place with user's customized Supabase version (no duplicates!)
            mergedPromos.push(matchingSb[0]);
          } else {
            mergedPromos.push(fp);
          }
        }

        // Deduplicate & append any custom CMS-created promotions not in FlowStay
        const seenCustomTitles = new Set<string>();
        for (const sp of sbPromos || []) {
          if (consumedSbIds.has(sp.id)) continue;
          const normTitle = (sp.title || '').trim().toLowerCase();
          if (
            hiddenSet.has(`id:${sp.id.toLowerCase()}`) ||
            (normTitle && hiddenSet.has(`title:${normTitle}`)) ||
            (normTitle && seenCustomTitles.has(normTitle))
          ) {
            continue;
          }
          if (normTitle) seenCustomTitles.add(normTitle);
          consumedSbIds.add(sp.id);
          mergedPromos.push(sp);
        }

        return mergedPromos;
      }

      if (sbPromos && sbPromos.length > 0) {
        const seenTitles = new Set<string>();
        return sbPromos.filter((sp) => {
          const normTitle = (sp.title || '').trim().toLowerCase();
          if (
            hiddenSet.has(`id:${sp.id.toLowerCase()}`) ||
            (normTitle && hiddenSet.has(`title:${normTitle}`)) ||
            (normTitle && seenTitles.has(normTitle))
          ) {
            return false;
          }
          if (normTitle) seenTitles.add(normTitle);
          return true;
        });
      }
    } catch (e) {
      console.error('getAllPromotions Supabase error:', e);
    }
  }

  if (flowstayPromos.length > 0) {
    return flowstayPromos.filter((fp) => {
      const normTitle = (fp.title || '').trim().toLowerCase();
      return (
        !hiddenSet.has(`id:${String(fp.id).toLowerCase()}`) &&
        !(normTitle && hiddenSet.has(`title:${normTitle}`))
      );
    });
  }

  const db = getDb();
  return db.promotions.filter(p => p.hotel_id === hotelId);
}

export async function saveHeroSlides(hotelId: string, slides: HeroSlide[]): Promise<void> {
  const currentHotel = await getHotelBySlug(hotelId);
  if (isSupabaseConfigured) {
    await saveSupabaseHeroSlides(hotelId, slides, currentHotel);
    clearFlowStayCache(hotelId);
    return;
  }
  const db = getDb();
  db.hero_slides = [
    ...db.hero_slides.filter(s => s.hotel_id !== hotelId),
    ...slides.map((s, idx) => ({ ...s, hotel_id: hotelId, sort_order: idx }))
  ];
  saveDb(db);
  clearFlowStayCache(hotelId);
}

export async function saveRoom(hotelId: string, roomData: any): Promise<Room> {
  const currentHotel = await getHotelBySlug(hotelId);
  const normName = String(roomData.name || '').trim().toLowerCase();
  const unhideKeys = [
    ...(roomData.id ? [`id:${String(roomData.id).toLowerCase()}`] : []),
    ...(normName ? [`title:${normName}`] : []),
  ];
  if (unhideKeys.length > 0) {
    await updateCmsHiddenItems(hotelId, 'rooms', 'unhide', unhideKeys, currentHotel);
  }

  if (isSupabaseConfigured) {
    const saved = await saveSupabaseRoom(hotelId, roomData, currentHotel);
    clearFlowStayCache(hotelId);
    return saved;
  }
  const db = getDb();
  const existingIndex = db.rooms.findIndex(r => r.id === roomData.id);
  const room = {
    ...roomData,
    hotel_id: hotelId,
    sort_order: roomData.sort_order || 0
  };
  if (existingIndex !== -1) {
    db.rooms[existingIndex] = room;
  } else {
    if (!room.id) {
      room.id = `room-${Date.now()}`;
    }
    db.rooms.push(room);
  }
  saveDb(db);
  return room;
}

export async function deleteRoom(
  roomId: string,
  hotelId?: string,
  roomName?: string
): Promise<void> {
  const currentHotel = hotelId ? await getHotelBySlug(hotelId) : null;
  if (hotelId) {
    const hideKeys = [
      `id:${String(roomId).toLowerCase()}`,
      ...(roomName?.trim() ? [`title:${roomName.trim().toLowerCase()}`] : []),
    ];
    await updateCmsHiddenItems(hotelId, 'rooms', 'hide', hideKeys, currentHotel);
  }
  if (isSupabaseConfigured) {
    await deleteSupabaseRoom(roomId, hotelId, roomName, currentHotel);
    if (hotelId) clearFlowStayCache(hotelId);
    return;
  }
  const db = getDb();
  db.rooms = db.rooms.filter(r => r.id !== roomId);
  saveDb(db);
}

export async function savePromotion(hotelId: string, promoData: any): Promise<Promotion> {
  const currentHotel = await getHotelBySlug(hotelId);
  const normTitle = String(promoData.title || '').trim().toLowerCase();
  const unhideKeys = [
    ...(promoData.id ? [`id:${String(promoData.id).toLowerCase()}`] : []),
    ...(normTitle ? [`title:${normTitle}`] : []),
  ];
  if (unhideKeys.length > 0) {
    await updateCmsHiddenItems(
      hotelId,
      'promotions',
      'unhide',
      unhideKeys,
      currentHotel
    );
  }

  if (isSupabaseConfigured) {
    const saved = await saveSupabasePromotion(hotelId, promoData, currentHotel);
    clearFlowStayCache(hotelId);
    return saved;
  }
  const db = getDb();
  const existingIndex = db.promotions.findIndex(p => p.id === promoData.id);
  const promo = {
    ...promoData,
    hotel_id: hotelId
  };
  if (existingIndex !== -1) {
    db.promotions[existingIndex] = promo;
  } else {
    if (!promo.id) {
      promo.id = `promo-${Date.now()}`;
    }
    db.promotions.push(promo);
  }
  saveDb(db);
  return promo;
}

export async function deletePromotion(
  promoId: string,
  hotelId?: string,
  promoTitle?: string
): Promise<void> {
  const currentHotel = hotelId ? await getHotelBySlug(hotelId) : null;
  if (hotelId) {
    const hideKeys = [
      `id:${String(promoId).toLowerCase()}`,
      ...(promoTitle?.trim() ? [`title:${promoTitle.trim().toLowerCase()}`] : []),
    ];
    await updateCmsHiddenItems(
      hotelId,
      'promotions',
      'hide',
      hideKeys,
      currentHotel
    );
  }
  if (isSupabaseConfigured) {
    await deleteSupabasePromotion(promoId, hotelId, promoTitle, currentHotel);
    if (hotelId) clearFlowStayCache(hotelId);
    return;
  }
  const db = getDb();
  db.promotions = db.promotions.filter(p => p.id !== promoId);
  saveDb(db);
}

export async function restoreHiddenPromotions(hotelId: string): Promise<void> {
  const currentHotel = await getHotelBySlug(hotelId);
  await updateCmsHiddenItems(hotelId, 'promotions', 'clear', [], currentHotel);
  clearFlowStayCache(hotelId);
}

export async function restoreHiddenRooms(hotelId: string): Promise<void> {
  const currentHotel = await getHotelBySlug(hotelId);
  await updateCmsHiddenItems(hotelId, 'rooms', 'clear', [], currentHotel);
  clearFlowStayCache(hotelId);
}

export async function updateHomepageLayout(hotelId: string, layout: string[]): Promise<void> {
  const currentHotel = await getHotelBySlug(hotelId);
  if (isSupabaseConfigured) {
    await updateSupabaseHomepageLayout(hotelId, layout, currentHotel);
    clearFlowStayCache(hotelId);
    return;
  }
  const db = getDb();
  const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const targetSlug = norm(currentHotel?.slug || hotelId);
  const idx = db.hotels.findIndex(
    (h) => h.id === hotelId || (targetSlug && norm(h.slug) === targetSlug)
  );
  if (idx !== -1) {
    db.hotels[idx].homepage_layout = layout;
  } else if (currentHotel) {
    db.hotels.push({ ...currentHotel, homepage_layout: layout });
  } else {
    throw new Error('Hotel not found');
  }
  saveDb(db);
  clearFlowStayCache(hotelId);
}

export async function registerNewHotel(hotelName: string, slug: string, email: string): Promise<string> {
  if (isSupabaseConfigured) {
    return registerSupabaseNewHotel(hotelName, slug, email);
  }
  const db = getDb();
  if (db.hotels.some(h => h.slug.toLowerCase() === slug.toLowerCase())) {
    throw new Error('This subdomain slug is already registered. Please choose another.');
  }
  const newHotelId = `hotel-${Date.now()}`;
  const newHotelObj = {
    id: newHotelId,
    name: hotelName,
    slug: slug || 'new-hotel',
    custom_domain: null,
    status: 'active' as const,
    logo_url: null,
    favicon_url: null,
    email: email,
    phone: '+1 (555) 000-0000',
    address: '123 Paradise Boulevard',
    google_map_url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d100000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTPCsDAwJzAwLjAiTiAwwrAwMCcwMC4wIkU!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus',
    social_links: { facebook: '', instagram: '', whatsapp: '', twitter: '' },
    theme: {
      primary_color: '#0f172a',
      secondary_color: '#475569',
      accent_color: '#c5a880',
      background_color: '#ffffff',
      text_color: '#0f172a',
      button_style: 'rounded' as const,
      border_radius: '8px',
      font_family: 'Inter',
      dark_mode: false,
      header_layout: 'minimal' as const,
      footer_layout: 'simple' as const,
      animation_style: 'fade' as const
    },
    homepage_layout: ['hero', 'about', 'rooms', 'contact']
  };
  db.hotels.push(newHotelObj);
  db.hero_slides.push({
    id: `slide-${Date.now()}`,
    hotel_id: newHotelId,
    image_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80',
    headline: `Welcome to ${hotelName}`,
    subheadline: 'Bespoke Experience',
    button_text: 'Book Stay',
    button_link: '#booking',
    overlay_color: '#000000',
    overlay_opacity: 0.4,
    sort_order: 0
  });
  db.rooms.push({
    id: `room-${Date.now()}`,
    hotel_id: newHotelId,
    name: 'Deluxe Ocean Room',
    description: 'A spacious and beautifully designed suite featuring high-end fixtures and direct ocean views.',
    gallery: ['https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80'],
    amenities: ['Free Wi-Fi', 'Air Conditioning', 'Ocean View'],
    max_guests: 2,
    room_size: 40,
    bed_type: 'King Bed',
    price: 450,
    sort_order: 0
  });
  db.homepage_sections.push({
    id: `sec-${Date.now()}`,
    hotel_id: newHotelId,
    section_type: 'about',
    content: {
      title: `A New Vision of Hospitality`,
      subtitle: `Welcome to ${hotelName}`,
      description: `We invite you to experience a new standard of personalized service and refined luxury. Nestled in a prime destination, our hotel offers an unforgettable escape tailored to your comfort.`,
      badge: 'Bespoke Retreat',
      features: [
        { title: 'Personalized Service', desc: 'Our team anticipates your every requirement.' },
        { title: 'Curated Gastronomy', desc: 'Exceptional dining options crafted by our culinary team.' }
      ]
    },
    is_enabled: true,
    sort_order: 1
  });
  saveDb(db);
  return newHotelId;
}

export async function deleteHotel(hotelId: string): Promise<void> {
  if (isSupabaseConfigured) {
    return deleteSupabaseHotel(hotelId);
  }
  const db = getDb();
  db.hotels = db.hotels.filter(h => h.id !== hotelId);
  db.hero_slides = db.hero_slides.filter(s => s.hotel_id !== hotelId);
  db.homepage_sections = db.homepage_sections.filter(s => s.hotel_id !== hotelId);
  db.rooms = db.rooms.filter(r => r.hotel_id !== hotelId);
  db.promotions = db.promotions.filter(p => p.hotel_id !== hotelId);
  db.gallery_photos = db.gallery_photos.filter(g => g.hotel_id !== hotelId);
  db.blog_posts = db.blog_posts.filter(b => b.hotel_id !== hotelId);
  db.contact_messages = db.contact_messages.filter(m => m.hotel_id !== hotelId);
  db.media_library = (db.media_library || []).filter((m: any) => m.hotel_id !== hotelId);
  db.analytics_events = db.analytics_events.filter(e => e.hotel_id !== hotelId);
  saveDb(db);
}

export async function getMediaItems(hotelId: string): Promise<any[]> {
  const flowstayBundle = await fetchFlowStayWebsiteBundle(hotelId);
  const flowstayMedia = Array.isArray(flowstayBundle?.media)
    ? flowstayBundle!.media
    : [];

  if (isSupabaseConfigured && hotelId !== 'hotel-1784206393534') {
    try {
      const supabaseItems = await getSupabaseMediaItems(
        hotelId,
        flowstayBundle?.hotel
      );
      if (supabaseItems && supabaseItems.length > 0) {
        if (flowstayMedia.length === 0) return supabaseItems;
        const seenUrls = new Set(supabaseItems.map((item: any) => item.url));
        return [
          ...supabaseItems,
          ...flowstayMedia.filter((item: any) => !seenUrls.has(item.url)),
        ];
      }
    } catch (e) {
      console.error('getMediaItems Supabase error:', e);
    }
  }

  if (flowstayMedia.length > 0) {
    return flowstayMedia;
  }

  requirePersistentMediaStorage();
  const db = getDb();
  const list = db.media_library || [];
  return list
    .filter((item: any) => item.hotel_id === hotelId)
    .sort((a: any, b: any) => {
      const aOrder = a.sort_order !== undefined ? a.sort_order : 999999;
      const bOrder = b.sort_order !== undefined ? b.sort_order : 999999;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    })
    .map((item: any) => ({
      id: item.id,
      name: item.file_name || item.name,
      url: item.file_path || item.url,
      category: item.folder || item.category,
      size: item.file_size ? `${Math.round(item.file_size / 1024)} KB` : (item.size || '100 KB'),
      dimensions: item.dimensions || 'Dynamic',
      altText: item.alt_text || '',
      dateAdded: item.created_at ? item.created_at.split('T')[0] : new Date().toISOString().split('T')[0]
    }));
}

export async function saveMediaItem(hotelId: string, data: any): Promise<any> {
  if (isSupabaseConfigured) {
    const currentHotel = await getHotelBySlug(hotelId);
    const saved = await saveSupabaseMediaItem(hotelId, data, currentHotel);
    clearFlowStayCache(hotelId);
    return saved;
  }
  requirePersistentMediaStorage();
  const db = getDb();
  if (!db.media_library) db.media_library = [];
  
  let sizeInBytes = 102400;
  if (typeof data.size === 'string') {
    const num = parseInt(data.size.replace(/[^0-9]/g, ''));
    if (!isNaN(num)) {
      sizeInBytes = num * 1024;
    }
  } else if (typeof data.sizeInBytes === 'number') {
    sizeInBytes = data.sizeInBytes;
  }

  // Shift all existing sort_orders up by 1 to make space for the new image at order 0
  db.media_library = db.media_library.map((item: any) => {
    if (item.hotel_id === hotelId && item.sort_order !== undefined) {
      return { ...item, sort_order: item.sort_order + 1 };
    }
    return item;
  });

  const newItem: MediaItem = {
    id: `media-${Date.now()}`,
    hotel_id: hotelId,
    file_name: data.name,
    file_path: data.url,
    file_size: sizeInBytes,
    mime_type: 'image/webp',
    folder: data.category || 'General',
    alt_text: data.altText || '',
    sort_order: 0,
    created_at: new Date().toISOString()
  };
  db.media_library.push(newItem);
  saveDb(db);
  return newItem;
}

export async function updateMediaItemCategory(mediaId: string, category: string): Promise<void> {
  if (isSupabaseConfigured) {
    return updateSupabaseMediaItemCategory(mediaId, category);
  }
  const db = getDb();
  if (!db.media_library) return;
  db.media_library = db.media_library.map((item: any) => {
    if (item.id === mediaId) {
      if ('folder' in item) {
        return { ...item, folder: category };
      } else {
        return { ...item, category: category };
      }
    }
    return item;
  });
  saveDb(db);
}

export async function deleteMediaItem(mediaId: string): Promise<void> {
  if (isSupabaseConfigured) {
    return deleteSupabaseMediaItem(mediaId);
  }
  const db = getDb();
  if (!db.media_library) return;
  db.media_library = db.media_library.filter((item: MediaItem) => item.id !== mediaId);
  saveDb(db);
}

export async function saveMediaOrder(ids: string[]): Promise<void> {
  if (isSupabaseConfigured) {
    await saveSupabaseMediaOrder(ids);
    return;
  }

  const db = getDb();
  if (!db.media_library) return;
  db.media_library = db.media_library.map((item: any) => {
    const idx = ids.indexOf(item.id);
    if (idx !== -1) {
      return { ...item, sort_order: idx };
    }
    return item;
  });
  saveDb(db);
}

// -----------------------------------------------------------------------------
// USER MANAGEMENT DAL METHODS
// -----------------------------------------------------------------------------

export async function getUsers(): Promise<UserAccount[]> {
  const db = getDb();
  if (!db.users || db.users.length === 0) {
    db.users = getInitialUsers();
    saveDb(db);
  }
  return db.users;
}

export async function authenticateUser(email: string, pass: string): Promise<UserAccount | null> {
  const users = await getUsers();
  const normalizedEmail = email.trim().toLowerCase();
  
  const user = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === pass
  );

  return user || null;
}

export async function createUser(userData: {
  email: string;
  password: string;
  name: string;
  role: 'super_admin' | 'hotel_admin';
  hotel_id: string | null;
}): Promise<UserAccount> {
  const db = getDb();
  if (!db.users) {
    db.users = getInitialUsers();
  }

  const newUser: UserAccount = {
    id: `user-${Date.now()}`,
    email: userData.email.trim().toLowerCase(),
    password: userData.password,
    name: userData.name || userData.email.split('@')[0],
    role: userData.role,
    hotel_id: userData.hotel_id,
    created_at: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDb(db);
  return newUser;
}

export async function deleteUser(userId: string): Promise<boolean> {
  const db = getDb();
  if (!db.users) return false;

  db.users = db.users.filter((u) => u.id !== userId);
  saveDb(db);
  return true;
}
