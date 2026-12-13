<script lang="ts">
  import type { Category, DiscussionSummary } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let {
    data,
  }: {
    data: { latest: DiscussionSummary[]; popular: DiscussionSummary[]; categories: Category[] };
  } = $props();
</script>

<Seo
  title="JIPO Forum - Diskusi engineer Indonesia"
  description="Forum diskusi publik untuk developer dan engineer Indonesia. Baca tanpa akun, berkontribusi dengan akun anggota."
  path="/"
/>

<section class="border-b border-line pb-10">
  <p class="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
    Komunitas engineer Indonesia
  </p>
  <h1 class="mt-3 max-w-2xl text-4xl leading-tight font-semibold tracking-tight md:text-5xl">
    Diskusi teknis yang bertahan, bukan tenggelam.
  </h1>
  <p class="mt-4 max-w-xl text-[15px] leading-7 text-muted">
    JIPO Forum adalah ruang publik untuk developer dan engineer Indonesia berbagi pengalaman,
    pertanyaan, dan solusi yang bisa ditemukan kembali. Baca bebas tanpa akun; menulis dengan akun
    anggota.
  </p>
  <div class="mt-6 flex flex-wrap gap-3">
    <a
      href="/discussions"
      class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white no-underline hover:bg-accent-strong"
    >
      Jelajahi diskusi
    </a>
    <a
      href="/login"
      class="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink no-underline hover:border-accent/40 hover:text-accent"
    >
      Gabung dan mulai menulis
    </a>
  </div>
</section>

<div class="mt-10 grid gap-12 lg:grid-cols-[1fr_300px]">
  <section aria-labelledby="terbaru">
    <div class="flex items-baseline justify-between border-b border-line pb-3">
      <h2 id="terbaru" class="text-lg font-semibold tracking-tight">Diskusi terbaru</h2>
      <a href="/discussions" class="text-sm text-accent no-underline hover:underline">
        Lihat semua
      </a>
    </div>
    {#each data.latest as discussion}
      <DiscussionCard {discussion} />
    {/each}
  </section>

  <aside class="space-y-10">
    <section aria-labelledby="populer">
      <h2 id="populer" class="text-xs font-semibold tracking-wider text-muted uppercase">
        Populer
      </h2>
      <ol class="mt-3 space-y-3">
        {#each data.popular as discussion, index}
          <li class="flex gap-3">
            <span class="font-mono text-sm text-muted/60">
              {String(index + 1).padStart(2, '0')}
            </span>
            <a
              href={`/discussions/${discussion.slug}`}
              class="text-sm leading-6 font-medium text-ink no-underline hover:text-accent"
            >
              {discussion.title}
            </a>
          </li>
        {/each}
      </ol>
    </section>

    <section aria-labelledby="kategori">
      <h2 id="kategori" class="text-xs font-semibold tracking-wider text-muted uppercase">
        Kategori
      </h2>
      <ul class="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
        {#each data.categories as category}
          <li>
            <a
              href={`/categories/${category.slug}`}
              class="flex items-center justify-between gap-3 px-4 py-2.5 text-sm no-underline hover:bg-paper"
            >
              <span class="font-medium text-ink">{category.name}</span>
              <span class="text-xs text-muted">{category.discussionCount}</span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  </aside>
</div>

<section class="mt-16 rounded-2xl border border-line bg-accent-soft px-6 py-8">
  <h2 class="text-xl font-semibold tracking-tight">Pengetahuan teknis layak untuk diarsipkan.</h2>
  <p class="mt-2 max-w-2xl text-sm leading-6 text-muted">
    Setiap diskusi punya URL permanen, kategori, tag, dan jawaban yang bisa dirujuk ulang. Mulai
    dari pertanyaan yang spesifik: konteks, versi teknologi, dan hasil yang sudah dicoba.
  </p>
  <a
    href="/login"
    class="mt-5 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white no-underline hover:bg-accent-strong"
  >
    Buat akun anggota
  </a>
</section>
