import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import { resolveGoogleTagConfig } from '@/lib/analytics/google-tag';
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
  const googleTag = resolveGoogleTagConfig({ host: rawHost, tenantSlug });

  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="font-sans antialiased bg-slate-950 text-slate-150">
        {googleTag && (
          <>
            <script async src={googleTag.scriptSrc} />
            <script
              id={`google-tag-init-${googleTag.id}`}
              dangerouslySetInnerHTML={{
                __html: googleTag.inlineInit,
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
