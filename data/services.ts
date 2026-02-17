import type {Service} from './types';

export const services: Service[] = [
  {
    slug: 'preventive-checkup',
    translationKey: 'preventive',
    icon: 'shield',
    priceRange: '80-140 GEL',
    durationMinutes: 45,
    featured: true,
  },
  {
    slug: 'professional-cleaning',
    translationKey: 'cleaning',
    icon: 'sparkle',
    priceRange: '120-220 GEL',
    durationMinutes: 60,
    featured: true,
  },
  {
    slug: 'dental-implants',
    translationKey: 'implants',
    icon: 'implant',
    priceRange: '1800-4200 GEL',
    durationMinutes: 90,
    featured: true,
  },
  {
    slug: 'root-canal-treatment',
    translationKey: 'rootCanal',
    icon: 'tooth',
    priceRange: '450-980 GEL',
    durationMinutes: 75,
    featured: true,
  },
  {
    slug: 'orthodontics-clear-aligners',
    translationKey: 'orthodontics',
    icon: 'smile',
    priceRange: '2200-4900 GEL',
    durationMinutes: 50,
    featured: false,
  },
  {
    slug: 'pediatric-dentistry',
    translationKey: 'pediatric',
    icon: 'child',
    priceRange: '90-260 GEL',
    durationMinutes: 40,
    featured: false,
  },
  {
    slug: 'digital-xray-3d-scan',
    translationKey: 'diagnostics',
    icon: 'scan',
    priceRange: '60-180 GEL',
    durationMinutes: 20,
    featured: false,
  },
  {
    slug: 'emergency-dental-care',
    translationKey: 'emergency',
    icon: 'emergency',
    priceRange: '150-500 GEL',
    durationMinutes: 30,
    featured: true,
  },
];

export const serviceSlugs = services.map((service) => service.slug);
