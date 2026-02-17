export type AppointmentServicePrice = {
  id: string;
  title_ka: string;
  title_en: string;
  price_gel: number;
};

export const appointmentServices: AppointmentServicePrice[] = [
  {
    id: 'preventive-checkup',
    title_ka: 'პრევენციული შემოწმება',
    title_en: 'Preventive Checkup',
    price_gel: 110,
  },
  {
    id: 'professional-cleaning',
    title_ka: 'პროფესიული წმენდა',
    title_en: 'Professional Cleaning',
    price_gel: 180,
  },
  {
    id: 'dental-implants',
    title_ka: 'დენტალური იმპლანტი',
    title_en: 'Dental Implants',
    price_gel: 2200,
  },
  {
    id: 'root-canal-treatment',
    title_ka: 'ფესვის არხის მკურნალობა',
    title_en: 'Root Canal Treatment',
    price_gel: 680,
  },
  {
    id: 'orthodontics-clear-aligners',
    title_ka: 'ორთოდონტია / ალაინერები',
    title_en: 'Orthodontics / Clear Aligners',
    price_gel: 2800,
  },
  {
    id: 'pediatric-dentistry',
    title_ka: 'ბავშვთა სტომატოლოგია',
    title_en: 'Pediatric Dentistry',
    price_gel: 170,
  },
  {
    id: 'digital-xray-3d-scan',
    title_ka: 'ციფრული რენტგენი / 3D სკანი',
    title_en: 'Digital X-ray / 3D Scan',
    price_gel: 120,
  },
  {
    id: 'emergency-dental-care',
    title_ka: 'გადაუდებელი სტომატოლოგიური დახმარება',
    title_en: 'Emergency Dental Care',
    price_gel: 260,
  },
];

const servicePriceById = new Map(
  appointmentServices.map((service) => [service.id, service] as const)
);

export function parseAppointmentServiceIds(value: string): string[] {
  const ids = value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  return Array.from(new Set(ids));
}

export function areValidAppointmentServiceIds(ids: string[]): boolean {
  return ids.length > 0 && ids.every((id) => servicePriceById.has(id));
}

export function getAppointmentServicesByIds(
  ids: string[]
): AppointmentServicePrice[] {
  return ids
    .map((id) => servicePriceById.get(id) ?? null)
    .filter((service): service is AppointmentServicePrice => service !== null);
}

export function calculateAppointmentTotal(ids: string[]): number {
  return getAppointmentServicesByIds(ids).reduce(
    (sum, service) => sum + service.price_gel,
    0
  );
}
