type CloudinaryUrlOptions = {
  width?: number;
  quality?: number | 'auto';
  version?: number | null;
  fit?: 'fill' | 'limit' | 'pad' | 'crop' | 'scale';
};

function getCloudName(): string {
  return process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
}

function sanitizePublicId(publicId: string): string {
  return publicId
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function buildCloudinaryImageUrl(
  publicId: string,
  options: CloudinaryUrlOptions = {}
): string {
  const cloudName = getCloudName();

  if (!cloudName || !publicId) {
    return '';
  }

  const fit = options.fit ?? 'fill';
  const widthPart = options.width ? `,w_${options.width},c_${fit},g_auto` : '';
  const quality =
    typeof options.quality === 'number' ? String(options.quality) : 'auto';
  const transform = `f_auto,q_${quality},fl_strip_profile${widthPart}`;
  const versionPrefix = options.version ? `v${options.version}/` : '';

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transform}/${versionPrefix}${sanitizePublicId(publicId)}`;
}

export function buildCloudinaryDoctorUrl(
  publicId: string,
  options: CloudinaryUrlOptions = {}
): string {
  return buildCloudinaryImageUrl(publicId, options);
}
