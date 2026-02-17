import type {MetadataRoute} from 'next';
import {services} from '@/data/services';
import {routing} from '@/i18n/routing';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

const staticPaths = [
  '',
  '/about',
  '/services',
  '/team',
  '/pricing',
  '/testimonials',
  '/faq',
  '/contact',
  '/appointment',
  '/privacy',
  '/terms',
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const localeEntries = routing.locales.flatMap((locale) =>
    staticPaths.map((path) => ({
      url: `${baseUrl}/${locale}${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: path === '' ? 1 : 0.7,
    }))
  );

  const serviceEntries = routing.locales.flatMap((locale) =>
    services.map((service) => ({
      url: `${baseUrl}/${locale}/services/${service.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))
  );

  return [...localeEntries, ...serviceEntries];
}
