'use server';

import {routing, type Locale} from '@/i18n/routing';
import {getAdminCredentialsOrNull} from '@/lib/auth/config';
import {isValidCsrfToken} from '@/lib/auth/csrf';
import {clearAdminSessionCookie, setAdminSessionCookie} from '@/lib/auth/session';
import {getCloudinaryServerClient} from '@/lib/cloudinary/server';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {prisma} from '@/lib/prisma';
import {getClientIpFromHeaders} from '@/lib/security/request-ip';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {headers} from 'next/headers';
import {revalidatePath, revalidateTag} from 'next/cache';
import {redirect} from 'next/navigation';
import {compare} from 'bcryptjs';
import type {Prisma} from '@prisma/client';
import {z} from 'zod';

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 6;
const ADMIN_MUTATION_WINDOW_MS = 10 * 60 * 1000;
const ADMIN_MUTATION_MAX_REQUESTS = 40;

const localeSchema = z.union([z.literal('ka'), z.literal('en')]);
const optionalDimensionSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }

    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number(value);
      return Number.isNaN(parsed) ? undefined : parsed;
    }

    return undefined;
  },
  z.number().int().positive().max(6000).optional()
);
const optionalVersionSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }

    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number(value);
      return Number.isNaN(parsed) ? undefined : parsed;
    }

    return undefined;
  },
  z.number().int().positive().max(9999999999).optional()
);

const loginSchema = z.object({
  locale: localeSchema,
  username: z.string().trim().min(2).max(200),
  password: z.string().min(8).max(120),
  csrfToken: z.string().trim().min(12),
  nextPath: z.string().trim().optional().or(z.literal('')),
});

const doctorSchema = z.object({
  locale: localeSchema,
  csrfToken: z.string().trim().min(12),
  name: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(2000).optional().or(z.literal('')),
  specialties: z.string().trim().max(1200).optional().or(z.literal('')),
  photoPublicId: z
    .string()
    .trim()
    .max(240)
    .optional()
    .or(z.literal(''))
    .refine((value) => !value || /^[a-zA-Z0-9/_-]+$/.test(value), {
      message: 'Invalid photo public id',
    }),
  photoVersion: optionalVersionSchema,
  photoWidth: optionalDimensionSchema,
  photoHeight: optionalDimensionSchema,
});

const doctorUpdateSchema = doctorSchema.extend({
  id: z.string().uuid(),
});

const doctorDeleteSchema = z.object({
  locale: localeSchema,
  csrfToken: z.string().trim().min(12),
  id: z.string().uuid(),
});

function getLocaleFromInput(input: unknown): Locale {
  if (typeof input === 'string' && routing.locales.includes(input as Locale)) {
    return input as Locale;
  }

  return routing.defaultLocale;
}

function buildStatusPath(pathname: string, status: string): string {
  const url = new URL(pathname, 'http://localhost');
  url.searchParams.set('status', status);
  return `${url.pathname}?${url.searchParams.toString()}`;
}

function sanitizeNextPath(rawPath: string, locale: Locale): string {
  if (!rawPath.startsWith(`/${locale}/admin`)) {
    return `/${locale}/admin`;
  }

  return rawPath;
}

function parseSpecialties(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .slice(0, 12);
}

async function deleteCloudinaryAssetIfExists(publicId: string): Promise<void> {
  try {
    const cloudinary = getCloudinaryServerClient();
    await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });
  } catch {
    // Ignore cleanup errors to avoid blocking admin updates.
  }
}

function revalidateDoctorViews(locale: Locale): void {
  revalidatePath(`/${locale}/admin/doctors`);
  revalidatePath(`/${locale}/team`);
  revalidatePath(`/${locale}`);
  revalidateTag('public-doctors', 'max');
}

function revalidateAppointmentViews(locale: Locale): void {
  revalidatePath(`/${locale}/admin/appointments`);
  revalidatePath(`/${locale}/admin`);
}

async function assertCsrfTokenOrRedirect(
  locale: Locale,
  csrfToken: string,
  redirectPath: string
): Promise<void> {
  const csrfValid = await isValidCsrfToken(csrfToken);
  if (!csrfValid) {
    redirect(buildStatusPath(`/${locale}${redirectPath}`, 'validation'));
  }
}

async function assertMutationRateLimitOrRedirect(
  locale: Locale,
  redirectPath: string,
  actionKey: string
): Promise<void> {
  const requestHeaders = await headers();
  const ip = getClientIpFromHeaders(requestHeaders);

  const rate = applyRateLimit({
    key: `admin-mutation:${actionKey}:${ip}`,
    limit: ADMIN_MUTATION_MAX_REQUESTS,
    windowMs: ADMIN_MUTATION_WINDOW_MS,
  });

  if (!rate.allowed) {
    redirect(buildStatusPath(`/${locale}${redirectPath}`, 'saveError'));
  }
}

async function writeAuditLog(username: string, action: string, meta: Record<string, unknown>) {
  try {
    const jsonMeta = JSON.parse(JSON.stringify(meta)) as Prisma.InputJsonValue;

    await prisma.adminAuditLog.create({
      data: {
        username,
        action,
        meta: jsonMeta,
      },
    });
  } catch {
    // Non-critical logging path.
  }
}

export async function loginAdminAction(formData: FormData): Promise<void> {
  const parsed = loginSchema.safeParse({
    locale: formData.get('locale'),
    username: formData.get('username'),
    password: formData.get('password'),
    csrfToken: formData.get('csrfToken'),
    nextPath: formData.get('nextPath'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/login`, 'validation'));
  }

  const configuredAdmin = getAdminCredentialsOrNull();
  if (!configuredAdmin) {
    redirect(buildStatusPath(`/${parsed.data.locale}/login`, 'config'));
  }

  const csrfValid = await isValidCsrfToken(parsed.data.csrfToken);
  if (!csrfValid) {
    redirect(buildStatusPath(`/${parsed.data.locale}/login`, 'validation'));
  }

  const requestHeaders = await headers();
  const ip = getClientIpFromHeaders(requestHeaders);
  const loginRate = applyRateLimit({
    key: `admin-login:${ip}:${parsed.data.username.toLowerCase()}`,
    limit: LOGIN_MAX_ATTEMPTS,
    windowMs: LOGIN_WINDOW_MS,
  });

  if (!loginRate.allowed) {
    redirect(buildStatusPath(`/${parsed.data.locale}/login`, 'invalidCredentials'));
  }

  const usernameMatches =
    parsed.data.username.toLowerCase() === configuredAdmin.username.toLowerCase();
  const passwordMatches = usernameMatches
    ? await compare(parsed.data.password, configuredAdmin.passwordHash)
    : false;

  if (!usernameMatches || !passwordMatches) {
    redirect(buildStatusPath(`/${parsed.data.locale}/login`, 'invalidCredentials'));
  }

  await setAdminSessionCookie(configuredAdmin.username);
  const nextPath = sanitizeNextPath(parsed.data.nextPath ?? '', parsed.data.locale);
  redirect(nextPath);
}

export async function logoutAdminAction(formData: FormData): Promise<void> {
  const locale = getLocaleFromInput(formData.get('locale'));
  const csrfToken = String(formData.get('csrfToken') ?? '');
  await assertCsrfTokenOrRedirect(locale, csrfToken, '/admin');

  await clearAdminSessionCookie();
  redirect(buildStatusPath(`/${locale}/login`, 'loggedOut'));
}

export async function createDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorSchema.safeParse({
    locale: formData.get('locale'),
    csrfToken: formData.get('csrfToken'),
    name: formData.get('name'),
    title: formData.get('title'),
    bio: formData.get('bio'),
    specialties: formData.get('specialties'),
    photoPublicId: formData.get('photoPublicId'),
    photoVersion: formData.get('photoVersion'),
    photoWidth: formData.get('photoWidth'),
    photoHeight: formData.get('photoHeight'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

  await assertCsrfTokenOrRedirect(parsed.data.locale, parsed.data.csrfToken, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'create-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  const photoPublicId = parsed.data.photoPublicId || null;
  const photoVersion = parsed.data.photoVersion ?? null;

  try {
    const created = await prisma.doctor.create({
      data: {
        name: parsed.data.name,
        title: parsed.data.title,
        bio: parsed.data.bio || null,
        specialties: parseSpecialties(parsed.data.specialties ?? ''),
        photoPublicId,
        photoVersion,
        photoWidth: parsed.data.photoWidth ?? null,
        photoHeight: parsed.data.photoHeight ?? null,
      },
    });

    await writeAuditLog(username, 'doctor.create', {doctorId: created.id});
  } catch {
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  revalidateDoctorViews(parsed.data.locale);
  redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'created'));
}

export async function updateDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorUpdateSchema.safeParse({
    id: formData.get('id'),
    locale: formData.get('locale'),
    csrfToken: formData.get('csrfToken'),
    name: formData.get('name'),
    title: formData.get('title'),
    bio: formData.get('bio'),
    specialties: formData.get('specialties'),
    photoPublicId: formData.get('photoPublicId'),
    photoVersion: formData.get('photoVersion'),
    photoWidth: formData.get('photoWidth'),
    photoHeight: formData.get('photoHeight'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

  await assertCsrfTokenOrRedirect(parsed.data.locale, parsed.data.csrfToken, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'update-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  const photoPublicId = parsed.data.photoPublicId || null;
  const photoVersion = parsed.data.photoVersion ?? null;

  let previousPublicId: string | null = null;

  try {
    const existing = await prisma.doctor.findUnique({
      where: {id: parsed.data.id},
      select: {photoPublicId: true},
    });

    previousPublicId = existing?.photoPublicId ?? null;

    await prisma.doctor.update({
      where: {id: parsed.data.id},
      data: {
        name: parsed.data.name,
        title: parsed.data.title,
        bio: parsed.data.bio || null,
        specialties: parseSpecialties(parsed.data.specialties ?? ''),
        photoPublicId,
        photoVersion,
        photoWidth: parsed.data.photoWidth ?? null,
        photoHeight: parsed.data.photoHeight ?? null,
      },
    });

    await writeAuditLog(username, 'doctor.update', {doctorId: parsed.data.id});
  } catch {
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  if (previousPublicId && photoPublicId && previousPublicId !== photoPublicId) {
    await deleteCloudinaryAssetIfExists(previousPublicId);
  }

  revalidateDoctorViews(parsed.data.locale);
  redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'updated'));
}

export async function deleteDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorDeleteSchema.safeParse({
    id: formData.get('id'),
    locale: formData.get('locale'),
    csrfToken: formData.get('csrfToken'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

  await assertCsrfTokenOrRedirect(parsed.data.locale, parsed.data.csrfToken, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'delete-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  let publicId: string | null = null;

  try {
    const existing = await prisma.doctor.findUnique({
      where: {id: parsed.data.id},
      select: {photoPublicId: true},
    });

    publicId = existing?.photoPublicId ?? null;

    await prisma.doctor.delete({
      where: {id: parsed.data.id},
    });

    await writeAuditLog(username, 'doctor.delete', {doctorId: parsed.data.id});
  } catch {
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  if (publicId) {
    await deleteCloudinaryAssetIfExists(publicId);
  }

  revalidateDoctorViews(parsed.data.locale);
  redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'deleted'));
}

export async function touchAppointmentsRefreshAction(formData: FormData): Promise<void> {
  const locale = getLocaleFromInput(formData.get('locale'));
  const csrfToken = String(formData.get('csrfToken') ?? '');

  await assertCsrfTokenOrRedirect(locale, csrfToken, '/admin/appointments');
  await assertMutationRateLimitOrRedirect(locale, '/admin/appointments', 'refresh-appointments');
  await requireAdminUser(locale);

  revalidateAppointmentViews(locale);
  redirect(`/${locale}/admin/appointments`);
}
