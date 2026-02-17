import type {Metadata} from 'next';
import {clinicInfo} from '@/data/clinic';
import {normalizeLocale} from '@/i18n/routing';
import {getTranslations} from 'next-intl/server';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

function absoluteUrl(path: string): string {
  return new URL(path, baseUrl).toString();
}

export async function createPageMetadata(
  localeInput: string,
  pageKey: string,
  path: string
): Promise<Metadata> {
  const locale = normalizeLocale(localeInput);
  const t = await getTranslations({locale, namespace: 'meta'});
  const title = t(`${pageKey}.title`);
  const description = t(`${pageKey}.description`);
  const localizedPath = `/${locale}${path}`;

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: {
      canonical: localizedPath,
      languages: {
        en: `/en${path}`,
        ka: `/ka${path}`,
      },
    },
    openGraph: {
      type: 'website',
      locale,
      url: absoluteUrl(localizedPath),
      title,
      description,
      siteName: clinicInfo.name,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}
