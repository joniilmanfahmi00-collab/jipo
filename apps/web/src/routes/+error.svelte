<script lang="ts">
  import { page } from '$app/state';
</script>

<div class="mx-auto max-w-xl py-20 text-center">
  <p class="font-mono text-sm text-muted">Error {page.status}</p>
  <h1 class="mt-3 text-2xl font-semibold tracking-tight">
    {page.status === 404 ? 'Halaman tidak ditemukan' : 'Ada yang tidak beres'}
  </h1>
  <p class="mt-3 text-sm leading-6 text-muted">{page.error?.message}</p>
  <a
    href="/"
    class="mt-8 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white no-underline hover:bg-accent-strong"
  >
    Kembali ke beranda
  </a>
</div>
