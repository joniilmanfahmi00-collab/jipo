import { bindings, defineConfig } from 'cf/config';

/**
 * Konfigurasi Worker web JIPO Forum (SvelteKit + adapter-cloudflare).
 * Entrypoint Worker diatur otomatis ku adapter saat build.
 *
 * `API` adalah service binding ke Worker API (jipo-api): Worker tidak boleh
 * fetch Worker lain lewat URL publik pada zone yang sama (error 1042),
 * jadi panggilan server-side memakai binding ini (lihat hooks.server.ts).
 */
export default defineConfig({
  worker: {
    name: 'jipo-web',
    compatibilityDate: '2026-11-01',
    compatibilityFlags: ['nodejs_compat'],
    observability: { enabled: true },
    env: {
      PUBLIC_API_BASE_URL: bindings.text('https://jipo-api.nazilahsyifahikmatun.workers.dev'),
      PUBLIC_SITE_URL: bindings.text('https://forum.joniilmanpahmi.online'),
      PUBLIC_UMAMI_URL: bindings.text('https://cloud.umami.is'),
      PUBLIC_UMAMI_WEBSITE_ID: bindings.text('63b2c70f-428e-4032-9341-a511871b35ea'),
      PUBLIC_TURNSTILE_SITE_KEY: bindings.text('0x4AAAAAAGtWjXU04yIN1pGD'),
      API: bindings.worker({ worker: 'jipo-api' }),
    },
  },
});
