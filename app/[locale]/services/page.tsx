import type {Metadata} from 'next';
import {ServicesGrid} from '@/components/sections/services-grid';
import {PageHero} from '@/components/ui/page-hero';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type ServicesPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: ServicesPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'services', '/services');
}

export default async function ServicesPage({params}: ServicesPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'services'});

  return (
    <div className="space-y-10">
      <PageHero title={t('pageTitle')} description={t('pageIntro')} />
      <ServicesGrid locale={locale} />
    </div>
  );
}
