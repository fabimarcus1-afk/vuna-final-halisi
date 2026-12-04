export type PreparedImage = {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewUrl: string;
};

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

export async function prepareImageForUpload(file: File, maxEdge = 1024): Promise<PreparedImage> {
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('La photo doit être inférieure à 15 Mo.');
  }
  if (file.type && !ALLOWED_UPLOAD_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Format non pris en charge. Choisissez une photo JPEG, PNG ou WebP.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') {
    const [, rawBase64 = ''] = dataUrl.split(',');
    return { base64: rawBase64, mimeType: 'image/jpeg', previewUrl: dataUrl };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format d’image non pris en charge.'));
    img.src = dataUrl;
  });

  const scale = Math.min(1, maxEdge / Math.max(image.width || 1, image.height || 1));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const [, rawBase64 = ''] = dataUrl.split(',');
    return { base64: rawBase64, mimeType: 'image/jpeg', previewUrl: dataUrl };
  }
  ctx.drawImage(image, 0, 0, width, height);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.84);
  const [, base64 = ''] = compressedUrl.split(',');
  return {
    base64,
    mimeType: 'image/jpeg',
    previewUrl: compressedUrl,
  };
}

export function captureVideoFrameAsPreparedImage(
  video: HTMLVideoElement,
  maxEdge = 800,
): PreparedImage {
  const srcWidth = video.videoWidth || 640;
  const srcHeight = video.videoHeight || 480;
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Impossible de capturer l’image de la caméra.');
  }
  ctx.drawImage(video, 0, 0, width, height);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.84);
  const [, base64 = ''] = compressedUrl.split(',');
  return {
    base64,
    mimeType: 'image/jpeg',
    previewUrl: compressedUrl,
  };
}
