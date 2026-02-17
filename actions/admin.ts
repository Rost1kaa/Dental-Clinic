'use server';

import {routing, type Locale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {getCloudinaryServerClient} from '@/lib/cloudinary/server';
import {prisma} from '@/lib/prisma';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {getClientIpFromHeaders} from '@/lib/security/request-ip';
import {revalidatePath, revalidateTag} from 'next/cache';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import type {Prisma} from '@prisma/client';
import {z} from 'zod';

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

const doctorSchema = z.object({
  locale: localeSchema,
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

async function writeAuditLog(
  username: string,
  action: string,
  meta: Record<string, unknown>
) {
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

export async function createDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorSchema.safeParse({
    locale: formData.get('locale'),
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
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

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

  await assertMutationRateLimitOrRedirect(locale, '/admin/appointments', 'refresh-appointments');
  await requireAdminUser(locale);

  revalidateAppointmentViews(locale);
  redirect(`/${locale}/admin/appointments`);
}
