import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

/**
 * Upload avatar ke Cloudflare R2 (S3-compatible).
 * Env yang dibutuhkan: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 * R2_BUCKET, R2_PUBLIC_BASE_URL. Bila tidak disetel, fitur avatar nonaktif
 * (endpoint mengembalikan 503 dengan pesan jelas).
 */

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function isR2Configured(): boolean {
  return !!(
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET &&
    process.env.R2_PUBLIC_BASE_URL
  );
}

function r2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY as string,
    },
  });
}

/** Validasi tipe file avatar. Mengembalikan ekstensi bila valid. */
export function avatarExtension(contentType: string): string | null {
  return ALLOWED_TYPES[contentType] ?? null;
}

/** URL publik avatar dari path yang disimpan di DB. Null bila R2 belum disetel. */
export function avatarUrlFor(path: string | null): string | null {
  if (!path) return null;
  const base = process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, '');
  if (!base) return null;
  return `${base}/${path}`;
}

export async function uploadAvatar(
  userId: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<{ key: string; url: string }> {
  const ext = avatarExtension(contentType);
  if (!ext) throw new Error('Format gambar tidak didukung (jpeg/png/webp/gif)');
  if (bytes.length > MAX_AVATAR_BYTES) throw new Error('Ukuran gambar maksimal 2MB');
  const bucket = process.env.R2_BUCKET as string;
  const key = `avatars/${userId}.${ext}`;
  await r2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: contentType,
    }),
  );
  const url = avatarUrlFor(key);
  if (!url) throw new Error('R2 belum dikonfigurasi');
  return { key, url };
}
