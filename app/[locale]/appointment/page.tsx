import type {Metadata} from 'next';
import {AppointmentForm} from '@/components/forms/appointment-form';
import {ContactInfoBlock} from '@/components/sections/contact-info-block';
import {PageHero} from '@/components/ui/page-hero';
import {getActiveBookingServices} from '@/lib/data/booking-services';
import {createPageMetadata} from '@/lib/metadata';
import type {LocalePageParams} from '@/lib/page-types';
import {getTranslations} from 'next-intl/server';

type AppointmentPageProps = {
  params: LocalePageParams;
};

export async function generateMetadata({
  params,
}: AppointmentPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'appointment', '/appointment');
}

export default async function AppointmentPage({params}: AppointmentPageProps) {
  const {locale} = await params;
  const [t, services] = await Promise.all([
    getTranslations({locale, namespace: 'appointmentPage'}),
    getActiveBookingServices(),
  ]);

  return (
    <div className="space-y-10">
      <PageHero title={t('title')} description={t('intro')} />

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="appointment-form-title">
          <h2 id="appointment-form-title" className="mb-4 text-xl font-bold text-slate-900">
            {t('formTitle')}
          </h2>
          <AppointmentForm locale={locale} services={services} />
        </section>
        <ContactInfoBlock locale={locale} />
      </div>
    </div>
  );
}
