<script lang="ts">
  let { tag }: { tag: { slug: string; name: string } } = $props();
</script>

<a
  href={`/tags/${tag.slug}`}
  class="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted no-underline hover:border-accent/40 hover:text-accent"
>
  #{tag.name}
</a>
