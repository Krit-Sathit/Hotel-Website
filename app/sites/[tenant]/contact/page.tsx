import React from 'react';
import { notFound } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { getHotelBySlug } from '@/lib/db/mock-data';
import ContactSection from '@/components/sections/contact-section';
import LocationSection from '@/components/sections/location-section';
import PageViewTracker from '@/components/analytics/page-view-tracker';
import { resolveTenantPrefix } from '@/lib/booking-engine';
import {
  HOTEL_LOCALE_COOKIE,
  parseHotelLocale,
  localizeHotel,
  buildPublicHotelJsonLd,
} from '@/lib/i18n/hotel-locale';

interface ContactPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { tenant } = await params;
  const [rawHotel, cookieStore, headerList] = await Promise.all([
    getHotelBySlug(tenant),
    cookies(),
    headers(),
  ]);

  if (!rawHotel || rawHotel.status !== 'active') {
    notFound();
  }

  const locale = parseHotelLocale(cookieStore.get(HOTEL_LOCALE_COOKIE)?.value);
  const hotel = localizeHotel(rawHotel, locale);
  const rawHost = headerList.get('x-forwarded-host') || headerList.get('host') || '';
  const host = rawHost.split(',')[0].trim().toLowerCase();
  const tenantPrefix = resolveTenantPrefix(rawHost, tenant);
  const hotelJsonLd = buildPublicHotelJsonLd(hotel, host, tenantPrefix);

  return (
    <div className="flex flex-col w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hotelJsonLd) }}
      />
      <PageViewTracker hotelId={hotel.slug || tenant} pagePath="/contact" />
      {/* Contact form and details */}
      <ContactSection 
        hotelId={hotel.slug || tenant}
        email={hotel.email}
        phone={hotel.phone}
        address={hotel.address}
        socials={hotel.social_links}
        privacyHref={`${tenantPrefix}/privacy`}
      />
      
      {/* Interactive Map and Attractions */}
      <LocationSection 
        hotelName={hotel.name}
        address={hotel.address}
        mapUrl={hotel.google_map_url}
      />
    </div>
  );
}
