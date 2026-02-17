import type {Metadata} from 'next';
import {SiteFooter} from '@/components/layout/site-footer';
import {SiteHeader} from '@/components/layout/site-header';
import {routing} from '@/i18n/routing';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getMessages, getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale: incomingLocale} = await params;
  const locale = hasLocale(routing.locales, incomingLocale)
    ? incomingLocale
    : routing.defaultLocale;
  const t = await getTranslations({locale, namespace: 'meta'});
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const localizedRoot = `/${locale}`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: t('title'),
      template: '%s',
    },
    description: t('description'),
    alternates: {
      canonical: localizedRoot,
      languages: {
        en: '/en',
        ka: '/ka',
      },
    },
    openGraph: {
      type: 'website',
      locale,
      title: t('title'),
      description: t('description'),
      url: localizedRoot,
      siteName: 'CyanSmile Dental Clinic',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
    },
    icons: {
      icon: [
        {url: '/favicon.ico', sizes: 'any'},
        {url: '/icon.png', type: 'image/png'},
      ],
      apple: [{url: '/apple-icon.png', type: 'image/png', sizes: '180x180'}],
      shortcut: ['/favicon.ico'],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages({locale});

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top_right,_rgba(34,211,238,0.09),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(103,232,249,0.1),_transparent_40%)]">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <SiteFooter locale={locale} />
      </div>
    </NextIntlClientProvider>
  );
}
