<script lang="ts">
  import { siteUrl } from '#lib/api';

  interface Props {
    title: string;
    description: string;
    path?: string;
    type?: 'website' | 'article';
    /** JSON-LD yang sudah diserialisasi dengan serializeJsonLd(). */
    jsonLd?: string;
  }

  let { title, description, path = '', type = 'website', jsonLd }: Props = $props();

  const canonical = $derived(new URL(path, siteUrl()).toString());
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content={type} />
  <meta property="og:site_name" content="JIPO Forum" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  {#if jsonLd}
    {@html `<script type="application/ld+json">${jsonLd}</script>`}
  {/if}
</svelte:head>
