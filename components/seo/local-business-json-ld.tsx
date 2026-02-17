import {clinicHours, clinicInfo} from '@/data/clinic';
import {headers} from 'next/headers';
import {getTranslations} from 'next-intl/server';

type LocalBusinessJsonLdProps = {
  locale: string;
};

export async function LocalBusinessJsonLd({locale}: LocalBusinessJsonLdProps) {
  const requestHeaders = await headers();
  const nonce =
    process.env.NODE_ENV === 'production'
      ? requestHeaders.get('x-nonce') ?? undefined
      : undefined;
  const t = await getTranslations({locale, namespace: 'seo'});
  const openingHoursSpecification = clinicHours
    .filter((hour) => !hour.closed)
    .map((hour) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${hour.dayKey[0].toUpperCase()}${hour.dayKey.slice(1)}`,
      opens: hour.opensAt,
      closes: hour.closesAt,
    }));

  const payload = {
    '@context': 'https://schema.org',
    '@type': ['Dentist', 'LocalBusiness'],
    name: clinicInfo.name,
    description: t('businessDescription'),
    telephone: clinicInfo.phone,
    email: clinicInfo.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: clinicInfo.address,
      addressLocality: clinicInfo.city,
      addressCountry: 'GE',
    },
    areaServed: 'Tbilisi',
    availableLanguage: ['English', 'Georgian'],
    openingHoursSpecification,
    url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  };

  return (
    <script nonce={nonce} suppressHydrationWarning type="application/ld+json">
      {JSON.stringify(payload)}
    </script>
  );
}
