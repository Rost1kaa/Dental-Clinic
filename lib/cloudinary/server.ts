import 'server-only';

import {v2 as cloudinary} from 'cloudinary';

let configured = false;

export type CloudinaryEnv = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

export function getCloudinaryEnvOrThrow(): CloudinaryEnv {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? '';

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary environment variables are not configured.');
  }

  return {cloudName, apiKey, apiSecret};
}

export function getCloudinaryServerClient() {
  const {cloudName, apiKey, apiSecret} = getCloudinaryEnvOrThrow();

  if (!configured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
}

export function toDoctorAssetPublicId(rawId: string): string {
  return `cyan-smile/doctors/${rawId}`;
}
