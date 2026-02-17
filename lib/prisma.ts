import 'server-only';

import {PrismaClient} from '@prisma/client';

function bootstrapPrismaDatasourceEnv(): void {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const directUrl = process.env.DIRECT_URL?.trim();
  const fallback =
    directUrl ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    '';

  if (!databaseUrl && fallback) {
    process.env.DATABASE_URL = fallback;
  }

  if (!process.env.DIRECT_URL && process.env.DATABASE_URL) {
    process.env.DIRECT_URL = process.env.DATABASE_URL;
  }
}

bootstrapPrismaDatasourceEnv();

declare global {
  var __cyanSmilePrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__cyanSmilePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__cyanSmilePrisma = prisma;
}
