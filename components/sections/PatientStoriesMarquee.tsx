'use client';

import {patientStories} from '@/data/patient-stories';
import {useTranslations} from 'next-intl';

type PatientStoriesMarqueeProps = {
  locale: 'ka' | 'en';
};

function formatStoryText(
  story: (typeof patientStories)[number],
  locale: 'ka' | 'en'
): string {
  return locale === 'ka' ? story.text_ka : story.text_en;
}

function renderStars(rating: number) {
  return Array.from({length: 5}, (_, index) => (
    <span
      key={`${rating}-${index}`}
      aria-hidden="true"
      className={index < rating ? 'text-amber-400' : 'text-slate-300'}
    >
      ★
    </span>
  ));
}

export function PatientStoriesMarquee({locale}: PatientStoriesMarqueeProps) {
  const t = useTranslations('patientStories');
  const loopStories = [...patientStories, ...patientStories];

  return (
    <section className="space-y-6" aria-labelledby="patient-stories-heading">
      <div>
        <h2
          id="patient-stories-heading"
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
        >
          {t('heading')}
        </h2>
        <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
      </div>

      <div className="group relative overflow-hidden rounded-3xl border border-cyan-100 bg-cyan-50/40 p-3 sm:p-4">
        <div
          className="flex w-max gap-4 motion-reduce:animate-none animate-[patient-stories-marquee_36s_linear_infinite] group-hover:[animation-play-state:paused]"
          role="list"
          aria-label={t('heading')}
        >
          {loopStories.map((story, index) => (
            <article
              key={`${story.id}-${index}`}
              role="listitem"
              aria-hidden={index >= patientStories.length}
              className="w-[280px] rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:w-[320px]"
            >
              <div
                className="text-sm leading-6 tracking-wide"
                aria-label={t('ratingLabel', {rating: story.rating})}
              >
                {renderStars(story.rating)}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {formatStoryText(story, locale)}
              </p>
              <p className="mt-4 text-sm font-semibold text-slate-900">
                {story.name}
              </p>
            </article>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-cyan-50/90 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-cyan-50/90 to-transparent"
        />
      </div>
    </section>
  );
}
