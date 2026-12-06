import { api } from './client';

export interface UploadResponse {
  url: string;
  thumbnailUrl?: string;
}

/**
 * Backend signed-URL response.
 *
 * Assumed shape from `POST /admin/uploads/video/signed-url`:
 *   {
 *     uploadUrl: string,             // signed PUT URL for the video
 *     downloadUrl: string,           // final persisted URL to save on the piece
 *     thumbnailUploadUrl?: string,   // signed PUT URL for the thumbnail
 *     thumbnailDownloadUrl?: string, // final persisted URL for the thumbnail
 *     expiresInSeconds?: number
 *   }
 *
 * Several alternative names are also accepted (videoUploadUrl, videoUrl, publicUrl, etc.)
 * to be forgiving of small contract differences. If your backend uses a totally different
 * shape, adjust the normaliser at the bottom of this file.
 */
interface RawSignedUrlResponse {
  uploadUrl?: string;
  downloadUrl?: string;
  thumbnailUploadUrl?: string;
  thumbnailDownloadUrl?: string;

  videoUploadUrl?: string;
  videoDownloadUrl?: string;
  videoUrl?: string;
  publicUrl?: string;
  thumbnailUrl?: string;
  thumbnailPublicUrl?: string;
  thumbUploadUrl?: string;
  thumbDownloadUrl?: string;

  video?: { uploadUrl?: string; downloadUrl?: string; url?: string };
  thumbnail?: { uploadUrl?: string; downloadUrl?: string; url?: string };
}

interface NormalisedSigned {
  videoUploadUrl: string;
  videoDownloadUrl: string;
  thumbnailUploadUrl?: string;
  thumbnailDownloadUrl?: string;
}

export const SIGNED_URL_PATH =
  import.meta.env.VITE_VIDEO_SIGNED_URL_PATH ?? '/admin/uploads/video/signed-url';

export async function uploadVideo(
  file: File,
  thumbnailBlob?: Blob | null,
  onProgress?: (pct: number) => void,
): Promise<UploadResponse> {
  const wantThumbnail = !!thumbnailBlob;

  // 1. Ask the backend for signed URLs.
  const { data: raw } = await api.post<RawSignedUrlResponse>(SIGNED_URL_PATH, {
    contentType: file.type || 'video/mp4',
    thumbnailContentType: wantThumbnail ? thumbnailBlob!.type || 'image/jpeg' : undefined,
  });
  const signed = normaliseSigned(raw);

  if (!signed.videoUploadUrl || !signed.videoDownloadUrl) {
    throw new Error('Signed URL response is missing video upload/download URL.');
  }

  const hasThumbnailUrls = !!(signed.thumbnailUploadUrl && signed.thumbnailDownloadUrl);
  const videoShare = wantThumbnail && hasThumbnailUrls ? 0.9 : 1;

  // 2. PUT the video bytes directly to the signed URL.
  await putToSignedUrl(
    signed.videoUploadUrl,
    file,
    file.type || 'video/mp4',
    (pct) => onProgress?.(Math.round(pct * videoShare)),
  );

  // 3. PUT the thumbnail if we got a slot for it.
  if (wantThumbnail && hasThumbnailUrls) {
    await putToSignedUrl(
      signed.thumbnailUploadUrl!,
      thumbnailBlob!,
      thumbnailBlob!.type || 'image/jpeg',
      (pct) => onProgress?.(Math.round(videoShare * 100 + pct * (1 - videoShare))),
    );
  }

  onProgress?.(100);

  return {
    url: signed.videoDownloadUrl,
    thumbnailUrl: signed.thumbnailDownloadUrl,
  };
}

function putToSignedUrl(
  url: string,
  body: Blob,
  contentType: string,
  onProgress?: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    // GCS requires the Content-Type sent here to match the one used to sign the URL.
    // Do NOT add Authorization — the signed URL itself authorises the upload.
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (e) => {
      if (!onProgress || !e.lengthComputable) return;
      onProgress((e.loaded / e.total) * 100);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else
        reject(
          new Error(
            `Upload PUT to storage failed (${xhr.status}). ${xhr.responseText?.slice(0, 200) ?? ''}`,
          ),
        );
    };
    xhr.onerror = () =>
      reject(new Error('Network error during upload — check the bucket\'s CORS config.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out.'));
    xhr.send(body);
  });
}

function normaliseSigned(raw: RawSignedUrlResponse): NormalisedSigned {
  const videoUploadUrl =
    raw.uploadUrl ?? raw.videoUploadUrl ?? raw.video?.uploadUrl ?? '';
  const videoDownloadUrl =
    raw.downloadUrl ??
    raw.videoDownloadUrl ??
    raw.videoUrl ??
    raw.publicUrl ??
    raw.video?.downloadUrl ??
    raw.video?.url ??
    '';
  const thumbnailUploadUrl =
    raw.thumbnailUploadUrl ?? raw.thumbUploadUrl ?? raw.thumbnail?.uploadUrl;
  const thumbnailDownloadUrl =
    raw.thumbnailDownloadUrl ??
    raw.thumbDownloadUrl ??
    raw.thumbnailUrl ??
    raw.thumbnailPublicUrl ??
    raw.thumbnail?.downloadUrl ??
    raw.thumbnail?.url;

  return {
    videoUploadUrl,
    videoDownloadUrl,
    thumbnailUploadUrl,
    thumbnailDownloadUrl,
  };
}

/** Extract a JPEG thumbnail from a video file at the given timestamp (seconds). */
export async function extractVideoThumbnail(
  file: File,
  atSecond = 1,
): Promise<{ dataUrl: string; blob: Blob } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';

    const cleanup = () => URL.revokeObjectURL(url);

    video.onloadedmetadata = () => {
      const t = Math.min(atSecond, Math.max(0.1, (video.duration || 1) * 0.25));
      try {
        video.currentTime = t;
      } catch {
        resolve(null);
        cleanup();
      }
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        const w = video.videoWidth || 480;
        const h = video.videoHeight || 854;
        const max = 720;
        const ratio = Math.min(1, max / Math.max(w, h));
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          cleanup();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(null);
              cleanup();
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              resolve({ dataUrl: reader.result as string, blob });
              cleanup();
            };
            reader.onerror = () => {
              resolve(null);
              cleanup();
            };
            reader.readAsDataURL(blob);
          },
          'image/jpeg',
          0.85,
        );
      } catch {
        resolve(null);
        cleanup();
      }
    };
    video.onerror = () => {
      resolve(null);
      cleanup();
    };
  });
}
