import type {Metadata} from 'next';
import {services} from '@/data/services';
import {clinicInfo} from '@/data/clinic';
import {ServiceIcon} from '@/components/ui/service-icon';
import {Link} from '@/i18n/navigation';
import {normalizeLocale} from '@/i18n/routing';
import {getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';

type ServiceDetailPageProps = {
  params: Promise<{locale: string; slug: string}>;
};

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export function generateStaticParams() {
  return services.map((service) => ({slug: service.slug}));
}

export async function generateMetadata({
  params,
}: ServiceDetailPageProps): Promise<Metadata> {
  const {locale: localeParam, slug} = await params;
  const locale = normalizeLocale(localeParam);
  const service = services.find((entry) => entry.slug === slug);

  if (!service) {
    return {
      title: clinicInfo.name,
      description: clinicInfo.name,
    };
  }

  const t = await getTranslations({locale, namespace: 'services'});
  const title = t(`items.${service.translationKey}.title`);
  const description = t(`items.${service.translationKey}.longDescription`);
  const path = `/${locale}/services/${slug}`;

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: {
      canonical: path,
      languages: {
        en: `/en/services/${slug}`,
        ka: `/ka/services/${slug}`,
      },
    },
    openGraph: {
      type: 'article',
      title,
      description,
      siteName: clinicInfo.name,
      url: new URL(path, baseUrl).toString(),
      locale,
    },
  };
}

export default async function ServiceDetailPage({params}: ServiceDetailPageProps) {
  const {locale: localeParam, slug} = await params;
  const locale = normalizeLocale(localeParam);
  const service = services.find((entry) => entry.slug === slug);

  if (!service) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'services'});
  const common = await getTranslations({locale, namespace: 'common'});

  const benefits = t.raw(`items.${service.translationKey}.benefits`) as string[];

  return (
    <article className="space-y-8">
      <header className="rounded-3xl border border-cyan-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-3 rounded-full bg-cyan-50 px-4 py-2 text-cyan-800">
          <ServiceIcon icon={service.icon} className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wide">
            {t('serviceDetailLabel')}
          </span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {t(`items.${service.translationKey}.title`)}
        </h1>
        <p className="mt-4 max-w-3xl text-slate-700">
          {t(`items.${service.translationKey}.longDescription`)}
        </p>
        <p className="mt-4 text-sm font-semibold text-cyan-800">
          {t('priceRangeLabel')}: {service.priceRange}
        </p>
      </header>

      <section className="rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">{t('benefitsTitle')}</h2>
        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2">
              <span className="mt-1 inline-flex h-2 w-2 rounded-full bg-cyan-500" aria-hidden="true" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-cyan-200 bg-cyan-700 p-6 text-white shadow-sm">
        <h2 className="text-xl font-bold">{t('detailCtaTitle')}</h2>
        <p className="mt-2 text-cyan-50">{t('detailCtaDescription')}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/appointment"
            className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
          >
            {common('bookAppointment')}
          </Link>
          <Link
            href="/services"
            className="rounded-full border border-cyan-200 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-600"
          >
            {common('backToServices')}
          </Link>
        </div>
      </section>
    </article>
  );
}
