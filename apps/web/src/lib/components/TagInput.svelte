<script lang="ts">
  let {
    initial = '',
    max = 5,
    suggestions = [],
  }: {
    initial?: string;
    max?: number;
    suggestions?: string[];
  } = $props();

  let value = $state('');
  let lastInitial: string | null = null;

  // Sinkron saat server mengembalikan nilai (mis. validasi gagal).
  $effect(() => {
    if (initial !== lastInitial) {
      value = initial;
      lastInitial = initial;
    }
  });

  const parsed = $derived(
    value
      .split(',')
      .map((tag) => tag.trim().replace(/^#+/, '').replace(/\s+/g, ' '))
      .filter((tag) => tag.length > 0)
      .filter(
        (tag, index, list) =>
          list.findIndex((t) => t.toLowerCase() === tag.toLowerCase()) === index,
      ),
  );

  const overLimit = $derived(parsed.length > max);
</script>

<div>
  <label for="tags-input" class="mb-1 block text-sm font-medium">
    Tag (pisahkan koma, maks {max})
  </label>
  <input
    id="tags-input"
    type="text"
    bind:value
    placeholder="typescript, svelte, database"
    autocomplete="off"
    list="tags-suggestions"
    class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
  />
  {#if suggestions.length > 0}
    <datalist id="tags-suggestions">
      {#each suggestions as suggestion}
        <option value={suggestion}></option>
      {/each}
    </datalist>
  {/if}
  <!-- Nilai mentah dikirim; server yang mem-parse dan memvalidasi. -->
  <input type="hidden" name="tags" {value} />
  {#if parsed.length > 0}
    <div class="mt-2 flex flex-wrap gap-1.5" aria-live="polite" aria-label="Pratinjau tag">
      {#each parsed.slice(0, max) as tag}
        <span
          class="rounded-md border border-line bg-paper px-1.5 py-0.5 text-[11px] font-medium text-accent"
        >
          #{tag}
        </span>
      {/each}
      {#if overLimit}
        <span class="text-xs text-red-700">Maksimal {max} tag — kelebihan akan ditolak.</span>
      {/if}
    </div>
  {:else}
    <p class="mt-1 text-xs text-muted">
      Tag bebas - tag anyar otomatis dibuat. Conto: typescript, svelte, askjipo
    </p>
  {/if}
</div>
