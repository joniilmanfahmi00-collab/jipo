<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '#lib/components/Seo.svelte';

  let { data, form } = $props();
  let pending = $state(false);
</script>

<Seo title="Masuk - JIPO Forum" description="Masuk ke akun anggota JIPO Forum." path="/login" />

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-md py-12">
  <h1 class="text-2xl font-semibold tracking-tight">Masuk</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Belum punya akun?
    <a
      href={`/signup${data.next !== '/' ? `?next=${encodeURIComponent(data.next)}` : ''}`}
      class="text-accent no-underline hover:underline"
    >
      Daftar di sini
    </a>
  </p>

  <form
    method="POST"
    class="mt-6 space-y-4 rounded-2xl border border-line bg-surface p-6"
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
      <label for="identifier" class="mb-1 block text-sm font-medium">Email atau username</label>
      <input
        id="identifier"
        name="identifier"
        type="text"
        autocomplete="username"
        required
        value={form?.identifier ?? ''}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>

    <div>
      <div class="mb-1 flex items-center justify-between">
        <label for="password" class="block text-sm font-medium">Password</label>
        <a href="/forgot-password" class="text-xs text-accent no-underline hover:underline">
          Lupa password?
        </a>
      </div>
      <input
        id="password"
        name="password"
        type="password"
        autocomplete="current-password"
        required
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>

    <button
      type="submit"
      disabled={pending}
      class="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
    >
      {pending ? 'Memeriksa…' : 'Masuk'}
    </button>
  </form>
</div>
