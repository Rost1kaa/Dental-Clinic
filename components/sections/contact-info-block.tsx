import {clinicHours, clinicInfo} from '@/data/clinic';
import {getTranslations} from 'next-intl/server';

type ContactInfoBlockProps = {
  locale: string;
};

export async function ContactInfoBlock({locale}: ContactInfoBlockProps) {
  const t = await getTranslations({locale, namespace: 'contact'});

  return (
    <section className="space-y-4 rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm" aria-labelledby="contact-info-title">
      <h2 id="contact-info-title" className="text-xl font-bold text-slate-900">
        {t('infoTitle')}
      </h2>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="font-semibold text-slate-900">{t('addressLabel')}</dt>
          <dd className="text-slate-700">{clinicInfo.address}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-900">{t('phoneLabel')}</dt>
          <dd>
            <a href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`} className="text-cyan-800 hover:text-cyan-900">
              {clinicInfo.phone}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-900">{t('emailLabel')}</dt>
          <dd>
            <a href={`mailto:${clinicInfo.email}`} className="text-cyan-800 hover:text-cyan-900">
              {clinicInfo.email}
            </a>
          </dd>
        </div>
      </dl>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">{t('hoursLabel')}</h3>
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {clinicHours.map((hour) => (
            <li key={hour.dayKey} className="flex justify-between gap-2">
              <span>{t(`days.${hour.dayKey}`)}</span>
              <span>{hour.closed ? t('closed') : `${hour.opensAt} - ${hour.closesAt}`}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
