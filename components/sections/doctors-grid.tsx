import Image from 'next/image';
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
};

function toResolvedPhotoUrl(photoUrl: string | null): string {
  if (!photoUrl) {
    return '';
  }

  if (/^https?:\/\//i.test(photoUrl)) {
    return photoUrl;
  }

  return buildCloudinaryDoctorUrl(photoUrl, {
    width: 1000,
    fit: 'limit',
  });
}

function mapDatabaseDoctors(rows: PublicDoctorRecord[], locale: string): DoctorCard[] {
  return rows
    .map((doctor: PublicDoctorRecord) => {
      const isGeorgian = locale === 'ka';

      return {
        id: doctor.id,
        name: isGeorgian ? doctor.nameKa : doctor.nameEn,
        title: isGeorgian ? doctor.titleKa : doctor.titleEn,
        bio: isGeorgian ? doctor.bioKa ?? '' : doctor.bioEn ?? '',
        imageSrc: toResolvedPhotoUrl(doctor.photoUrl),
        imageWidth: 560,
        imageHeight: 560,
      };
    })
    .filter((doctor) => doctor.name.length > 0 || doctor.title.length > 0);
}

export async function DoctorsGrid({locale, compact = false}: DoctorsGridProps) {
  const t = await getTranslations({locale, namespace: 'team'});
  const publicDoctors = await getPublicDoctors();
  const doctorsToRender = mapDatabaseDoctors(publicDoctors, locale);

  const visibleDoctors = doctorsToRender.slice(0, compact ? 3 : doctorsToRender.length);

  return (
    <section className="space-y-6" aria-labelledby="team-heading">
      <div>
        <h2 id="team-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t('heading')}
        </h2>
        <p className="mt-2 max-w-3xl text-slate-700">{t('intro')}</p>
      </div>

      {visibleDoctors.length === 0 ? (
        <p className="rounded-2xl border border-cyan-100 bg-white p-5 text-sm text-slate-700">
          {t('empty')}
        </p>
      ) : (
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
