'use server';

import {routing, type Locale} from '@/i18n/routing';
import {requireAdminUser} from '@/lib/auth/require-admin';
import {getCloudinaryServerClient} from '@/lib/cloudinary/server';
import {prisma} from '@/lib/prisma';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {getClientIpFromHeaders} from '@/lib/security/request-ip';
import {isSameOriginServerAction} from '@/lib/security/same-origin';
import {revalidatePath} from 'next/cache';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import type {Prisma} from '@prisma/client';
import {z} from 'zod';

const ADMIN_MUTATION_WINDOW_MS = 10 * 60 * 1000;
const ADMIN_MUTATION_MAX_REQUESTS = 40;

const localeSchema = z.union([z.literal('ka'), z.literal('en')]);

const doctorSchema = z.object({
  locale: localeSchema,
  nameKa: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  titleKa: z.string().trim().min(2).max(160),
  titleEn: z.string().trim().min(2).max(160),
  bioKa: z.string().trim().max(2200).optional().or(z.literal('')),
  bioEn: z.string().trim().max(2200).optional().or(z.literal('')),
  photoUrl: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal(''))
    .refine((value) => {
      if (!value) {
        return true;
      }

      return /^https?:\/\//i.test(value) || /^[a-zA-Z0-9/_-]+$/.test(value);
    }, 'Invalid photo URL'),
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

function revalidateDoctorViews(locale: Locale): void {
  revalidatePath(`/${locale}/admin/doctors`);
  revalidatePath('/ka/team');
  revalidatePath('/en/team');
  revalidatePath('/ka');
  revalidatePath('/en');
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

async function assertSameOriginOrRedirect(locale: Locale, redirectPath: string): Promise<void> {
  const valid = await isSameOriginServerAction();
  if (!valid) {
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

function extractCloudinaryPublicId(photoUrl: string | null): string | null {
  if (!photoUrl) {
    return null;
  }

  if (/^[a-zA-Z0-9/_-]+$/.test(photoUrl)) {
    return photoUrl;
  }

  try {
    const url = new URL(photoUrl);
    if (!url.hostname.includes('res.cloudinary.com')) {
      return null;
    }

    const marker = '/image/upload/';
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex < 0) {
      return null;
    }

    let value = decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
    value = value.replace(/^v\d+\//, '');
    value = value.replace(/\.[a-zA-Z0-9]+$/, '');

    return value || null;
  } catch {
    return null;
  }
}

async function deleteCloudinaryAssetIfExists(photoUrl: string | null): Promise<void> {
  const publicId = extractCloudinaryPublicId(photoUrl);
  if (!publicId) {
    return;
  }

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

export async function createDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorSchema.safeParse({
    locale: formData.get('locale'),
    nameKa: formData.get('nameKa'),
    nameEn: formData.get('nameEn'),
    titleKa: formData.get('titleKa'),
    titleEn: formData.get('titleEn'),
    bioKa: formData.get('bioKa'),
    bioEn: formData.get('bioEn'),
    photoUrl: formData.get('photoUrl'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

  await assertSameOriginOrRedirect(parsed.data.locale, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'create-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  try {
    const created = await prisma.doctor.create({
      data: {
        nameKa: parsed.data.nameKa,
        nameEn: parsed.data.nameEn,
        titleKa: parsed.data.titleKa,
        titleEn: parsed.data.titleEn,
        bioKa: parsed.data.bioKa || null,
        bioEn: parsed.data.bioEn || null,
        photoUrl: parsed.data.photoUrl || null,
      },
    });

    await writeAuditLog(username, 'doctor.create', {doctorId: created.id});
  } catch (error) {
    console.error('[admin.actions] Failed to create doctor', error);
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  revalidateDoctorViews(parsed.data.locale);
  redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'created'));
}

export async function updateDoctorAction(formData: FormData): Promise<void> {
  const parsed = doctorUpdateSchema.safeParse({
    id: formData.get('id'),
    locale: formData.get('locale'),
    nameKa: formData.get('nameKa'),
    nameEn: formData.get('nameEn'),
    titleKa: formData.get('titleKa'),
    titleEn: formData.get('titleEn'),
    bioKa: formData.get('bioKa'),
    bioEn: formData.get('bioEn'),
    photoUrl: formData.get('photoUrl'),
  });

  const locale = getLocaleFromInput(formData.get('locale'));

  if (!parsed.success) {
    redirect(buildStatusPath(`/${locale}/admin/doctors`, 'validation'));
  }

  await assertSameOriginOrRedirect(parsed.data.locale, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'update-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  let previousPhotoUrl: string | null = null;

  try {
    const existing = await prisma.doctor.findUnique({
      where: {id: parsed.data.id},
      select: {photoUrl: true},
    });

    previousPhotoUrl = existing?.photoUrl ?? null;

    await prisma.doctor.update({
      where: {id: parsed.data.id},
      data: {
        nameKa: parsed.data.nameKa,
        nameEn: parsed.data.nameEn,
        titleKa: parsed.data.titleKa,
        titleEn: parsed.data.titleEn,
        bioKa: parsed.data.bioKa || null,
        bioEn: parsed.data.bioEn || null,
        photoUrl: parsed.data.photoUrl || null,
      },
    });

    await writeAuditLog(username, 'doctor.update', {doctorId: parsed.data.id});
  } catch (error) {
    console.error('[admin.actions] Failed to update doctor', error);
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  if (previousPhotoUrl && previousPhotoUrl !== (parsed.data.photoUrl || null)) {
    await deleteCloudinaryAssetIfExists(previousPhotoUrl);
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

  await assertSameOriginOrRedirect(parsed.data.locale, '/admin/doctors');
  await assertMutationRateLimitOrRedirect(parsed.data.locale, '/admin/doctors', 'delete-doctor');
  const {username} = await requireAdminUser(parsed.data.locale);

  let photoUrl: string | null = null;

  try {
    const existing = await prisma.doctor.findUnique({
      where: {id: parsed.data.id},
      select: {photoUrl: true},
    });

    photoUrl = existing?.photoUrl ?? null;

    await prisma.doctor.delete({
      where: {id: parsed.data.id},
    });

    await writeAuditLog(username, 'doctor.delete', {doctorId: parsed.data.id});
  } catch (error) {
    console.error('[admin.actions] Failed to delete doctor', error);
    redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'saveError'));
  }

  if (photoUrl) {
    await deleteCloudinaryAssetIfExists(photoUrl);
  }

  revalidateDoctorViews(parsed.data.locale);
  redirect(buildStatusPath(`/${parsed.data.locale}/admin/doctors`, 'deleted'));
}

export async function touchAppointmentsRefreshAction(formData: FormData): Promise<void> {
  const locale = getLocaleFromInput(formData.get('locale'));

  await assertSameOriginOrRedirect(locale, '/admin/appointments');
  await assertMutationRateLimitOrRedirect(locale, '/admin/appointments', 'refresh-appointments');
  await requireAdminUser(locale);

  revalidateAppointmentViews(locale);
  redirect(`/${locale}/admin/appointments`);
}
