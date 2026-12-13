<script lang="ts">
  import { enhance } from '$app/forms';
  import type { Category, Tag } from '@jipo/contracts';
  import Seo from '#lib/components/Seo.svelte';

  let {
    data,
    form,
  }: {
    data: { categories: Category[]; tags: Tag[] };
    form?: {
      message?: string;
      values?: { title: string; category: string; tags: string[]; body: string; status: string };
      fieldErrors?: Record<string, string>;
    } | null;
  } = $props();

  let pending = $state(false);
  const values = $derived(
    form?.values ?? { title: '', category: '', tags: [], body: '', status: 'published' },
  );
</script>

<Seo
  title="Tulis diskusi - JIPO Forum"
  description="Buat diskusi baru di JIPO Forum."
  path="/discussions/new"
/>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-3xl">
  <p class="text-xs text-muted">
    <a href="/discussions" class="no-underline hover:text-ink">Diskusi</a> / baru
  </p>
  <h1 class="mt-1 text-3xl font-semibold tracking-tight">Tulis diskusi</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Judul yang jelas, konteks yang cukup: masalah, lingkungan, versi teknologi, dan usaha yang sudah
    dicoba.
  </p>

  <form
    method="POST"
    class="mt-6 space-y-5 rounded-2xl border border-line bg-surface p-6"
    use:enhance={() => {
      pending = true;
      return async ({ update }) => {
        pending = false;
        await update();
      };
    }}
  >
    {#if form?.message}
      <p
        role="alert"
        class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
      >
        {form.message}
      </p>
    {/if}

    <div>
      <label for="title" class="mb-1 block text-sm font-medium">Judul</label>
      <input
        id="title"
        name="title"
        type="text"
        required
        minlength={12}
        maxlength={180}
        value={values.title}
        placeholder="Contoh: Cara aman menyimpan token sesi di SvelteKit?"
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {#if form?.fieldErrors?.title}<p class="mt-1 text-xs text-red-700">
          {form.fieldErrors.title}
        </p>{/if}
    </div>

    <div class="grid gap-5 md:grid-cols-2">
      <div>
        <label for="category" class="mb-1 block text-sm font-medium">Kategori</label>
        <select
          id="category"
          name="category"
          required
          value={values.category}
          class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="">Pilih kategori…</option>
          {#each data.categories as category}
            <option value={category.slug}>{category.name}</option>
          {/each}
        </select>
        {#if form?.fieldErrors?.category}<p class="mt-1 text-xs text-red-700">
            {form.fieldErrors.category}
          </p>{/if}
      </div>

      <fieldset>
        <legend class="mb-1 text-sm font-medium">Status</legend>
        <div class="flex gap-4 text-sm">
          <label class="flex items-center gap-2">
            <input
              type="radio"
              name="status"
              value="published"
              checked={values.status !== 'draft'}
            />
            Terbitkan
          </label>
          <label class="flex items-center gap-2">
            <input type="radio" name="status" value="draft" checked={values.status === 'draft'} />
            Draft
          </label>
        </div>
      </fieldset>
    </div>

    <fieldset>
      <legend class="mb-1 text-sm font-medium">Tag (maksimal 5)</legend>
      <div class="flex flex-wrap gap-2">
        {#each data.tags as tag}
          <label
            class="cursor-pointer rounded-full border px-3 py-1 text-xs has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent"
          >
            <input
              type="checkbox"
              name="tags"
              value={tag.slug}
              checked={values.tags.includes(tag.slug)}
              class="sr-only"
            />
            #{tag.name}
          </label>
        {/each}
      </div>
    </fieldset>

    <div>
      <label for="body" class="mb-1 block text-sm font-medium">Isi (Markdown)</label>
      <textarea
        id="body"
        name="body"
        required
        minlength={20}
        maxlength={60000}
        rows={14}
        placeholder="Tulis dengan Markdown. Blok kode memakai ```bahasa ... ```"
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-accent"
        >{values.body}</textarea
      >
      {#if form?.fieldErrors?.body}<p class="mt-1 text-xs text-red-700">
          {form.fieldErrors.body}
        </p>{/if}
    </div>

    <div class="flex items-center gap-3">
      <button
        type="submit"
        disabled={pending}
        class="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
      >
        {pending ? 'Menyimpan…' : 'Simpan diskusi'}
      </button>
      <a href="/discussions" class="text-sm text-muted no-underline hover:text-ink">Batal</a>
    </div>
  </form>
</div>
