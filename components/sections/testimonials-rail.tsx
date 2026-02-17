import {testimonials} from '@/data/testimonials';
import {getTranslations} from 'next-intl/server';

type TestimonialsRailProps = {
  locale: string;
  headingLevel?: 'h2' | 'h1';
};

export async function TestimonialsRail({
  locale,
  headingLevel = 'h2',
}: TestimonialsRailProps) {
  const t = await getTranslations({locale, namespace: 'testimonials'});

  const HeadingTag = headingLevel;

  return (
    <section className="space-y-6" aria-labelledby="testimonials-heading">
      <div>
        <HeadingTag id="testimonials-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t('heading')}
        </HeadingTag>
        <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
      </div>

      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
        {testimonials.map((item) => (
          <article
            key={item.id}
            className="min-w-[280px] flex-1 snap-start rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm"
            aria-label={t('ariaLabel', {name: item.author})}
          >
            <div className="text-sm text-cyan-600" aria-hidden="true">
              &#10077;
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {t(`items.${item.translationKey}.quote`)}
            </p>
            <p className="mt-4 text-sm font-semibold text-slate-900">{item.author}</p>
            <p className="text-xs text-slate-500">{t(`items.${item.translationKey}.service`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
