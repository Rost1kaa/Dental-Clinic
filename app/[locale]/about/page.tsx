import type {Metadata} from 'next';
import Image from 'next/image';
import {PageHero} from '@/components/ui/page-hero';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

const valueKeys = ['patientFirst', 'sterilization', 'transparentPricing'] as const;

type AboutPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({params}: AboutPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'about', '/about');
}

export default async function AboutPage({params}: AboutPageProps) {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'about'});

  return (
    <div className="space-y-10">
      <PageHero title={t('title')} description={t('intro')} />

      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <article className="rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">{t('storyTitle')}</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{t('storyParagraph1')}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{t('storyParagraph2')}</p>
        </article>

        <div className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-sm">
          <Image
            src="/images/clinic-interior.svg"
            alt={t('imageAlt')}
            width={500}
            height={380}
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="h-auto w-full rounded-xl"
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {valueKeys.map((valueKey) => (
          <article key={valueKey} className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              {t(`values.${valueKey}.title`)}
            </h3>
            <p className="mt-2 text-sm text-slate-700">{t(`values.${valueKey}.description`)}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
