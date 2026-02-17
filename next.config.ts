import createNextIntlPlugin from 'next-intl/plugin';
import type {NextConfig} from 'next';

const cloudinaryHostname = 'res.cloudinary.com';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: (() => {
      const patterns: Array<{
        protocol: 'https';
        hostname: string;
        pathname: string;
      }> = [];

      patterns.push({
        protocol: 'https',
        hostname: cloudinaryHostname,
        pathname: '/**',
      });

      return patterns;
    })(),
  },
};

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

export default withNextIntl(nextConfig);
