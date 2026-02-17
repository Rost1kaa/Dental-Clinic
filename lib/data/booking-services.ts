import 'server-only';

import {defaultServiceCatalog} from '@/data/service-catalog';
import {parseServiceIdsCsv} from '@/lib/booking/service-ids';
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
  return defaultServiceCatalog
    .filter((item) => item.isActive)
    .map(toBookingService);
}

export async function getBookingServicesByIds(
  rawServiceIds: string
): Promise<BookingService[]> {
  const serviceIds = parseServiceIdsCsv(rawServiceIds);
  if (serviceIds.length === 0) {
    return [];
  }

  const byId = new Map(
    defaultServiceCatalog
      .filter((service) => service.isActive)
      .map((service) => [service.id, service] as const)
  );

  return serviceIds
    .map((id) => byId.get(id))
    .filter((item): item is (typeof defaultServiceCatalog)[number] => Boolean(item))
    .map(toBookingService);
}

export function calculateBookingTotal(services: BookingService[]): number {
  return services.reduce((sum, service) => sum + service.priceGel, 0);
}
