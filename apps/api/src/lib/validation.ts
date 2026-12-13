import { z } from 'zod';
import {
  BIO_MAX_LENGTH,
  DISCUSSION_BODY_MAX_LENGTH,
  DISCUSSION_BODY_MIN_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  MAX_TAGS_PER_DISCUSSION,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  REPLY_BODY_MAX_LENGTH,
  REPLY_BODY_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from '@jipo/contracts';

const usernameSchema = z
  .string()
  .min(USERNAME_MIN_LENGTH, `Username minimal ${USERNAME_MIN_LENGTH} karakter`)
  .max(USERNAME_MAX_LENGTH, `Username maksimal ${USERNAME_MAX_LENGTH} karakter`)
  .regex(
    /^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])?$/,
    'Username hanya huruf kecil, angka,strip,atau underscore',
  )
  .transform((value) => value.toLowerCase());

const emailSchema = z
  .string()
  .min(1, 'Email wajib diisi')
  .max(254, 'Email terlalu panjang')
  .email('Format email tidak valid')
  .transform((value) => value.toLowerCase().trim());

const displayNameSchema = z
  .string()
  .min(DISPLAY_NAME_MIN_LENGTH, 'Nama tampilan wajib diisi')
  .max(DISPLAY_NAME_MAX_LENGTH, `Nama tampilan maksimal ${DISPLAY_NAME_MAX_LENGTH} karakter`)
  .transform((value) => value.trim())
  .refine((value) => value.length >= DISPLAY_NAME_MIN_LENGTH, 'Nama tampilan wajib diisi');

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password minimal ${PASSWORD_MIN_LENGTH} karakter`)
  .max(PASSWORD_MAX_LENGTH, `Password maksimal ${PASSWORD_MAX_LENGTH} karakter`);

const tagSlugSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug tag tidak valid');

export const signupSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  displayName: displayNameSchema,
  password: passwordSchema,
  turnstileToken: z.string().optional(),
});

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Email atau username wajib diisi').max(254).trim(),
  password: z.string().min(1, 'Password wajib diisi').max(PASSWORD_MAX_LENGTH),
});

export const createDiscussionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(TITLE_MIN_LENGTH, `Judul minimal ${TITLE_MIN_LENGTH} karakter`)
    .max(TITLE_MAX_LENGTH, `Judul maksimal ${TITLE_MAX_LENGTH} karakter`),
  category: z.string().min(1, 'Kategori wajib dipilih'),
  tags: z.array(tagSlugSchema).max(MAX_TAGS_PER_DISCUSSION, 'Maksimal 5 tag').default([]),
  body: z
    .string()
    .trim()
    .min(DISCUSSION_BODY_MIN_LENGTH, `Isi minimal ${DISCUSSION_BODY_MIN_LENGTH} karakter`)
    .max(DISCUSSION_BODY_MAX_LENGTH, `Isi maksimal ${DISCUSSION_BODY_MAX_LENGTH} karakter`),
  status: z.enum(['draft', 'published']).default('published'),
  turnstileToken: z.string().optional(),
});

export const updateDiscussionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(TITLE_MIN_LENGTH, `Judul minimal ${TITLE_MIN_LENGTH} karakter`)
      .max(TITLE_MAX_LENGTH, `Judul maksimal ${TITLE_MAX_LENGTH} karakter`)
      .optional(),
    category: z.string().min(1).optional(),
    tags: z.array(tagSlugSchema).max(MAX_TAGS_PER_DISCUSSION, 'Maksimal 5 tag').optional(),
    body: z
      .string()
      .trim()
      .min(DISCUSSION_BODY_MIN_LENGTH, `Isi minimal ${DISCUSSION_BODY_MIN_LENGTH} karakter`)
      .max(DISCUSSION_BODY_MAX_LENGTH, `Isi maksimal ${DISCUSSION_BODY_MAX_LENGTH} karakter`)
      .optional(),
    status: z.enum(['draft', 'published']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Tidak ada perubahan');

export const createReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(REPLY_BODY_MIN_LENGTH, `Balasan minimal ${REPLY_BODY_MIN_LENGTH} karakter`)
    .max(REPLY_BODY_MAX_LENGTH, `Balasan maksimal ${REPLY_BODY_MAX_LENGTH} karakter`),
  turnstileToken: z.string().optional(),
});

export const updateReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(REPLY_BODY_MIN_LENGTH, `Balasan minimal ${REPLY_BODY_MIN_LENGTH} karakter`)
    .max(REPLY_BODY_MAX_LENGTH, `Balasan maksimal ${REPLY_BODY_MAX_LENGTH} karakter`),
});

export const createReportSchema = z.object({
  targetType: z.enum(['discussion', 'reply'], { message: 'Target laporan tidak valid' }),
  targetId: z.string().min(1, 'Target laporan wajib diisi').max(64),
  reasonCode: z.enum(
    ['spam', 'harassment', 'personal_info', 'harmful', 'copyright', 'misleading', 'other'],
    {
      message: 'Alasan laporan tidak valid',
    },
  ),
  details: z
    .string()
    .trim()
    .max(1000, 'Detail maksimal 1000 karakter')
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional(),
  turnstileToken: z.string().optional(),
});

export const updateReportStatusSchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved', 'rejected'], {
    message: 'Status laporan tidak valid',
  }),
});

export const moderateDiscussionSchema = z.object({
  status: z.enum(['published', 'locked', 'hidden'], { message: 'Status tidak valid' }),
  reason: z
    .string()
    .trim()
    .min(3, 'Alasan wajib diisi (minimal 3 karakter)')
    .max(1000, 'Alasan maksimal 1000 karakter'),
});

export const moderateReplySchema = z.object({
  status: z.enum(['visible', 'hidden'], { message: 'Status tidak valid' }),
  reason: z
    .string()
    .trim()
    .min(3, 'Alasan wajib diisi (minimal 3 karakter)')
    .max(1000, 'Alasan maksimal 1000 karakter'),
});

export const moderationNoteSchema = z.object({
  targetType: z.enum(['discussion', 'reply', 'profile', 'report'], {
    message: 'Target tidak valid',
  }),
  targetId: z.string().min(1, 'Target wajib diisi').max(64),
  reason: z
    .string()
    .trim()
    .min(3, 'Catatan wajib diisi (minimal 3 karakter)')
    .max(1000, 'Catatan maksimal 1000 karakter'),
});

export const changeRoleSchema = z.object({
  role: z.enum(['member', 'moderator', 'admin'], { message: 'Role tidak valid' }),
});

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300, 'URL terlalu panjang')
  .refine(
    (value) => value === '' || value.startsWith('https://') || value.startsWith('http://'),
    'URL harus diawali http:// atau https://',
  )
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

export const updateProfileSchema = z
  .object({
    displayName: displayNameSchema.optional(),
    bio: z
      .string()
      .trim()
      .max(BIO_MAX_LENGTH, `Bio maksimal ${BIO_MAX_LENGTH} karakter`)
      .transform((value) => (value === '' ? null : value))
      .nullable()
      .optional(),
    websiteUrl: optionalUrlSchema,
    githubUrl: optionalUrlSchema,
  })
  .refine((value) => Object.keys(value).length > 0, 'Tidak ada perubahan');

export const recoveryRequestSchema = z.object({
  email: emailSchema,
});

export const recoveryConfirmSchema = z.object({
  code: z.string().min(10, 'Kode reset tidak valid').max(2000),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  password: passwordSchema,
});

export type SignupInput = z.infer<typeof signupSchema>;
