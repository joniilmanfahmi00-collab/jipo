<script lang="ts">
  import type { Category, DiscussionSummary } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let {
    data,
  }: {
    data: {
      category: Category;
      discussions: DiscussionSummary[];
      nextHref: string | null;
      latestHref: string;
    };
  } = $props();
</script>

<Seo
  title={`${data.category.name} - JIPO Forum`}
  description={data.category.description}
  path={`/categories/${data.category.slug}`}
/>

<header class="border-b border-line pb-5">
  <p class="text-xs text-muted">
    <a href="/categories" class="no-underline hover:text-ink">Kategori</a> /
  </p>
  <h1 class="mt-1 text-3xl font-semibold tracking-tight">{data.category.name}</h1>
  <p class="mt-2 text-sm leading-6 text-muted">{data.category.description}</p>
</header>

<div class="mt-4">
  {#each data.discussions as discussion}
    <DiscussionCard {discussion} />
  {:else}
    <div class="rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <p class="font-medium">Belum ada diskusi di kategori ini.</p>
      <p class="mt-1 text-sm text-muted">Topik pertama selalu yang paling berharga.</p>
    </div>
  {/each}
</div>

{#if data.nextHref}
  <nav aria-label="Pagination" class="mt-6 flex items-center justify-between text-sm">
    <a href={data.latestHref} class="text-accent no-underline hover:underline">← Kembali ke awal</a>
    <a href={data.nextHref} class="text-accent no-underline hover:underline">
      Diskusi lebih lama →
    </a>
  </nav>
{/if}
