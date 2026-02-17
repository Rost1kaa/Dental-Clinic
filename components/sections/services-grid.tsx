import {services} from '@/data/services';
import {ServiceIcon} from '@/components/ui/service-icon';
import {Link} from '@/i18n/navigation';
import {getTranslations} from 'next-intl/server';

type ServicesGridProps = {
  locale: string;
  featuredOnly?: boolean;
  showViewAll?: boolean;
};

export async function ServicesGrid({
  locale,
  featuredOnly = false,
  showViewAll = false,
}: ServicesGridProps) {
  const t = await getTranslations({locale, namespace: 'services'});
  const common = await getTranslations({locale, namespace: 'common'});
  const visibleServices = featuredOnly
    ? services.filter((service) => service.featured)
    : services;

  return (
    <section className="space-y-6" aria-labelledby="services-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="services-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t('heading')}
          </h2>
          <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
        </div>
        {showViewAll ? (
          <Link
            href="/services"
            className="rounded-full border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
          >
            {common('viewAllServices')}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleServices.map((service) => (
          <article key={service.slug} className="group rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <ServiceIcon icon={service.icon} />
              </span>
              <h3 className="text-lg font-semibold text-slate-900">
                {t(`items.${service.translationKey}.title`)}
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {t(`items.${service.translationKey}.description`)}
            </p>
            <p className="mt-3 text-sm font-medium text-cyan-800">
              {t('priceRangeLabel')}: {service.priceRange}
            </p>
            <div className="mt-4">
              <Link
                href={`/services/${service.slug}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-800 transition group-hover:text-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
              >
                {common('learnMore')}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
