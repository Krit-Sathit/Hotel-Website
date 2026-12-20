'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Calendar, Users, Home, Tag, ArrowRight } from 'lucide-react';
import { isHostelProperty } from '@/lib/booking-engine';
import { useHotelLocale } from '@/components/hotel-locale-provider';
import { trackGoogleTagEvent } from '@/lib/analytics/google-tag';

interface BookingWidgetProps {
  hotelId: string;
  hotelName: string;
  bookingUrl: string;
  variant?: 'inline' | 'sticky-header' | 'sticky-bottom';
}

export default function BookingWidget({ hotelId, hotelName, bookingUrl, variant = 'inline' }: BookingWidgetProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, ui } = useHotelLocale();

  // Initialize dates: tomorrow and day after tomorrow
  const getFormattedDate = (daysAhead = 0) => {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const defaultAdults = isHostelProperty(hotelName, hotelId, bookingUrl) ? '1' : '2';
  const identityText = `${hotelName} ${hotelId} ${bookingUrl}`;
  const isWhiteCurve = /white\s*curve|whitecurve|791078/i.test(identityText);
  const isVilla = isWhiteCurve || /villa|วิลล่า/i.test(identityText);
  const maxAdultChoices = isWhiteCurve ? 26 : isVilla ? 15 : 10;
  const adultNumbers = React.useMemo(
    () => Array.from({ length: maxAdultChoices }, (_, i) => i + 1),
    [maxAdultChoices]
  );
  const childNumbers = React.useMemo(
    () => Array.from({ length: isVilla ? 9 : 5 }, (_, i) => i),
    [isVilla]
  );
  const formatAdultOptionLabel = (n: number) => {
    if (isWhiteCurve) {
      if (n <= 10) {
        return locale === 'th' ? `${n} ท่าน • 1 ยูนิต` : `${n} Guest${n > 1 ? 's' : ''} • 1 Unit`;
      }
      if (n <= 13) {
        const extra = n - 10;
        return locale === 'th'
          ? `${n} ท่าน • 1 ยูนิต (+เสริม ${extra} เตียง)`
          : `${n} Guests • 1 Unit (+${extra} Extra Bed${extra > 1 ? 's' : ''})`;
      }
      if (n <= 20) {
        return locale === 'th' ? `${n} ท่าน • 2 ยูนิต` : `${n} Guests • 2 Units`;
      }
      const extra = n - 20;
      return locale === 'th'
        ? `${n} ท่าน • 2 ยูนิต (+เสริม ${extra} เตียง)`
        : `${n} Guests • 2 Units (+${extra} Extra Bed${extra > 1 ? 's' : ''})`;
    }
    return locale === 'th' ? `ผู้ใหญ่ ${n} ท่าน` : `${n} Adult${n > 1 ? 's' : ''}`;
  };
  const [checkIn, setCheckIn] = useState(getFormattedDate(1));
  const [checkOut, setCheckOut] = useState(getFormattedDate(2));
  const [adults, setAdults] = useState(defaultAdults);
  const [children, setChildren] = useState('0');
  const [rooms, setRooms] = useState('1');
  const [promoCode, setPromoCode] = useState('');
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);

  useEffect(() => {
    setAdults(defaultAdults);
  }, [defaultAdults]);

  // Format ISO date (YYYY-MM-DD) into DD/MM/YY display format
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    const shortYear = year.slice(-2);
    return `${day}/${month}/${shortYear}`;
  };

  const getNextDay = (dateValue: string) => {
    const date = new Date(`${dateValue}T00:00:00`);
    date.setDate(date.getDate() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleCheckInChange = (dateValue: string) => {
    setCheckIn(dateValue);
    // A stay must always be at least one night.
    setCheckOut(getNextDay(dateValue));
  };

  const handleBookNow = (e: React.FormEvent) => {
    e.preventDefault();

    trackGoogleTagEvent('book_now_click', {
      check_in: checkIn,
      check_out: checkOut,
      adults: Number(adults) || 2,
      page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
    });

    // Log a booking click event locally for our CMS analytics before redirecting
    try {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelId,
          eventType: 'booking_click',
          pagePath: window.location.pathname,
        }),
      });
    } catch (err) {
      console.error('Failed to log analytics event:', err);
    }

    // Navigate to the native in-site booking engine on the hotel's own domain (no redirect to flowstay.live)
    const params = new URLSearchParams();
    params.set('checkIn', checkIn);
    params.set('checkOut', checkOut);
    params.set('adults', adults);
    params.set('children', children);
    if (isWhiteCurve && Number(adults) > 13) {
      params.set('rooms', '2');
    }
    if (promoCode.trim()) {
      params.set('promoCode', promoCode.trim());
    }

    let basePath = '/book';
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/sites/')) {
      const tenantSeg = window.location.pathname.split('/')[2];
      if (tenantSeg) {
        basePath = `/sites/${tenantSeg}/book`;
      }
    } else if (bookingUrl && bookingUrl.startsWith('/')) {
      basePath = bookingUrl;
    }

    router.push(`${basePath}?${params.toString()}`);
    setIsMobileModalOpen(false);
  };

  // Hide sticky header/bottom bar when already on the booking or confirmation page
  if (
    (variant === 'sticky-header' || variant === 'sticky-bottom') &&
    (pathname?.endsWith('/book') || pathname?.includes('/booking/'))
  ) {
    return null;
  }

  const openDatePicker = (e: React.MouseEvent<HTMLInputElement>) => {
    try {
      if (typeof e.currentTarget.showPicker === 'function') {
        e.currentTarget.showPicker();
      }
    } catch {
      // Fallback for browsers that do not support showPicker()
    }
  };

  // ---------------------------------------------------------------------------
  // 1. STICKY HEADER VARIANT (Desktop horizontal strip)
  // ---------------------------------------------------------------------------
  if (variant === 'sticky-header') {
    return (
      <div
        className="hidden lg:block w-full bg-white/95 backdrop-blur-md border-b border-slate-200/70 py-3 shadow-sm transition-all duration-300"
        style={{ backgroundColor: 'var(--background-color, #ffffff)' }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <form onSubmit={handleBookNow} className="flex items-center justify-between gap-4 text-xs">
            {/* Logo/Name indicator */}
            <div className="flex-shrink-0 mr-2">
              <span className="font-semibold text-slate-800 tracking-wider uppercase text-[10px]">
                {locale === 'th' ? `จอง ${hotelName}` : `Book ${hotelName}`}
              </span>
            </div>

            {/* Check-In */}
            <div className="relative flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded px-2.5 py-1.5 flex-1 hover:border-accent/60 transition-colors cursor-pointer group">
              <Calendar className="w-3.5 h-3.5 text-accent flex-shrink-0" />
              <div className="flex flex-col text-left flex-1 min-w-0">
                <span className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">{ui.bookingForm.checkIn}</span>
                <span className="font-semibold text-slate-700 text-xs truncate">
                  {formatDateDisplay(checkIn)}
                </span>
              </div>
              <input
                type="date"
                value={checkIn}
                onClick={openDatePicker}
                onChange={(e) => handleCheckInChange(e.target.value)}
                min={getFormattedDate(0)}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                required
              />
            </div>

            {/* Check-Out */}
            <div className="relative flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded px-2.5 py-1.5 flex-1 hover:border-accent/60 transition-colors cursor-pointer group">
              <Calendar className="w-3.5 h-3.5 text-accent flex-shrink-0" />
              <div className="flex flex-col text-left flex-1 min-w-0">
                <span className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">{ui.bookingForm.checkOut}</span>
                <span className="font-semibold text-slate-700 text-xs truncate">
                  {formatDateDisplay(checkOut)}
                </span>
              </div>
              <input
                type="date"
                value={checkOut}
                onClick={openDatePicker}
                onChange={(e) => setCheckOut(e.target.value)}
                min={getNextDay(checkIn || getFormattedDate(0))}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                required
              />
            </div>

            {/* Guests */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded px-2 py-1.5">
              <Users className="w-3.5 h-3.5 text-accent" />
              <div className="flex flex-col text-left">
                <span className="text-[9px] text-slate-400 font-medium uppercase">{ui.bookingForm.guests}</span>
                <div className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                  <select value={adults} onChange={(e) => setAdults(e.target.value)} className="bg-transparent border-none outline-none cursor-pointer">
                    {adultNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{locale === 'th' ? `${n} ผู้ใหญ่` : `${n} Ad`}</option>)}
                  </select>
                  <span className="text-slate-300">/</span>
                  <select value={children} onChange={(e) => setChildren(e.target.value)} className="bg-transparent border-none outline-none cursor-pointer">
                    {childNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{locale === 'th' ? `${n} เด็ก` : `${n} Ch`}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Promo Code */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded px-2 py-1.5 w-24">
              <Tag className="w-3.5 h-3.5 text-accent" />
              <div className="flex flex-col text-left">
                <span className="text-[9px] text-slate-400 font-medium uppercase">{ui.bookingForm.promoCode}</span>
                <input
                  type="text"
                  placeholder={ui.bookingForm.codePlaceholder}
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="bg-transparent border-none outline-none font-medium text-slate-700 dark:text-slate-300 placeholder-slate-400 w-full uppercase"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="bg-primary text-white hover:opacity-90 transition-opacity font-medium px-5 py-2.5 rounded-hotel tracking-wider uppercase text-[10px] flex items-center gap-1.5 shadow-sm"
            >
              {ui.cta.bookNow}
              <ArrowRight className="w-3 h-3" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. STICKY BOTTOM VARIANT (Mobile floating quick bar)
  // ---------------------------------------------------------------------------
  if (variant === 'sticky-bottom') {
    return (
      <>
        {/* Floating trigger bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-950/95 border-t border-slate-200/80 dark:border-slate-800/80 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] flex items-center justify-between gap-4">
          <div className="text-left">
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{hotelName}</p>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{ui.badges.guaranteedBestRates}</p>
          </div>
          <button
            onClick={() => setIsMobileModalOpen(true)}
            className="bg-primary text-white font-semibold text-xs px-6 py-3 rounded-hotel uppercase tracking-wider shadow-sm flex items-center gap-2"
          >
            {ui.cta.bookNow}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Full-screen Mobile Booking Sheet */}
        {isMobileModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center animate-fade-in">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-2xl p-6 shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{ui.bookingForm.checkAvailability}</h3>
                  <p className="text-xs text-slate-500">{hotelName}</p>
                </div>
                <button
                  onClick={() => setIsMobileModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-medium px-2 py-1"
                >
                  {locale === 'th' ? 'ปิด' : 'Close'}
                </button>
              </div>

              <form onSubmit={handleBookNow} className="space-y-4">
                {/* Check In & Out */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative flex flex-col text-left bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded p-3 hover:border-accent/60 transition-colors cursor-pointer">
                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1">{ui.bookingForm.checkIn}</label>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                        {formatDateDisplay(checkIn)}
                      </span>
                      <Calendar className="w-4 h-4 text-accent" />
                    </div>
                    <input
                      type="date"
                      value={checkIn}
                      onClick={openDatePicker}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      min={getFormattedDate(0)}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                      required
                    />
                  </div>
                  <div className="relative flex flex-col text-left bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded p-3 hover:border-accent/60 transition-colors cursor-pointer">
                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1">{ui.bookingForm.checkOut}</label>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                        {formatDateDisplay(checkOut)}
                      </span>
                      <Calendar className="w-4 h-4 text-accent" />
                    </div>
                    <input
                      type="date"
                      value={checkOut}
                      onClick={openDatePicker}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={getNextDay(checkIn || getFormattedDate(0))}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                      required
                    />
                  </div>
                </div>

                {/* Guests */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col text-left bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded p-3">
                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1">{locale === 'th' ? 'ผู้ใหญ่' : 'Adults'}</label>
                    <select
                      value={adults}
                      onChange={(e) => setAdults(e.target.value)}
                      className="bg-transparent border-none outline-none font-semibold text-slate-850 dark:text-slate-150 text-sm cursor-pointer"
                    >
                      {adultNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{formatAdultOptionLabel(n)}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col text-left bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded p-3">
                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1">{locale === 'th' ? 'เด็ก' : 'Children'}</label>
                    <select
                      value={children}
                      onChange={(e) => setChildren(e.target.value)}
                      className="bg-transparent border-none outline-none font-semibold text-slate-850 dark:text-slate-150 text-sm cursor-pointer"
                    >
                      {childNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{locale === 'th' ? `เด็ก ${n} ท่าน` : `${n} Children`}</option>)}
                    </select>
                  </div>
                </div>

                {/* Promo */}
                <div className="flex flex-col text-left bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded p-3">
                  <label className="text-[10px] text-slate-400 uppercase font-bold mb-1">{ui.bookingForm.promoCode}</label>
                  <input
                    type="text"
                    placeholder={ui.bookingForm.optional}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="bg-transparent border-none outline-none font-semibold text-slate-800 dark:text-slate-200 text-sm w-full uppercase"
                  />
                </div>

                {/* Book Button */}
                <button
                  type="submit"
                  className="w-full bg-primary text-white font-bold py-4 rounded-hotel uppercase tracking-widest text-xs mt-4 shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                >
                  {ui.bookingForm.searchAvailableRooms}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // 3. INLINE VARIANT (Default: spacious card for hero/homepage/pages)
  // ---------------------------------------------------------------------------
  return (
    <div className="w-full bg-white dark:bg-slate-950 rounded-hotel shadow-xl border border-slate-100 dark:border-slate-900 p-6 lg:p-8 transition-all duration-300">
      <form onSubmit={handleBookNow} className="space-y-6">
        <div className="text-center lg:text-left border-b border-slate-100 dark:border-slate-900 pb-4">
          <h3 className="text-lg font-semibold tracking-wide text-slate-800 dark:text-slate-100 font-hotel">
            {ui.bookingForm.checkAvailability}
          </h3>
          <p className="text-xs text-slate-400">{ui.badges.bestRateGuaranteed}</p>
        </div>

        {/* Date Selection Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Check In */}
          <div className="relative flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 rounded px-4 py-3 focus-within:border-accent hover:border-accent/60 transition-colors cursor-pointer">
            <Calendar className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex flex-col text-left flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{ui.bookingForm.checkIn}</span>
              <span className="font-semibold text-slate-750 dark:text-slate-200 text-sm">
                {formatDateDisplay(checkIn)}
              </span>
            </div>
            <input
              type="date"
              value={checkIn}
              onClick={openDatePicker}
              onChange={(e) => handleCheckInChange(e.target.value)}
              min={getFormattedDate(0)}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
              required
            />
          </div>

          {/* Check Out */}
          <div className="relative flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 rounded px-4 py-3 focus-within:border-accent hover:border-accent/60 transition-colors cursor-pointer">
            <Calendar className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex flex-col text-left flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{ui.bookingForm.checkOut}</span>
              <span className="font-semibold text-slate-750 dark:text-slate-200 text-sm">
                {formatDateDisplay(checkOut)}
              </span>
            </div>
            <input
              type="date"
              value={checkOut}
              onClick={openDatePicker}
              onChange={(e) => setCheckOut(e.target.value)}
              min={getNextDay(checkIn || getFormattedDate(0))}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
              required
            />
          </div>
        </div>

        {/* Guest Selection Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Adults */}
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 rounded px-4 py-3">
            <Users className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex flex-col text-left flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{locale === 'th' ? 'ผู้ใหญ่' : 'Adults'}</span>
              <select
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="bg-transparent border-none outline-none font-semibold text-slate-750 dark:text-slate-200 w-full text-sm cursor-pointer"
              >
                {adultNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{formatAdultOptionLabel(n)}</option>)}
              </select>
            </div>
          </div>

          {/* Children */}
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 rounded px-4 py-3">
            <Users className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex flex-col text-left flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{locale === 'th' ? 'เด็ก' : 'Children'}</span>
              <select
                value={children}
                onChange={(e) => setChildren(e.target.value)}
                className="bg-transparent border-none outline-none font-semibold text-slate-750 dark:text-slate-200 w-full text-sm cursor-pointer"
              >
                {childNumbers.map(n => <option key={n} value={n} className="dark:bg-slate-900">{locale === 'th' ? `เด็ก ${n} ท่าน` : `${n} Child${n !== 1 ? 'ren' : ''}`}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Promo Code & Submit Button */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Promo Code */}
          <div className="md:col-span-1 flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/80 rounded px-4 py-3 focus-within:border-accent transition-colors">
            <Tag className="w-5 h-5 text-accent flex-shrink-0" />
            <div className="flex flex-col text-left flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{ui.bookingForm.promoCode}</span>
              <input
                type="text"
                placeholder={ui.bookingForm.optional}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="bg-transparent border-none outline-none font-semibold text-slate-750 dark:text-slate-200 w-full text-sm placeholder-slate-400 uppercase"
              />
            </div>
          </div>

          {/* Book Button */}
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full bg-primary text-white hover:opacity-95 transition-opacity font-semibold py-4 px-6 rounded-hotel uppercase tracking-widest text-xs shadow-md flex items-center justify-center gap-2.5 active:scale-[0.99] transition-transform"
            >
              {ui.bookingForm.searchAvailableRooms}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
