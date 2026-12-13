<script lang="ts">
  import type { Category } from '@jipo/contracts';
  import Seo from '#lib/components/Seo.svelte';

  let { data }: { data: { categories: Category[] } } = $props();
</script>

<Seo
  title="Kategori - JIPO Forum"
  description="Semua kategori diskusi teknis di JIPO Forum: backend, frontend, database, keamanan, AI, dan lainnya."
  path="/categories"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Kategori</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Pilih area rekayasa yang ingin kamu jelajahi atau tuliskan.
  </p>
</header>

<div class="mt-6 grid gap-4 sm:grid-cols-2">
  {#each data.categories as category}
    <a
      href={`/categories/${category.slug}`}
      class="group rounded-xl border border-line bg-surface p-5 no-underline transition-colors hover:border-accent/40"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-semibold text-ink group-hover:text-accent">{category.name}</h2>
        <span class="rounded-full bg-paper px-2 py-0.5 text-xs text-muted">
          {category.discussionCount} diskusi
        </span>
      </div>
      <p class="mt-2 text-sm leading-6 text-muted">{category.description}</p>
    </a>
  {/each}
</div>
