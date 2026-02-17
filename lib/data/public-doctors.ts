import 'server-only';

import {unstable_cache} from 'next/cache';
import {prisma} from '@/lib/prisma';

export type PublicDoctorRecord = {
  id: string;
  name: string;
  title: string;
  bio: string | null;
  specialties: string[];
  photoPublicId: string | null;
  photoVersion: number | null;
  photoWidth: number | null;
  photoHeight: number | null;
};

const getCachedPublicDoctors = unstable_cache(
  async (): Promise<PublicDoctorRecord[]> => {
    const rows = await prisma.doctor.findMany({
      orderBy: {updatedAt: 'desc'},
      select: {
        id: true,
        name: true,
        title: true,
        bio: true,
        specialties: true,
        photoPublicId: true,
        photoVersion: true,
        photoWidth: true,
        photoHeight: true,
      },
    });

    return rows as PublicDoctorRecord[];
  },
  ['public-doctors-list'],
  {
    revalidate: 300,
    tags: ['public-doctors'],
  }
);

export async function getPublicDoctors() {
  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    return await getCachedPublicDoctors();
  } catch {
    return [];
  }
}
