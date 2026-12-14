import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Environment web yang dibaca saat runtime (bukan di-inline saat build).
 * Diakses lewat `$app/env/public`.
 */
export const variables = defineEnvVars({
  PUBLIC_API_BASE_URL: {
    public: true,
    schema: (value) => value ?? 'http://localhost:8787',
    description: 'Base URL API JIPO yang dipakai untuk fetch server-side.',
  },
  PUBLIC_SITE_URL: {
    public: true,
    schema: (value) => value ?? 'http://localhost:5173',
    description: 'URL kanonis situs untuk metadata SEO, sitemap, dan robots.',
  },
  PUBLIC_UMAMI_URL: {
    public: true,
    schema: (value) => value || undefined,
    description: 'Base URL instance Umami (opsional; analytics mati bila kosong).',
  },
  PUBLIC_UMAMI_WEBSITE_ID: {
    public: true,
    schema: (value) => value || undefined,
    description: 'Website ID Umami (opsional; analytics mati bila kosong).',
  },
  PUBLIC_TURNSTILE_SITE_KEY: {
    public: true,
    schema: (value) => value || undefined,
    description: 'Site key Turnstile (opsional; widget anti-bot tampil bila diisi).',
  },
});
