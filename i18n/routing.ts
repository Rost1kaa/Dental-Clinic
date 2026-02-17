import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ka', 'en'],
  defaultLocale: 'ka',
  localePrefix: 'always',
  localeDetection: false,
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];

export function normalizeLocale(locale: string): Locale {
  if (routing.locales.includes(locale as Locale)) {
    return locale as Locale;
  }

  return routing.defaultLocale;
}
