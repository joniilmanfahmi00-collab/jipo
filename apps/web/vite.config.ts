import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      preprocess: vitePreprocess(),
    }),
  ],
  // sanitize-html (CJS) membutuhkan htmlparser2 yang ESM-only. Tanpa
  // noExternal, serverless function meng-require modul ESM → ERR_REQUIRE_ESM.
  // Dengan dibundel, Vite menangani interop CJS→ESM dengan benar.
  ssr: {
    noExternal: ['sanitize-html'],
  },
});
