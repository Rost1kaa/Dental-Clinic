import {clinicInfo} from '@/data/clinic';
import {Link} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
import {getTranslations} from 'next-intl/server';

const quickLinks = [
  {href: '/about', key: 'about'},
  {href: '/services', key: 'services'},
  {href: '/pricing', key: 'pricing'},
  {href: '/contact', key: 'contact'},
  {href: '/privacy', key: 'privacy'},
  {href: '/terms', key: 'terms'},
] as const;

type SiteFooterProps = {
  locale: Locale;
};

export async function SiteFooter({locale}: SiteFooterProps) {
  const t = await getTranslations({locale});

  return (
    <footer className="mt-16 border-t border-cyan-100 bg-cyan-950 text-cyan-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <h2 className="text-xl font-bold">{clinicInfo.name}</h2>
          <p className="mt-3 max-w-sm text-sm text-cyan-100">{t('footer.tagline')}</p>
          <p className="mt-4 text-sm text-cyan-100">{clinicInfo.address}</p>
          <p className="text-sm text-cyan-100">{clinicInfo.phone}</p>
          <p className="text-sm text-cyan-100">{clinicInfo.email}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-200">
            {t('footer.quickLinks')}
          </h3>
          <ul className="mt-4 space-y-2">
            {quickLinks.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  className="text-sm text-cyan-50/90 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
                >
                  {t(`nav.${link.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-200">
            {t('footer.hoursTitle')}
          </h3>
          <p className="mt-4 text-sm text-cyan-100">{t('contact.hoursWeekdays')}</p>
          <p className="text-sm text-cyan-100">{t('contact.hoursSaturday')}</p>
          <p className="text-sm text-cyan-100">{t('contact.hoursSunday')}</p>
        </div>
      </div>

      <div className="border-t border-cyan-900/90 px-4 py-5 text-center text-xs text-cyan-200 sm:px-6">
        {t('footer.copyright', {year: new Date().getFullYear()})}
      </div>
    </footer>
  );
}
