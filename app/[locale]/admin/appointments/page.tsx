import type {Metadata} from 'next';
import {prisma} from '@/lib/prisma';
import {createPageMetadata} from '@/lib/metadata';
import {normalizeLocale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {getTranslations} from 'next-intl/server';

type AdminAppointmentsPageProps = {
  params: Promise<{locale: string}>;
};

type AppointmentRow = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  date: Date | null;
  message: string | null;
  createdAt: Date;
};

export async function generateMetadata({params}: AdminAppointmentsPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'adminAppointments', '/admin/appointments');
}

export default async function AdminAppointmentsPage({
  params,
}: AdminAppointmentsPageProps) {
  const {locale: localeParam} = await params;
  const locale = normalizeLocale(localeParam);
  const t = await getTranslations({locale, namespace: 'admin'});
  await requireAdminUser(locale);

  let error: Error | null = null;
  let appointments: AppointmentRow[] = [];

  try {
    appointments = await prisma.appointment.findMany({
      orderBy: {createdAt: 'desc'},
      take: 200,
    });
  } catch (caught) {
    error = caught instanceof Error ? caught : new Error('Load failed');
  }

  return (
    <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-xl font-bold text-slate-900">{t('appointmentsTitle')}</h2>
      <p className="mt-2 text-sm text-slate-700">{t('appointmentsIntro')}</p>

      {error ? (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {t('appointmentsLoadError')}
        </p>
      ) : null}

      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full divide-y divide-cyan-100">
          <thead className="bg-cyan-50/80">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.name')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.phone')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.email')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.preferredDate')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.message')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.createdAt')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyan-100">
            {appointments.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-3 text-sm font-medium text-slate-900">{item.fullName}</td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.phone}</td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.email ?? '-'}</td>
                <td className="px-3 py-3 text-sm text-slate-700">
                  {item.date
                    ? new Date(item.date).toLocaleDateString(locale)
                    : '-'}
                </td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.message ?? '-'}</td>
                <td className="px-3 py-3 text-sm text-slate-700">
                  {new Date(item.createdAt).toLocaleString(locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!error && appointments.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">{t('appointmentsEmpty')}</p>
      ) : null}
    </section>
  );
}
