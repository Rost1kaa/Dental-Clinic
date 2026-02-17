import type {Metadata} from 'next';
import {Manrope, Noto_Sans_Georgian} from 'next/font/google';
import './globals.css';
import {clinicInfo} from '@/data/clinic';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const notoSansGeorgian = Noto_Sans_Georgian({
  subsets: ['georgian'],
  variable: '--font-noto-georgian',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: clinicInfo.name,
    template: `%s | ${clinicInfo.name}`,
  },
  description:
    'Modern bilingual dental clinic website with preventive, cosmetic, and restorative care.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ka" className={`${manrope.variable} ${notoSansGeorgian.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
