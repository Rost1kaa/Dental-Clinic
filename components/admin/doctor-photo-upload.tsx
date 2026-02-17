'use client';

import {buildCloudinaryDoctorUrl} from '@/lib/cloudinary/url';
import {useTranslations} from 'next-intl';
import {useEffect, useState} from 'react';

type DoctorPhotoUploadProps = {
  doctorId?: string;
  initialPhotoUrl?: string | null;
};

type UploadStatus =
  | {type: 'idle'; message: ''}
  | {type: 'success'; message: string}
  | {type: 'error'; message: string};

export function DoctorPhotoUpload({
  doctorId,
  initialPhotoUrl = null,
}: DoctorPhotoUploadProps) {
  const t = useTranslations('admin');
  const [file, setFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string>(() => {
    if (!initialPhotoUrl) {
      return '';
    }

    if (/^https?:\/\//i.test(initialPhotoUrl)) {
      return initialPhotoUrl;
    }

    return buildCloudinaryDoctorUrl(initialPhotoUrl, {
      width: 1200,
      fit: 'limit',
    });
  });
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState<UploadStatus>({type: 'idle', message: ''});
  const [temporaryPreviewUrl, setTemporaryPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setTemporaryPreviewUrl('');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setTemporaryPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const previewUrl = temporaryPreviewUrl || photoUrl;

  async function handleUpload() {
    if (!file || isUploading) {
      return;
    }

    setIsUploading(true);
    setStatus({type: 'idle', message: ''});

    try {
      const body = new FormData();
      body.set('file', file);

      if (doctorId) {
        body.set('doctorId', doctorId);
      }

      const response = await fetch('/api/admin/doctors/upload', {
        method: 'POST',
        body,
      });

      const payload = (await response.json()) as
        | {
            ok: true;
            photoUrl: string;
          }
        | {ok: false; message?: string};

      if (!response.ok || !payload.ok) {
        setStatus({type: 'error', message: t('doctorStatus.saveError')});
        return;
      }

      setPhotoUrl(payload.photoUrl);
      setFile(null);
      setStatus({type: 'success', message: t('doctorPhoto.uploadSuccess')});
    } catch {
      setStatus({type: 'error', message: t('doctorStatus.saveError')});
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium text-slate-900">{t('doctorPhoto.fileLabel')}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-full file:border-0 file:bg-cyan-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-cyan-800"
          />
        </label>

        <p className="mt-2 text-xs text-slate-600">{t('doctorPhoto.hint')}</p>

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="mt-3 rounded-full border border-cyan-300 px-4 py-2 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? t('doctorPhoto.uploading') : t('doctorPhoto.uploadButton')}
        </button>

        {status.type !== 'idle' ? (
          <p
            className={`mt-2 text-xs ${status.type === 'success' ? 'text-emerald-700' : 'text-rose-700'}`}
            role="status"
          >
            {status.message}
          </p>
        ) : null}
      </div>

      {previewUrl ? (
        <div
          role="img"
          aria-label={t('doctorPhoto.previewAlt')}
          className="h-32 w-32 rounded-xl border border-cyan-100"
          style={{
            backgroundImage: `url(${previewUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      ) : null}

      <input type="hidden" name="photoUrl" value={photoUrl} readOnly />
    </div>
  );
}
