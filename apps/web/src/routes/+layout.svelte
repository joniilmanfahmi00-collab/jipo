<script lang="ts">
  import '../app.css';
  import { PUBLIC_UMAMI_URL, PUBLIC_UMAMI_WEBSITE_ID } from '$app/env/public';
  import SiteFooter from '#lib/components/SiteFooter.svelte';
  import SiteHeader from '#lib/components/SiteHeader.svelte';

  let { data, children } = $props();

  const analyticsOn = $derived(!!PUBLIC_UMAMI_URL && !!PUBLIC_UMAMI_WEBSITE_ID);
</script>

<svelte:head>
  {#if analyticsOn}
    <script
      defer
      src="{PUBLIC_UMAMI_URL}/script.js"
      data-website-id={PUBLIC_UMAMI_WEBSITE_ID}
    ></script>
  {/if}
</svelte:head>

<div class="flex min-h-dvh flex-col">
  <a
    href="#konten"
    class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-1.5 focus:text-sm focus:text-white"
  >
    Lewati ke konten
  </a>
  <SiteHeader user={data.user} />
  <main id="konten" class="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
    {@render children()}
  </main>
  <SiteFooter />
</div>
