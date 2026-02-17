'use client';

import {useLocale, useTranslations} from 'next-intl';
import {Link, usePathname} from '@/i18n/navigation';

const supportedLocales = ['ka', 'en'] as const;
const localeLabels: Record<(typeof supportedLocales)[number], string> = {
  ka: 'GE',
  en: 'EN',
};

type LanguageSwitcherProps = {
  className?: string;
  onNavigate?: () => void;
};

export function LanguageSwitcher({className, onNavigate}: LanguageSwitcherProps) {
  const t = useTranslations('header');
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-white p-1 ${className ?? ''}`}
      aria-label={t('language')}
    >
      {supportedLocales.map((targetLocale) => {
        const active = locale === targetLocale;

        return (
          <Link
            key={targetLocale}
            href={pathname}
            locale={targetLocale}
            onClick={onNavigate}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 ${
              active
                ? 'bg-cyan-700 text-white'
                : 'text-slate-700 hover:bg-cyan-50 hover:text-cyan-800'
            }`}
            aria-current={active ? 'true' : undefined}
          >
            {localeLabels[targetLocale]}
          </Link>
        );
      })}
    </div>
  );
}
