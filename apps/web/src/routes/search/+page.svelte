<script lang="ts">
  import type { SearchResult } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let { data }: { data: { q: string; results: SearchResult[]; errorMessage: string | null } } =
    $props();
</script>

<Seo
  title={data.q ? `Cari: ${data.q} - JIPO Forum` : 'Pencarian - JIPO Forum'}
  description="Cari diskusi teknis di JIPO Forum."
  path="/search"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Pencarian</h1>
  <form method="GET" class="mt-4 flex max-w-xl gap-2">
    <label for="q" class="sr-only">Kata kunci</label>
    <input
      id="q"
      name="q"
      type="search"
      value={data.q}
      minlength={2}
      maxlength={100}
      placeholder="postgres, svelte, docker…"
      class="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
    />
    <button
      type="submit"
      class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong"
    >
      Cari
    </button>
  </form>
</header>

{#if data.errorMessage}
  <p class="mt-6 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
    {data.errorMessage}
  </p>
{:else if data.q}
  <p class="mt-6 text-sm text-muted">
    {data.results.length} hasil untuk <span class="font-medium text-ink">“{data.q}”</span>
  </p>
  <div class="mt-2">
    {#each data.results as discussion}
      <DiscussionCard {discussion} />
    {:else}
      <div class="mt-4 rounded-xl border border-dashed border-line px-6 py-16 text-center">
        <p class="font-medium">Tidak ada hasil.</p>
        <p class="mt-1 text-sm text-muted">Coba kata kunci yang lebih umum atau periksa ejaan.</p>
      </div>
    {/each}
  </div>
{:else}
  <p class="mt-6 text-sm text-muted">
    Cari judul, isi diskusi, atau nama tag. Minimal dua karakter.
  </p>
{/if}
