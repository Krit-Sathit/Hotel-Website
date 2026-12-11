'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackGoogleTagEvent } from '@/lib/analytics/google-tag';

/**
 * Delegated Google Tag / Google Ads Conversion Tracker (mounted ONLY for tenants with an active GTM container):
 * 1. `line_click` — fires whenever a guest clicks any LINE link (`line.me/...`), including the floating green LINE button menu.
 * 2. `line_button_open` — fires when a guest opens the floating green LINE contact button at the bottom-right corner.
 * 3. `book_now_click` — fires whenever a guest clicks any "Book Now / Reserve" link leading to `/book`.
 * 4. `begin_checkout` — fires when the guest arrives on the `/book` reservation page.
 */
export default function GoogleTagTracker() {
  const pathname = usePathname();
  const lastCheckoutPathRef = useRef<string | null>(null);

  // Track arrival on `/book` (or `/sites/<tenant>/book`) as `begin_checkout`
  useEffect(() => {
    if (!pathname) return;
    const isBookPage = pathname === '/book' || /^\/sites\/[^/]+\/book\/?$/.test(pathname);
    if (isBookPage && lastCheckoutPathRef.current !== pathname) {
      lastCheckoutPathRef.current = pathname;
      trackGoogleTagEvent('begin_checkout', {
        page_path: pathname,
      });
    } else if (!isBookPage) {
      lastCheckoutPathRef.current = null;
    }
  }, [pathname]);

  // Delegated click listener for LINE links, floating LINE button, and Book Now links
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Skip elements whose form onSubmit handler already dispatches `book_now_click`
      if (target.closest('[data-gtm-handled="true"]')) {
        return;
      }

      // 1. Floating green LINE FAB toggle button
      const floatingLineTrigger = target.closest('[data-gtm-floating-line="trigger"]');
      if (floatingLineTrigger) {
        trackGoogleTagEvent('line_button_open', {
          method: 'LINE',
          page_path: window.location.pathname,
        });
        return;
      }

      // 2. Anchor link clicks (LINE chat, Phone call, or Book Now navigation)
      const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = (anchor.getAttribute('href') || '').trim();
      if (!rawHref) return;
      const lowerHref = rawHref.toLowerCase();

      // 2a. LINE click (`https://line.me/...`)
      if (lowerHref.includes('line.me/') || anchor.dataset.gtmContact === 'line') {
        trackGoogleTagEvent('line_click', {
          method: 'LINE',
          link_url: anchor.href || rawHref,
          page_path: window.location.pathname,
        });
        return;
      }

      // 2b. Phone click (`tel:...`)
      if (lowerHref.startsWith('tel:')) {
        trackGoogleTagEvent('phone_click', {
          method: 'Phone',
          link_url: rawHref,
          page_path: window.location.pathname,
        });
        return;
      }

      // 2c. Book Now link (`/book` or `/sites/<tenant>/book`)
      if (
        lowerHref === '/book' ||
        lowerHref.startsWith('/book?') ||
        /\/sites\/[^/]+\/book(?:\?|$)/.test(lowerHref)
      ) {
        trackGoogleTagEvent('book_now_click', {
          link_url: rawHref,
          link_text: (anchor.textContent || '').trim().slice(0, 60),
          page_path: window.location.pathname,
        });
      }
    };

    document.addEventListener('click', handleDocumentClick, { capture: true });
    return () => {
      document.removeEventListener('click', handleDocumentClick, { capture: true });
    };
  }, []);

  return null;
}
