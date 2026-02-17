import type {Metadata} from 'next';
import {createDoctorAction, deleteDoctorAction, updateDoctorAction} from '@/actions/admin';
import {DoctorPhotoUpload} from '@/components/admin/doctor-photo-upload';
import {createPageMetadata} from '@/lib/metadata';
import {normalizeLocale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {prisma} from '@/lib/prisma';
import {getTranslations} from 'next-intl/server';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type AdminDoctorsPageProps = {
  params: Promise<{locale: string}>;
  searchParams: SearchParams;
};

type AdminDoctorRow = {
  id: string;
  nameKa: string;
  nameEn: string;
  titleKa: string;
  titleEn: string;
  bioKa: string | null;
  bioEn: string | null;
  photoUrl: string | null;
};

const knownStatuses = ['created', 'updated', 'deleted', 'validation', 'saveError'] as const;

type DoctorStatus = (typeof knownStatuses)[number];

function pickStatus(value: string | string[] | undefined): DoctorStatus | null {
  const single = Array.isArray(value) ? value[0] : value;

  if (!single) {
    return null;
  }

  return knownStatuses.includes(single as DoctorStatus)
    ? (single as DoctorStatus)
    : null;
}

export async function generateMetadata({params}: AdminDoctorsPageProps): Promise<Metadata> {
  const {locale} = await params;
  return createPageMetadata(locale, 'adminDoctors', '/admin/doctors');
}

export default async function AdminDoctorsPage({
  params,
  searchParams,
}: AdminDoctorsPageProps) {
  const [{locale: localeParam}, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const locale = normalizeLocale(localeParam);
  const t = await getTranslations({locale, namespace: 'admin'});
  await requireAdminUser(locale);
  const status = pickStatus(resolvedSearchParams.status);

  let error: Error | null = null;
  let doctors: AdminDoctorRow[] = [];

  try {
    doctors = await prisma.doctor.findMany({
      orderBy: {updatedAt: 'desc'},
      select: {
        id: true,
        nameKa: true,
        nameEn: true,
        titleKa: true,
        titleEn: true,
        bioKa: true,
        bioEn: true,
        photoUrl: true,
      },
    });
  } catch (caught) {
    console.error('[admin.doctors] Failed to load doctors', caught);
    error = caught instanceof Error ? caught : new Error('Load failed');
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">{t('doctorCreateTitle')}</h2>
        <p className="mt-2 text-sm text-slate-700">{t('doctorCreateIntro')}</p>

        {status ? (
          <p className="mt-4 rounded-xl border border-cyan-100 bg-cyan-50 px-3 py-2 text-sm text-cyan-900" role="status">
            {t(`doctorStatus.${status}`)}
          </p>
        ) : null}

        <form action={createDoctorAction} className="mt-5 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="locale" value={locale} readOnly />

          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-900">{t('doctorFields.nameKa')}</span>
            <input name="nameKa" required className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-900">{t('doctorFields.nameEn')}</span>
            <input name="nameEn" required className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-900">{t('doctorFields.titleKa')}</span>
            <input name="titleKa" required className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-900">{t('doctorFields.titleEn')}</span>
            <input name="titleEn" required className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <label className="space-y-1 text-sm md:col-span-2">
            <span className="font-medium text-slate-900">{t('doctorFields.bioKa')}</span>
            <textarea name="bioKa" rows={3} className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <label className="space-y-1 text-sm md:col-span-2">
            <span className="font-medium text-slate-900">{t('doctorFields.bioEn')}</span>
            <textarea name="bioEn" rows={3} className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100" />
          </label>

          <div className="space-y-1 text-sm md:col-span-2">
            <DoctorPhotoUpload />
          </div>

          <div className="md:col-span-2">
            <button type="submit" className="rounded-full bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800">
              {t('doctorCreateButton')}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">{t('doctorListTitle')}</h2>
        <p className="mt-2 text-sm text-slate-700">{t('doctorListIntro')}</p>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {t('doctorLoadError')}
          </p>
        ) : null}

        <div className="mt-5 space-y-4">
          {doctors.map((doctor) => (
            <form key={doctor.id} action={updateDoctorAction} className="grid gap-4 rounded-2xl border border-cyan-100 p-4 md:grid-cols-2">
              <input type="hidden" name="locale" value={locale} readOnly />
              <input type="hidden" name="id" value={doctor.id} readOnly />

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-900">{t('doctorFields.nameKa')}</span>
                <input
                  name="nameKa"
                  defaultValue={doctor.nameKa}
                  required
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-900">{t('doctorFields.nameEn')}</span>
                <input
                  name="nameEn"
                  defaultValue={doctor.nameEn}
                  required
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-900">{t('doctorFields.titleKa')}</span>
                <input
                  name="titleKa"
                  defaultValue={doctor.titleKa}
                  required
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-900">{t('doctorFields.titleEn')}</span>
                <input
                  name="titleEn"
                  defaultValue={doctor.titleEn}
                  required
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <label className="space-y-1 text-sm md:col-span-2">
                <span className="font-medium text-slate-900">{t('doctorFields.bioKa')}</span>
                <textarea
                  name="bioKa"
                  rows={3}
                  defaultValue={doctor.bioKa ?? ''}
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <label className="space-y-1 text-sm md:col-span-2">
                <span className="font-medium text-slate-900">{t('doctorFields.bioEn')}</span>
                <textarea
                  name="bioEn"
                  rows={3}
                  defaultValue={doctor.bioEn ?? ''}
                  className="w-full rounded-xl border border-cyan-200 px-3 py-2 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
                />
              </label>

              <div className="space-y-1 text-sm md:col-span-2">
                <DoctorPhotoUpload doctorId={doctor.id} initialPhotoUrl={doctor.photoUrl} />
              </div>

              <div className="md:col-span-2 flex flex-wrap gap-2">
                <button type="submit" className="rounded-full border border-cyan-300 px-5 py-2.5 text-sm font-semibold text-cyan-900 transition hover:bg-cyan-50">
                  {t('doctorUpdateButton')}
                </button>

                <button
                  type="submit"
                  formAction={deleteDoctorAction}
                  className="rounded-full border border-rose-300 px-5 py-2.5 text-sm font-semibold text-rose-800 transition hover:bg-rose-50"
                >
                  {t('doctorDeleteButton')}
                </button>
              </div>
            </form>
          ))}

          {!error && doctors.length === 0 ? (
            <p className="text-sm text-slate-600">{t('doctorEmpty')}</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
