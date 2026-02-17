import 'server-only';

import {defaultServiceCatalog} from '@/data/service-catalog';
import {parseServiceIdsCsv} from '@/lib/booking/service-ids';
import {prisma} from '@/lib/prisma';
import type {BookingService} from '@/lib/types/booking-service';

function toBookingService(input: {
  id: string;
  titleKa: string;
  titleEn: string;
  priceGel: number;
  isActive: boolean;
}): BookingService {
  return {
    id: input.id,
    titleKa: input.titleKa,
    titleEn: input.titleEn,
    priceGel: input.priceGel,
    isActive: input.isActive,
  };
}

export async function getActiveBookingServices(): Promise<BookingService[]> {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return defaultServiceCatalog.filter((item) => item.isActive).map(toBookingService);
  }

  if (!process.env.DATABASE_URL) {
    return defaultServiceCatalog.filter((item) => item.isActive).map(toBookingService);
  }

  try {
    const rows = await prisma.service.findMany({
      where: {isActive: true},
      orderBy: {titleEn: 'asc'},
      select: {
        id: true,
        titleKa: true,
        titleEn: true,
        priceGel: true,
        isActive: true,
      },
    });

    if (rows.length === 0) {
      return defaultServiceCatalog.filter((item) => item.isActive).map(toBookingService);
    }

    return rows.map(toBookingService);
  } catch {
    return defaultServiceCatalog.filter((item) => item.isActive).map(toBookingService);
  }
}

export async function getBookingServicesByIds(
  rawServiceIds: string
): Promise<BookingService[]> {
  const serviceIds = parseServiceIdsCsv(rawServiceIds);
  if (serviceIds.length === 0) {
    return [];
  }

  if (process.env.NEXT_PHASE === 'phase-production-build') {
    const fallbackMap = new Map(defaultServiceCatalog.map((service) => [service.id, service] as const));
    return serviceIds
      .map((id) => fallbackMap.get(id))
      .filter((item): item is (typeof defaultServiceCatalog)[number] => Boolean(item))
      .map(toBookingService);
  }

  if (!process.env.DATABASE_URL) {
    const fallbackMap = new Map(defaultServiceCatalog.map((service) => [service.id, service] as const));
    return serviceIds
      .map((id) => fallbackMap.get(id))
      .filter((item): item is (typeof defaultServiceCatalog)[number] => Boolean(item))
      .map(toBookingService);
  }

  try {
    const rows = await prisma.service.findMany({
      where: {
        isActive: true,
        id: {in: serviceIds},
      },
      select: {
        id: true,
        titleKa: true,
        titleEn: true,
        priceGel: true,
        isActive: true,
      },
    });

    const byId = new Map(rows.map((service) => [service.id, service] as const));
    return serviceIds
      .map((id) => byId.get(id))
      .filter((item): item is (typeof rows)[number] => Boolean(item))
      .map(toBookingService);
  } catch {
    const fallbackMap = new Map(defaultServiceCatalog.map((service) => [service.id, service] as const));
    return serviceIds
      .map((id) => fallbackMap.get(id))
      .filter((item): item is (typeof defaultServiceCatalog)[number] => Boolean(item))
      .map(toBookingService);
  }
}

export function calculateBookingTotal(services: BookingService[]): number {
  return services.reduce((sum, service) => sum + service.priceGel, 0);
}
