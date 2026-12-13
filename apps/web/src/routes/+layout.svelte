<script lang="ts">
  import '../app.css';
  import SiteFooter from '#lib/components/SiteFooter.svelte';
  import SiteHeader from '#lib/components/SiteHeader.svelte';

  let { data, children } = $props();
</script>

<div class="flex min-h-dvh flex-col">
  <SiteHeader user={data.user} />
  <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
    {@render children()}
  </main>
  <SiteFooter />
</div>
