import type {Metadata} from 'next';
import {ContactForm} from '@/components/ContactForm';
import {ContactInfoBlock} from '@/components/sections/contact-info-block';
import {PageHero} from '@/components/ui/page-hero';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type ContactPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: ContactPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'contact', '/contact');
}

export default async function ContactPage({params}: ContactPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'contact'});

  return (
    <div className="space-y-10">
      <PageHero title={t('title')} description={t('intro')} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <ContactInfoBlock locale={locale} />
        <section aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="mb-4 text-xl font-bold text-slate-900">
            {t('formTitle')}
          </h2>
          <ContactForm locale={locale === 'en' ? 'en' : 'ka'} />
        </section>
      </div>
    </div>
  );
}
