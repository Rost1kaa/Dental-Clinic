import Image from 'next/image';
import {Link} from '@/i18n/navigation';
import {getTranslations} from 'next-intl/server';

type HeroSectionProps = {
  locale: string;
};

export async function HeroSection({locale}: HeroSectionProps) {
  const t = await getTranslations({locale, namespace: 'home.hero'});

  return (
    <section className="relative overflow-hidden rounded-3xl border border-cyan-100 bg-gradient-to-br from-cyan-50 via-white to-cyan-100 p-6 shadow-sm sm:p-10">
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-200/40 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" aria-hidden="true" />

      <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <p className="inline-flex rounded-full border border-cyan-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-800">
            {t('eyebrow')}
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
            {t('description')}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/appointment"
              className="rounded-full bg-cyan-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              {t('primaryCta')}
            </Link>
            <Link
              href="/services"
              className="rounded-full border border-cyan-300 bg-white px-6 py-3 text-sm font-semibold text-cyan-900 transition hover:border-cyan-400 hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              {t('secondaryCta')}
            </Link>
          </div>

          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-cyan-100 bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-cyan-700">{t('stats.patientsLabel')}</dt>
              <dd className="mt-2 text-xl font-bold text-slate-900">{t('stats.patientsValue')}</dd>
            </div>
            <div className="rounded-2xl border border-cyan-100 bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-cyan-700">{t('stats.experienceLabel')}</dt>
              <dd className="mt-2 text-xl font-bold text-slate-900">{t('stats.experienceValue')}</dd>
            </div>
            <div className="rounded-2xl border border-cyan-100 bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-cyan-700">{t('stats.ratingLabel')}</dt>
              <dd className="mt-2 text-xl font-bold text-slate-900">{t('stats.ratingValue')}</dd>
            </div>
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <Image
            src="/images/clinic-hero.svg"
            alt={t('imageAlt')}
            width={540}
            height={420}
            sizes="(max-width: 1024px) 100vw, 45vw"
            priority
            className="h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
