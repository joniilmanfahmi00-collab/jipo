<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '#lib/components/Seo.svelte';

  let { data, form } = $props();
  let pending = $state(false);
</script>

<Seo
  title="Reset password - JIPO Forum"
  description="Atur password baru akun JIPO Forum."
  path="/reset-password"
/>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-md py-12">
  <h1 class="text-2xl font-semibold tracking-tight">Password baru</h1>
  {#if data.code}
    <p class="mt-2 text-sm leading-6 text-muted">Tautan valid. Silakan atur password barumu.</p>
  {:else}
    <p class="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      Tautan reset tidak lengkap. Minta tautan baru di halaman
      <a href="/forgot-password" class="underline">lupa password</a>.
    </p>
  {/if}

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
    <input type="hidden" name="code" value={form?.code ?? data.code} />

    {#if form?.message}
      <p
        role="alert"
        class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
      >
        {form.message}
      </p>
    {/if}

    <div>
      <label for="password" class="mb-1 block text-sm font-medium">Password baru</label>
      <input
        id="password"
        name="password"
        type="password"
        autocomplete="new-password"
        required
        minlength={8}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <p class="mt-1 text-xs text-muted">Minimal 8 karakter.</p>
    </div>

    <div>
      <label for="passwordConfirm" class="mb-1 block text-sm font-medium">
        Ulangi password baru
      </label>
      <input
        id="passwordConfirm"
        name="passwordConfirm"
        type="password"
        autocomplete="new-password"
        required
        minlength={8}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>

    <button
      type="submit"
      disabled={pending || (!form?.code && !data.code)}
      class="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
    >
      {pending ? 'Menyimpan…' : 'Simpan password baru'}
    </button>
  </form>
</div>
