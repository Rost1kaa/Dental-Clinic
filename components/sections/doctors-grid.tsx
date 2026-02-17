import Image from 'next/image';
import {doctors as fallbackDoctors} from '@/data/doctors';
import {getPublicDoctors, type PublicDoctorRecord} from '@/lib/data/public-doctors';
import {buildCloudinaryDoctorUrl} from '@/lib/cloudinary/url';
import {getTranslations} from 'next-intl/server';

type DoctorsGridProps = {
  locale: string;
  compact?: boolean;
};

type DoctorCard = {
  id: string;
  name: string;
  title: string;
  bio: string;
  imageSrc: string;
  imageWidth: number;
  imageHeight: number;
  experienceYears: number | null;
};

function buildFallbackDoctors(t: Awaited<ReturnType<typeof getTranslations>>): DoctorCard[] {
  return fallbackDoctors.map((doctor) => ({
    id: doctor.id,
    name: doctor.name,
    title: t(`doctors.${doctor.translationKey}.title`),
    bio: t(`doctors.${doctor.translationKey}.bio`),
    imageSrc: doctor.photoSrc,
    imageWidth: doctor.photoWidth ?? 560,
    imageHeight: doctor.photoHeight ?? 560,
    experienceYears: doctor.experienceYears,
  }));
}

function mapDatabaseDoctors(rows: PublicDoctorRecord[]): DoctorCard[] {
  return rows
    .map((doctor: PublicDoctorRecord) => {
      const imageSrc = doctor.photoPublicId
        ? buildCloudinaryDoctorUrl(doctor.photoPublicId, {
            width: 1000,
            version: doctor.photoVersion ?? null,
            fit: 'limit',
          })
        : '';

      return {
        id: doctor.id,
        name: doctor.name,
        title: doctor.title,
        bio: doctor.bio ?? '',
        imageSrc,
        imageWidth: doctor.photoWidth ?? 560,
        imageHeight: doctor.photoHeight ?? 560,
        experienceYears: null,
      };
    })
    .filter((doctor) => doctor.name.length > 0 || doctor.title.length > 0);
}

export async function DoctorsGrid({locale, compact = false}: DoctorsGridProps) {
  const t = await getTranslations({locale, namespace: 'team'});

  let doctorsToRender = buildFallbackDoctors(t);

  const publicDoctors = await getPublicDoctors();
  if (publicDoctors.length > 0) {
    doctorsToRender = mapDatabaseDoctors(publicDoctors);
  }

  const visibleDoctors = doctorsToRender.slice(0, compact ? 3 : doctorsToRender.length);

  return (
    <section className="space-y-6" aria-labelledby="team-heading">
      <div>
        <h2 id="team-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t('heading')}
        </h2>
        <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleDoctors.map((doctor) => {
          return (
            <article key={doctor.id} className="rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm">
              {doctor.imageSrc ? (
                <Image
                  src={doctor.imageSrc}
                  alt={doctor.name}
                  width={doctor.imageWidth}
                  height={doctor.imageHeight}
                  sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  className="h-48 w-full rounded-xl object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="h-48 w-full rounded-xl border border-cyan-200 bg-cyan-100/70"
                />
              )}
              <h3 className="mt-4 text-lg font-bold text-slate-900">{doctor.name}</h3>
              <p className="text-sm font-semibold text-cyan-800">{doctor.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{doctor.bio}</p>
              {doctor.experienceYears ? (
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-cyan-800">
                  {t('experience', {years: doctor.experienceYears})}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
