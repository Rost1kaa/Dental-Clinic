import {faqs} from '@/data/faqs';
import {headers} from 'next/headers';
import {getTranslations} from 'next-intl/server';

type FAQJsonLdProps = {
  locale: string;
};

export async function FAQJsonLd({locale}: FAQJsonLdProps) {
  const requestHeaders = await headers();
  const nonce =
    process.env.NODE_ENV === 'production'
      ? requestHeaders.get('x-nonce') ?? undefined
      : undefined;
  const t = await getTranslations({locale, namespace: 'faq'});

  const payload = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: t(`items.${item.translationKey}.question`),
      acceptedAnswer: {
        '@type': 'Answer',
        text: t(`items.${item.translationKey}.answer`),
      },
    })),
  };

  return (
    <script nonce={nonce} suppressHydrationWarning type="application/ld+json">
      {JSON.stringify(payload)}
    </script>
  );
}
