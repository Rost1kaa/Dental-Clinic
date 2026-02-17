import type {Metadata} from 'next';
import {ADMIN_SESSION_COOKIE_NAME, verifyAdminToken} from '@/lib/admin-auth';
import {Link} from '@/i18n/navigation';
import {createPageMetadata} from '@/lib/metadata';
import {normalizeLocale} from '@/i18n/routing';
import {prisma} from '@/lib/prisma';
import {cookies} from 'next/headers';
import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';

type AdminDashboardPageProps = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: AdminDashboardPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'admin', '/admin');
}

export default async function AdminDashboardPage({params}: AdminDashboardPageProps) {
  const {locale: localeParam} = await params;
  const locale = normalizeLocale(localeParam);
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const validSession = verifyAdminToken(token);
  if (!validSession) {
    redirect(`/${locale}/admin/login`);
  }

  const t = await getTranslations({locale, namespace: 'admin'});

  let latestBookings: Array<{
    id: string;
    fullName: string;
    phone: string;
    totalGel: number;
    createdAt: Date;
  }> = [];
  let latestDoctors: Array<{
    id: string;
    nameKa: string;
    nameEn: string;
    titleKa: string;
    titleEn: string;
  }> = [];

  try {
    [latestBookings, latestDoctors] = await Promise.all([
      prisma.booking.findMany({
        orderBy: {createdAt: 'desc'},
        take: 10,
        select: {
          id: true,
          fullName: true,
          phone: true,
          totalGel: true,
          createdAt: true,
        },
      }),
      prisma.doctor.findMany({
        orderBy: {updatedAt: 'desc'},
        take: 8,
        select: {
          id: true,
          nameKa: true,
          nameEn: true,
          titleKa: true,
          titleEn: true,
        },
      }),
    ]);
  } catch (error) {
    console.error('[admin.dashboard] Failed to load dashboard data', error);
    latestBookings = [];
    latestDoctors = [];
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{t('appointmentsTitle')}</h2>
          <Link
            href="/admin/appointments"
            className="rounded-full border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
          >
            {t('cards.appointmentsCta')}
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-cyan-100">
            <thead className="bg-cyan-50/80">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">{t('table.name')}</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">{t('table.phone')}</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">{t('table.total')}</th>
                <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">{t('table.createdAt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-100">
              {latestBookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-3 py-2 text-sm text-slate-900">{booking.fullName}</td>
                  <td className="px-3 py-2 text-sm text-slate-700">{booking.phone}</td>
                  <td className="px-3 py-2 text-sm text-slate-700">{booking.totalGel}₾</td>
                  <td className="px-3 py-2 text-sm text-slate-700">{new Date(booking.createdAt).toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {latestBookings.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t('appointmentsEmpty')}</p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{t('doctorListTitle')}</h2>
          <Link
            href="/admin/doctors"
            className="rounded-full border border-cyan-300 px-4 py-2 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50"
          >
            {t('cards.doctorsCta')}
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {latestDoctors.map((doctor) => (
            <article key={doctor.id} className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {locale === 'ka' ? doctor.nameKa : doctor.nameEn}
              </h3>
              <p className="mt-1 text-xs text-cyan-900">
                {locale === 'ka' ? doctor.titleKa : doctor.titleEn}
              </p>
            </article>
          ))}
        </div>

        {latestDoctors.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t('doctorEmpty')}</p>
        ) : null}
      </section>
    </div>
  );
}
