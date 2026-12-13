<script lang="ts">
  import type { DiscussionSummary, Tag } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let {
    data,
  }: {
    data: {
      tag: Tag;
      discussions: DiscussionSummary[];
      nextHref: string | null;
      latestHref: string;
    };
  } = $props();
</script>

<Seo
  title={`#${data.tag.name} - JIPO Forum`}
  description={data.tag.description ?? `Diskusi dengan tag ${data.tag.name}.`}
  path={`/tags/${data.tag.slug}`}
/>

<header class="border-b border-line pb-5">
  <p class="text-xs text-muted"><a href="/tags" class="no-underline hover:text-ink">Tag</a> /</p>
  <h1 class="mt-1 text-3xl font-semibold tracking-tight">#{data.tag.name}</h1>
  {#if data.tag.description}
    <p class="mt-2 text-sm leading-6 text-muted">{data.tag.description}</p>
  {/if}
</header>

<div class="mt-4">
  {#each data.discussions as discussion}
    <DiscussionCard {discussion} />
  {:else}
    <div class="rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <p class="font-medium">Belum ada diskusi dengan tag ini.</p>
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
