import type {Metadata} from 'next';
import {PageHero} from '@/components/ui/page-hero';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

const privacySectionKeys = [
  'collection',
  'usage',
  'sharing',
  'retention',
  'rights',
  'contact',
] as const;

type PrivacyPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: PrivacyPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'privacy', '/privacy');
}

export default async function PrivacyPage({params}: PrivacyPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'privacy'});

  return (
    <article className="space-y-8">
      <PageHero title={t('title')} description={t('intro')} />

      <div className="space-y-4 rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm">
        {privacySectionKeys.map((key) => (
          <section key={key}>
            <h2 className="text-lg font-semibold text-slate-900">
              {t(`sections.${key}.title`)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {t(`sections.${key}.description`)}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
