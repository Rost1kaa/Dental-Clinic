import {PrismaClient} from '@prisma/client';

const prisma = new PrismaClient();

const defaultServices = [
  {
    id: 'preventive-checkup',
    titleKa: 'პრევენციული შემოწმება',
    titleEn: 'Preventive Checkup',
    priceGel: 110,
    isActive: true,
  },
  {
    id: 'professional-cleaning',
    titleKa: 'პროფესიული წმენდა',
    titleEn: 'Professional Cleaning',
    priceGel: 180,
    isActive: true,
  },
  {
    id: 'dental-implants',
    titleKa: 'დენტალური იმპლანტი',
    titleEn: 'Dental Implants',
    priceGel: 2200,
    isActive: true,
  },
  {
    id: 'root-canal-treatment',
    titleKa: 'ფესვის არხის მკურნალობა',
    titleEn: 'Root Canal Treatment',
    priceGel: 680,
    isActive: true,
  },
  {
    id: 'orthodontics-clear-aligners',
    titleKa: 'ორთოდონტია / ალაინერები',
    titleEn: 'Orthodontics / Clear Aligners',
    priceGel: 2800,
    isActive: true,
  },
  {
    id: 'pediatric-dentistry',
    titleKa: 'ბავშვთა სტომატოლოგია',
    titleEn: 'Pediatric Dentistry',
    priceGel: 170,
    isActive: true,
  },
  {
    id: 'digital-xray-3d-scan',
    titleKa: 'ციფრული რენტგენი / 3D სკანი',
    titleEn: 'Digital X-ray / 3D Scan',
    priceGel: 120,
    isActive: true,
  },
  {
    id: 'emergency-dental-care',
    titleKa: 'გადაუდებელი სტომატოლოგიური დახმარება',
    titleEn: 'Emergency Dental Care',
    priceGel: 260,
    isActive: true,
  },
];

async function main() {
  for (const service of defaultServices) {
    await prisma.service.upsert({
      where: {id: service.id},
      create: service,
      update: {
        titleKa: service.titleKa,
        titleEn: service.titleEn,
        priceGel: service.priceGel,
        isActive: service.isActive,
      },
    });
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
