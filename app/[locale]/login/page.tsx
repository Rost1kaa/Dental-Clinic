import {normalizeLocale} from '@/i18n/routing';
import type {LocalePageParams} from '@/lib/page-types';
import {redirect} from 'next/navigation';

type LegacyLoginPageProps = {
  params: LocalePageParams;
};

export default async function LegacyLoginPage({params}: LegacyLoginPageProps) {
  const {locale: localeParam} = await params;
  const locale = normalizeLocale(localeParam);
  redirect(`/${locale}/admin/login`);
}
