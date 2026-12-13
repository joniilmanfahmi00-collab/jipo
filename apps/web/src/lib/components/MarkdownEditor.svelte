<script lang="ts">
  import { marked } from 'marked';
  import sanitizeHtml from 'sanitize-html';

  let {
    name = 'body',
    initial = '',
    rows = 14,
    label = 'Isi (Markdown)',
    id = 'body',
    minlength = 20,
    maxlength = 60000,
    required = true,
  }: {
    name?: string;
    initial?: string;
    rows?: number;
    label?: string;
    id?: string;
    minlength?: number;
    maxlength?: number;
    required?: boolean;
  } = $props();

  let text = $state('');
  let lastInitial: string | null = null;
  let tab = $state<'tulis' | 'pratinjau'>('tulis');

  // Sinkron saat server mengembalikan nilai (mis. validasi gagal).
  $effect(() => {
    if (initial !== lastInitial) {
      text = initial;
      lastInitial = initial;
    }
  });

  marked.setOptions({ gfm: true, breaks: false });

  const previewHtml = $derived.by(() => {
    if (!text.trim()) return '';
    try {
      const raw = marked.parse(text, { async: false }) as string;
      return sanitizeHtml(raw, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          'img',
          'h1',
          'h2',
          'del',
          'table',
          'thead',
          'tbody',
          'tr',
          'th',
          'td',
        ]),
        allowedAttributes: {
          a: ['href', 'title'],
          img: ['src', 'alt', 'title'],
          code: ['class'],
          th: ['align'],
          td: ['align'],
        },
        allowedSchemes: ['http', 'https', 'mailto'],
      });
    } catch {
      return '';
    }
  });
</script>

<div>
  <div class="mb-1 flex items-center justify-between">
    <label for={id} class="block text-sm font-medium">{label}</label>
    <div class="flex gap-1 text-xs" role="tablist" aria-label="Mode editor">
      <button
        type="button"
        role="tab"
        aria-selected={tab === 'tulis'}
        onclick={() => (tab = 'tulis')}
        class="rounded-md px-2 py-1 {tab === 'tulis'
          ? 'bg-accent-soft font-medium text-accent'
          : 'text-muted hover:text-ink'}"
      >
        Tulis
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === 'pratinjau'}
        onclick={() => (tab = 'pratinjau')}
        class="rounded-md px-2 py-1 {tab === 'pratinjau'
          ? 'bg-accent-soft font-medium text-accent'
          : 'text-muted hover:text-ink'}"
      >
        Pratinjau
      </button>
    </div>
  </div>

  <textarea
    {id}
    {name}
    {rows}
    {required}
    {minlength}
    {maxlength}
    bind:value={text}
    placeholder="Tulis dengan Markdown. Blok kode memakai ```bahasa … ```"
    class="w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-accent {tab ===
    'pratinjau'
      ? 'hidden'
      : ''}"></textarea>

  {#if tab === 'pratinjau'}
    <div
      class="prose-jipo min-h-40 rounded-lg border border-line bg-paper px-4 py-3"
      role="tabpanel"
      aria-label="Pratinjau Markdown"
    >
      {#if previewHtml}
        {@html previewHtml}
      {:else}
        <p class="text-sm text-muted">Belum ada isi untuk dipratinjau.</p>
      {/if}
    </div>
  {/if}
</div>
