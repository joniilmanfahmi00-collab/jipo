<script lang="ts">
  import type { Tag } from '@jipo/contracts';
  import Seo from '#lib/components/Seo.svelte';

  let { data }: { data: { tags: Tag[] } } = $props();
</script>

<Seo
  title="Tag - JIPO Forum"
  description="Jelajahi diskusi berdasarkan topik: TypeScript, PostgreSQL, Svelte, Docker, keamanan, dan lainnya."
  path="/tags"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Tag</h1>
  <p class="mt-2 text-sm leading-6 text-muted">Topik spesifik yang dibahas komunitas.</p>
</header>

<ul class="mt-6 flex flex-wrap gap-2">
  {#each data.tags as tag}
    <li>
      <a
        href={`/tags/${tag.slug}`}
        class="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm no-underline hover:border-accent/40 hover:text-accent"
      >
        <span class="font-medium">#{tag.name}</span>
        <span class="text-xs text-muted">{tag.discussionCount}</span>
      </a>
    </li>
  {/each}
</ul>
