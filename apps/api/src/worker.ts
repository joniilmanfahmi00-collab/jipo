/**
 * Cloudflare Workers entrypoint (M0, persiapan).
 *
 * Status: BELUM dipakai untuk deploy. Auth lokal (scrypt via node:crypto)
 * tidak kompatibel dengan runtime Workers. Deploy Workers dilakukan setelah
 * migrasi ke Supabase Auth (M2-penuh), saat itu file ini menjadi `main`.
 *
 * Dev lokal tetap memakai `pnpm dev` (@hono/node-server).
 */
import { app } from './app';

export default app;
