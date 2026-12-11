import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import { resolveGoogleTagContainerId } from '@/lib/analytics/google-tag';
import GoogleTagTracker from '@/components/analytics/google-tag-tracker';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'FlowStay CMS - Multi-Tenant Hotel Website Platform',
  description: 'Deploy premium, high-performance hotel websites integrated directly with the FlowStay Booking Engine in seconds.',
  robots: 'index, follow',
  icons: {
    icon: '/hotel-icon.svg',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerList = await headers();
  const rawHost = headerList.get('x-forwarded-host') || headerList.get('host') || '';
  const tenantSlug = headerList.get('x-tenant-slug');
  const gtmId = resolveGoogleTagContainerId({ host: rawHost, tenantSlug });

  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="font-sans antialiased bg-slate-950 text-slate-150">
        {gtmId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`}
            />
            <script
              id={`google-tag-init-${gtmId}`}
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());`,
              }}
            />
            <GoogleTagTracker />
          </>
        )}
        {children}
      </body>
    </html>
  );
}
