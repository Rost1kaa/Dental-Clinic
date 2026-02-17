import {NextRequest, NextResponse} from 'next/server';
import {getAdminCredentialsOrNull} from '@/lib/auth/config';
import {ADMIN_SESSION_COOKIE} from '@/lib/auth/constants';
import {isValidCsrfTokenForRequest} from '@/lib/auth/csrf';
import {getAdminSessionFromCookieValue} from '@/lib/auth/session';
import {getCloudinaryServerClient, toDoctorAssetPublicId} from '@/lib/cloudinary/server';
import {buildCloudinaryDoctorUrl} from '@/lib/cloudinary/url';
import {applyRateLimit} from '@/lib/security/rate-limit';
import {getClientIpFromRequest} from '@/lib/security/request-ip';
import sharp from 'sharp';
import type {UploadApiResponse} from 'cloudinary';
import {z} from 'zod';

export const runtime = 'nodejs';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_EDGE = 2200;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const uploadSchema = z.object({
  doctorId: z.string().uuid().optional().or(z.literal('')),
});

function sanitizePathSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 64);
}

function forbiddenResponse() {
  return NextResponse.json({ok: false, message: 'Forbidden'}, {status: 403});
}

function unauthorizedResponse() {
  return NextResponse.json({ok: false, message: 'Unauthorized'}, {status: 401});
}

function getCurrentAdminUsername(request: NextRequest): string | null {
  const configuredAdmin = getAdminCredentialsOrNull();
  if (!configuredAdmin) {
    return null;
  }

  const session = getAdminSessionFromCookieValue(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value
  );
  if (!session) {
    return null;
  }

  if (session.username.toLowerCase() !== configuredAdmin.username.toLowerCase()) {
    return null;
  }

  return session.username;
}

function methodNotAllowed() {
  return NextResponse.json({ok: false, message: 'Method not allowed'}, {status: 405});
}

async function uploadDoctorPhotoToCloudinary(
  imageBuffer: Buffer,
  publicId: string
): Promise<UploadApiResponse> {
  const cloudinary = getCloudinaryServerClient();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        overwrite: true,
        invalidate: true,
        resource_type: 'image',
        type: 'upload',
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Upload failed'));
          return;
        }

        resolve(result);
      }
    );

    stream.end(imageBuffer);
  });
}

export function GET() {
  return methodNotAllowed();
}

export async function POST(request: NextRequest) {
  const adminUsername = getCurrentAdminUsername(request);
  if (!adminUsername) {
    return unauthorizedResponse();
  }

  const csrfToken = request.headers.get('x-csrf-token');
  if (!isValidCsrfTokenForRequest(request, csrfToken)) {
    return forbiddenResponse();
  }

  const ip = getClientIpFromRequest(request);
  const rateLimit = applyRateLimit({
    key: `admin-doctor-upload:${adminUsername.toLowerCase()}:${ip}`,
    limit: RATE_LIMIT_MAX_REQUESTS,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {ok: false, message: 'Too many requests. Please try again later.'},
      {status: 429}
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ok: false, message: 'Invalid upload payload'}, {status: 400});
  }

  const parsedMeta = uploadSchema.safeParse({
    doctorId: formData.get('doctorId'),
  });

  if (!parsedMeta.success) {
    return NextResponse.json({ok: false, message: 'Invalid upload payload'}, {status: 400});
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ok: false, message: 'Photo file is required'}, {status: 400});
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ok: false, message: 'Invalid file type'}, {status: 400});
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      {ok: false, message: 'File is too large. Maximum size is 5MB.'},
      {status: 400}
    );
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  let normalizedBuffer: Buffer;
  let metadata: sharp.Metadata;

  try {
    normalizedBuffer = await sharp(inputBuffer, {failOn: 'error'})
      .rotate()
      .resize({
        width: MAX_IMAGE_EDGE,
        height: MAX_IMAGE_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({
        quality: 86,
        mozjpeg: true,
      })
      .toBuffer();

    metadata = await sharp(normalizedBuffer).metadata();
  } catch {
    return NextResponse.json({ok: false, message: 'Could not process image'}, {status: 400});
  }

  if (!metadata.width || !metadata.height) {
    return NextResponse.json({ok: false, message: 'Could not process image'}, {status: 400});
  }

  const rawId = sanitizePathSegment(
    parsedMeta.data.doctorId
      ? `doctor-${parsedMeta.data.doctorId}-${Date.now()}`
      : `upload-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
  );
  const publicId = toDoctorAssetPublicId(rawId);

  let uploaded: UploadApiResponse;
  try {
    uploaded = await uploadDoctorPhotoToCloudinary(normalizedBuffer, publicId);
  } catch {
    return NextResponse.json(
      {ok: false, message: 'Failed to upload image'},
      {status: 502}
    );
  }

  const photoVersion =
    typeof uploaded.version === 'number'
      ? uploaded.version
      : Number(uploaded.version) || null;

  const photoUrl = buildCloudinaryDoctorUrl(uploaded.public_id, {
    width: 960,
    version: photoVersion,
    fit: 'limit',
  });

  return NextResponse.json(
    {
      ok: true,
      photoPublicId: uploaded.public_id,
      photoVersion,
      photoUrl,
      width: metadata.width,
      height: metadata.height,
    },
    {status: 200}
  );
}
