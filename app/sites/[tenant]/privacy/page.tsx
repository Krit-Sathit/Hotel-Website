import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { ShieldCheck, Lock, Mail, Phone, MapPin, ArrowLeft } from 'lucide-react';
import { getHotelBySlug } from '@/lib/db/mock-data';
import { resolveTenantPrefix } from '@/lib/booking-engine';
import {
  HOTEL_LOCALE_COOKIE,
  parseHotelLocale,
  localizeHotel,
} from '@/lib/i18n/hotel-locale';

interface PrivacyPageProps {
  params: Promise<{ tenant: string }>;
}

export async function generateMetadata({ params }: PrivacyPageProps): Promise<Metadata> {
  const { tenant } = await params;
  const hotel = await getHotelBySlug(tenant);
  if (!hotel) return {};

  return {
    title: `Privacy Policy (PDPA) | นโยบายความเป็นส่วนตัว — ${hotel.name}`,
    description: `Personal Data Protection Policy (PDPA B.E. 2562) for guests and visitors of ${hotel.name}.`,
  };
}

export default async function PrivacyPolicyPage({ params }: PrivacyPageProps) {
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
  const isTh = locale === 'th';
  const hotel = localizeHotel(rawHotel, locale);
  const rawHost = headerList.get('x-forwarded-host') || headerList.get('host') || '';
  const tenantPrefix = resolveTenantPrefix(rawHost, tenant);
  const homeHref = tenantPrefix || '/';

  return (
    <div className="min-h-screen bg-slate-50 py-12 md:py-16 px-4 sm:px-6 text-slate-800">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <Link
            href={homeHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {isTh ? 'กลับสู่หน้าแรก' : 'Back to Home'}
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-10 space-y-8 text-left">
          <div className="border-b border-slate-100 pb-6 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>
                {isTh
                  ? 'พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)'
                  : 'Thailand PDPA B.E. 2562 Compliant'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 font-hotel">
              {isTh
                ? `นโยบายคุ้มครองข้อมูลส่วนบุคคล (Privacy Policy)`
                : `Privacy Policy & Personal Data Protection Notice (PDPA)`}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {isTh
                ? `ผู้ควบคุมข้อมูลส่วนบุคคล: ${hotel.name} • อัปเดตล่าสุด: พฤศจิกายน 2569`
                : `Data Controller: ${hotel.name} • Last Updated: November 2026`}
            </p>
          </div>

          {isTh ? (
            <div className="space-y-7 text-sm leading-relaxed text-slate-700">
              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  1. ข้อมูลส่วนบุคคลที่เราเก็บรวบรวม
                </h2>
                <p>
                  <strong>{hotel.name}</strong> (&ldquo;โรงแรม&rdquo;) ให้ความสำคัญต่อการคุ้มครองข้อมูลส่วนบุคคลของท่านตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) โดยเราจะเก็บรวบรวมเฉพาะข้อมูลที่จำเป็นต่อการให้บริการ ดังนี้:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>ข้อมูลการสำรองห้องพักและการเข้าพัก:</strong> ชื่อ-นามสกุล อีเมล เบอร์โทรศัพท์ วันที่เช็คอิน-เช็คเอาท์ จำนวนผู้เข้าพัก ประเภทห้องพัก และคำขอพิเศษของท่าน
                  </li>
                  <li>
                    <strong>ข้อมูลการติดต่อสอบถาม:</strong> ชื่อ อีเมล เบอร์โทรศัพท์ และรายละเอียดข้อความที่ท่านส่งผ่านแบบฟอร์มติดต่อเรา หรือช่องทางแชทผู้ช่วยอัจฉริยะ (AI Concierge)
                  </li>
                  <li>
                    <strong>ข้อมูลการชำระเงิน:</strong> รายการชำระเงินออนไลน์ดำเนินการผ่านผู้ให้บริการรับชำระเงินที่ได้มาตรฐานความปลอดภัยสากล PCI-DSS (Stripe / PromptPay) โดยเว็บไซต์ของโรงแรมไม่ได้จัดเก็บหมายเลขบัตรเครดิตเต็มของท่านไว้บนเซิร์ฟเวอร์ของเว็บไซต์
                  </li>
                  <li>
                    <strong>ข้อมูลการใช้งานเว็บไซต์และคุกกี้พื้นฐาน:</strong> ข้อมูลการเข้าชมหน้าเว็บแบบไม่ระบุตัวตนโดยตรง และคุกกี้จำเป็นสำหรับการจดจำภาษาที่ท่านเลือกใช้งาน (<code>hotel_locale</code>)
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  2. วัตถุประสงค์ในการใช้ข้อมูลส่วนบุคคล
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>เพื่อดำเนินการสำรองห้องพัก ยืนยันการจอง จัดส่งใบยืนยันการจองทางอีเมล และเตรียมการต้อนรับเมื่อท่านเข้าพัก (ฐานสัญญา)</li>
                  <li>เพื่อติดต่อกลับ ตอบข้อซักถาม และประสานงานตามคำขอพิเศษของท่าน</li>
                  <li>เพื่อปฏิบัติตามกฎหมายที่เกี่ยวข้องกับธุรกิจโรงแรม การทะเบียนผู้เข้าพัก และกฎหมายภาษีอากร (ฐานหน้าที่ตามกฎหมาย)</li>
                  <li>เพื่อพัฒนาคุณภาพการให้บริการและความปลอดภัยของเว็บไซต์ (ฐานประโยชน์โดยชอบด้วยกฎหมาย)</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  3. การเปิดเผยหรือส่งต่อข้อมูลให้บุคคลภายนอก
                </h2>
                <p>
                  โรงแรม<strong>ไม่ขายหรือนำข้อมูลส่วนบุคคลของท่านไปใช้เพื่อการโฆษณาแก่บุคคลภายนอก</strong> เราจะส่งต่อข้อมูลเท่าที่จำเป็นให้แก่ผู้ประมวลผลข้อมูลที่ช่วยดำเนินการระบบจองและชำระเงินของโรงแรมเท่านั้น ได้แก่ ระบบบริหารจัดการการจองห้องพัก <strong>FlowStay</strong> และผู้ให้บริการชำระเงิน <strong>Stripe</strong> ภายใต้มาตรการรักษาความมั่นคงปลอดภัยที่เหมาะสม
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  4. ระยะเวลาในการเก็บรักษาข้อมูล
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>ข้อมูลการจองห้องพักและเอกสารทางบัญชี/ภาษี:</strong> เก็บรักษาไว้เป็นระยะเวลา <strong>5 ปี</strong> นับจากวันที่เช็คเอาท์ เพื่อให้เป็นไปตามกฎหมายโรงแรมและประมวลรัษฎากร
                  </li>
                  <li>
                    <strong>ข้อมูลจากแบบฟอร์มติดต่อสอบถามทั่วไป:</strong> เก็บรักษาไว้ไม่เกิน <strong>1 ปี</strong> นับจากวันที่ได้รับการติดต่อครั้งล่าสุด
                  </li>
                  <li>
                    <strong>ประวัติการสนทนากับระบบ AI Concierge:</strong> เก็บรักษาไว้ไม่เกิน <strong>90 วัน</strong> เพื่อการตรวจสอบและปรับปรุงคุณภาพการตอบคำถาม
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  5. สิทธิของเจ้าของข้อมูลส่วนบุคคลตามกฎหมาย PDPA
                </h2>
                <p>
                  ท่านมีสิทธิในการขอเข้าถึงและรับสำเนาข้อมูลส่วนบุคคล ขอแก้ไขข้อมูลให้ถูกต้องเป็นปัจจุบัน ขอให้ลบหรือทำลายข้อมูล ขอระงับการใช้ข้อมูล คัดค้านการประมวลผล หรือถอนความยินยอมได้ทุกเมื่อ โดยไม่มีค่าใช้จ่ายในการยื่นคำร้อง ทั้งนี้ โรงแรมจะพิจารณาและแจ้งผลภายใน 30 วันนับแต่วันที่ได้รับคำร้อง
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-7 text-sm leading-relaxed text-slate-700">
              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  1. Personal Data We Collect
                </h2>
                <p>
                  <strong>{hotel.name}</strong> (&ldquo;the Hotel&rdquo;) respects your privacy and protects your personal data in accordance with Thailand&apos;s Personal Data Protection Act B.E. 2562 (PDPA). We collect only the minimum personal information necessary to serve you:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Reservation &amp; Stay Information:</strong> First and last name, email address, phone number, check-in and check-out dates, guest count, selected room/rate plan, and optional special requests.
                  </li>
                  <li>
                    <strong>Direct Inquiry &amp; Concierge Data:</strong> Name, email address, phone number (optional), and inquiry message submitted through our Contact form or AI Concierge chat widget.
                  </li>
                  <li>
                    <strong>Payment Processing Data:</strong> Online card and Thai QR PromptPay payments are processed directly via PCI-DSS Level 1 certified payment processor <strong>Stripe</strong>. Full payment card numbers are never stored on this website&apos;s servers.
                  </li>
                  <li>
                    <strong>Essential Cookies &amp; Aggregate Analytics:</strong> Functional language preference cookies (<code>hotel_locale</code>) and non-identifying page-view statistics used solely to maintain site reliability.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  2. Purpose &amp; Legal Basis of Processing
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>To process, confirm, and manage your room reservation, deliver your booking confirmation email, and prepare for your arrival (Contractual Necessity).</li>
                  <li>To respond to guest inquiries, transfer arrangements, and special stay requests.</li>
                  <li>To comply with applicable Thai hospitality registration, accounting, and tax regulations (Legal Obligation).</li>
                  <li>To maintain website security, prevent fraud/abuse, and improve guest booking experience (Legitimate Interest).</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  3. Data Sharing &amp; Service Providers
                </h2>
                <p>
                  We <strong>never sell or rent your personal data</strong> to third-party marketers. Data is shared strictly on a need-to-know basis with trusted processors operating our official direct booking infrastructure — specifically the <strong>FlowStay</strong> reservation &amp; channel management system and <strong>Stripe</strong> for encrypted payment settlement.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  4. Data Retention Periods
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Reservation, Accounting &amp; Tax Records:</strong> Retained for <strong>5 years</strong> from check-out date as required under Thai hospitality and tax laws.
                  </li>
                  <li>
                    <strong>Contact Form Inquiries:</strong> Retained for up to <strong>1 year</strong> after your inquiry has been resolved.
                  </li>
                  <li>
                    <strong>AI Concierge Chat Sessions:</strong> Retained for up to <strong>90 days</strong> for service quality assurance.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  5. Your Rights Under PDPA
                </h2>
                <p>
                  Under the Thailand PDPA, you have the right to request access to, obtain a copy of, rectify, erase/anonymize, restrict, or object to the processing of your personal data, as well as the right to withdraw consent at any time. Requests are processed within 30 days of receipt.
                </p>
              </section>
            </div>
          )}

          {/* Data Controller Contact Box */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm sm:text-base">
              <Lock className="w-4 h-4 text-accent shrink-0" />
              <span>
                {isTh
                  ? 'ช่องทางติดต่อผู้ควบคุมข้อมูลส่วนบุคคล (การขอใช้สิทธิ / ลบข้อมูล)'
                  : 'Data Controller Contact (Access, Correction & Deletion Requests)'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {isTh
                ? `หากท่านต้องการสอบถามข้อมูลเพิ่มเติม หรือขอใช้สิทธิตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA) กรุณาติดต่อ ${hotel.name} ได้โดยตรงตามช่องทางด้านล่าง:`
                : `To exercise your PDPA rights (including requesting access, correction, or deletion of your personal data), please contact ${hotel.name} directly:`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs sm:text-sm">
              {hotel.email && (
                <a
                  href={`mailto:${hotel.email}`}
                  className="flex items-center gap-2 font-semibold text-slate-800 hover:text-primary"
                >
                  <Mail className="w-4 h-4 text-accent shrink-0" />
                  <span>{hotel.email}</span>
                </a>
              )}
              {hotel.phone && (
                <a
                  href={`tel:${hotel.phone}`}
                  className="flex items-center gap-2 font-semibold text-slate-800 hover:text-primary"
                >
                  <Phone className="w-4 h-4 text-accent shrink-0" />
                  <span>{hotel.phone}</span>
                </a>
              )}
              {hotel.address && (
                <div className="sm:col-span-2 flex items-start gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <span>{hotel.address}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
