import 'server-only';

import {prisma} from '@/lib/prisma';

export type PublicDoctorRecord = {
  id: string;
  nameKa: string;
  nameEn: string;
  titleKa: string;
  titleEn: string;
  bioKa: string | null;
  bioEn: string | null;
  photoUrl: string | null;
};

export async function getPublicDoctors() {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return [];
  }

  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    const rows = await prisma.doctor.findMany({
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

    return rows as PublicDoctorRecord[];
  } catch {
    return [];
  }
}
