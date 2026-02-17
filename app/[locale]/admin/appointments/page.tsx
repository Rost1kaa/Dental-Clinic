import type {Metadata} from 'next';
import {prisma} from '@/lib/prisma';
import {createPageMetadata} from '@/lib/metadata';
import {normalizeLocale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {getTranslations} from 'next-intl/server';
import type {Prisma} from '@prisma/client';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type AdminBookingsPageProps = {
  params: Promise<{locale: string}>;
  searchParams: SearchParams;
};

type BookingRow = {
  id: string;
  locale: string;
  fullName: string;
  phone: string;
  email: string | null;
  preferredDate: Date | null;
  notes: string | null;
  totalGel: number;
  selectedServiceIds: string[];
  createdAt: Date;
};

type BookingFilters = {
  query: string;
  from: string;
  to: string;
};

function pickSingle(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

function parseDateRangeInput(value: string): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function parseFilters(searchParams: Record<string, string | string[] | undefined>): BookingFilters {
  return {
    query: pickSingle(searchParams.q).trim(),
    from: pickSingle(searchParams.from).trim(),
    to: pickSingle(searchParams.to).trim(),
  };
}

function buildWhere(filters: BookingFilters): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {};

  if (filters.query) {
    where.OR = [
      {fullName: {contains: filters.query, mode: 'insensitive'}},
      {phone: {contains: filters.query, mode: 'insensitive'}},
    ];
  }

  const fromDate = parseDateRangeInput(filters.from);
  const toDate = parseDateRangeInput(filters.to);

  if (fromDate || toDate) {
    where.createdAt = {};

    if (fromDate) {
      where.createdAt.gte = fromDate;
    }

    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      where.createdAt.lte = endOfDay;
    }
  }

  return where;
}

export async function generateMetadata({params}: AdminBookingsPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'adminAppointments', '/admin/appointments');
}

export default async function AdminBookingsPage({
  params,
  searchParams,
}: AdminBookingsPageProps) {
  const [{locale: localeParam}, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const locale = normalizeLocale(localeParam);
  const t = await getTranslations({locale, namespace: 'admin'});
  await requireAdminUser(locale);

  const filters = parseFilters(resolvedSearchParams);
  const where = buildWhere(filters);

  let error: Error | null = null;
  let bookings: BookingRow[] = [];

  try {
    bookings = await prisma.booking.findMany({
      where,
      orderBy: {createdAt: 'desc'},
      take: 200,
    });
  } catch (caught) {
    console.error('[admin.appointments] Failed to load bookings', caught);
    error = caught instanceof Error ? caught : new Error('Load failed');
  }

  return (
    <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-xl font-bold text-slate-900">{t('appointmentsTitle')}</h2>
      <p className="mt-2 text-sm text-slate-700">{t('appointmentsIntro')}</p>

      <form className="mt-4 grid gap-3 rounded-xl border border-cyan-100 bg-cyan-50/50 p-3 md:grid-cols-4" method="get">
        <label className="space-y-1 text-xs font-medium text-slate-700 md:col-span-2">
          <span>{t('filters.searchLabel')}</span>
          <input
            type="text"
            name="q"
            defaultValue={filters.query}
            placeholder={t('filters.searchPlaceholder')}
            className="w-full rounded-lg border border-cyan-200 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span>{t('filters.fromLabel')}</span>
          <input
            type="date"
            name="from"
            defaultValue={filters.from}
            className="w-full rounded-lg border border-cyan-200 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span>{t('filters.toLabel')}</span>
          <input
            type="date"
            name="to"
            defaultValue={filters.to}
            className="w-full rounded-lg border border-cyan-200 px-3 py-2 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />
        </label>

        <div className="md:col-span-4 flex flex-wrap gap-2">
          <button
            type="submit"
            className="rounded-full bg-cyan-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cyan-800"
          >
            {t('filters.apply')}
          </button>
          <a
            href={`/${locale}/admin/appointments`}
            className="rounded-full border border-cyan-300 px-4 py-2 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-50"
          >
            {t('filters.clear')}
          </a>
        </div>
      </form>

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
                {t('table.services')}
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-cyan-900">
                {t('table.total')}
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
            {bookings.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-3 text-sm font-medium text-slate-900">{item.fullName}</td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.phone}</td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.email ?? '-'}</td>
                <td className="px-3 py-3 text-sm text-slate-700">
                  {item.preferredDate
                    ? new Date(item.preferredDate).toLocaleDateString(locale)
                    : '-'}
                </td>
                <td className="px-3 py-3 text-sm text-slate-700">
                  {item.selectedServiceIds.length > 0 ? item.selectedServiceIds.join(', ') : '-'}
                </td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.totalGel}₾</td>
                <td className="px-3 py-3 text-sm text-slate-700">{item.notes ?? '-'}</td>
                <td className="px-3 py-3 text-sm text-slate-700">
                  {new Date(item.createdAt).toLocaleString(locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!error && bookings.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">{t('appointmentsEmpty')}</p>
      ) : null}
    </section>
  );
}
