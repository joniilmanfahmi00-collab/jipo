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
      PUBLIC_SITE_URL: bindings.text('https://jipo-web.nazilahsyifahikmatun.workers.dev'),
      API: bindings.worker({ worker: 'jipo-api' }),
    },
  },
});
