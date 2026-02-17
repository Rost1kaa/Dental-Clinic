import {faqs} from '@/data/faqs';
import {getTranslations} from 'next-intl/server';

type FAQAccordionProps = {
  locale: string;
  compact?: boolean;
};

export async function FAQAccordion({locale, compact = false}: FAQAccordionProps) {
  const t = await getTranslations({locale, namespace: 'faq'});
  const items = compact ? faqs.slice(0, 4) : faqs;

  return (
    <section className="space-y-4" aria-labelledby="faq-heading">
      <div>
        <h2 id="faq-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t('heading')}
        </h2>
        <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
      </div>

      <div className="space-y-3">
        {items.map((faq) => (
          <details key={faq.id} className="group rounded-2xl border border-cyan-100 bg-white p-4 shadow-sm">
            <summary className="cursor-pointer list-none pr-6 text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700">
              {t(`items.${faq.translationKey}.question`)}
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {t(`items.${faq.translationKey}.answer`)}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
