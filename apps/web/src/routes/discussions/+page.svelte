<script lang="ts">
  import type { Category, DiscussionSummary } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let {
    data,
  }: {
    data: {
      discussions: DiscussionSummary[];
      categories: Category[];
      activeCategory: string | null;
      activeTag: string | null;
      nextHref: string | null;
      latestHref: string;
    };
  } = $props();

  const activeCategoryName = $derived(
    data.categories.find((category) => category.slug === data.activeCategory)?.name ?? null,
  );
</script>

<Seo
  title={activeCategoryName
    ? `${activeCategoryName} - Diskusi - JIPO Forum`
    : 'Diskusi - JIPO Forum'}
  description="Daftar diskusi teknis komunitas engineer Indonesia."
  path="/discussions"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Diskusi</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Pertanyaan, pengalaman, dan solusi dari komunitas engineer Indonesia.
  </p>
</header>

<nav aria-label="Filter kategori" class="mt-5 flex flex-wrap gap-2 text-sm">
  <a
    href="/discussions"
    class="rounded-full border px-3 py-1 no-underline {data.activeCategory === null
      ? 'border-accent bg-accent text-white'
      : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-accent'}"
  >
    Semua
  </a>
  {#each data.categories as category}
    <a
      href={`/discussions?category=${category.slug}`}
      class="rounded-full border px-3 py-1 no-underline {data.activeCategory === category.slug
        ? 'border-accent bg-accent text-white'
        : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-accent'}"
    >
      {category.name}
    </a>
  {/each}
</nav>

{#if data.activeTag}
  <p class="mt-4 text-sm text-muted">
    Menampilkan diskusi dengan tag <span class="font-medium text-ink">#{data.activeTag}</span>.
    <a href="/discussions" class="text-accent">Hapus filter</a>
  </p>
{/if}

<div class="mt-4">
  {#each data.discussions as discussion}
    <DiscussionCard {discussion} />
  {:else}
    <div class="rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <p class="font-medium">Belum ada diskusi di sini.</p>
      <p class="mt-1 text-sm text-muted">
        Jadilah yang pertama membuka topik setelah masuk sebagai anggota.
      </p>
    </div>
  {/each}
</div>

{#if data.nextHref || data.latestHref !== '/discussions'}
  <nav aria-label="Pagination" class="mt-6 flex items-center justify-between text-sm">
    {#if data.latestHref !== '/discussions'}
      <a href={data.latestHref} class="text-accent no-underline hover:underline">
        ← Kembali ke awal
      </a>
    {:else}
      <span></span>
    {/if}
    {#if data.nextHref}
      <a href={data.nextHref} class="text-accent no-underline hover:underline">
        Diskusi lebih lama →
      </a>
    {/if}
  </nav>
{/if}
