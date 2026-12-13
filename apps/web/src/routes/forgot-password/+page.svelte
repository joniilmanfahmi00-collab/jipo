<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '#lib/components/Seo.svelte';

  let { form } = $props();
  let pending = $state(false);
</script>

<Seo
  title="Lupa password - JIPO Forum"
  description="Minta tautan reset password akun JIPO Forum."
  path="/forgot-password"
/>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-md py-12">
  <h1 class="text-2xl font-semibold tracking-tight">Lupa password</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Masukkan email akunmu. Kami kirim tautan untuk mengatur password baru.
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
        role={form?.sent ? 'status' : 'alert'}
        class="rounded-lg border px-3 py-2 text-sm {form?.sent
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-red-200 bg-red-50 text-red-800'}"
      >
        {form.message}
      </p>
    {/if}

    <div>
      <label for="email" class="mb-1 block text-sm font-medium">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autocomplete="email"
        required
        value={form?.email ?? ''}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>

    <button
      type="submit"
      disabled={pending}
      class="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
    >
      {pending ? 'Mengirim…' : 'Kirim tautan reset'}
    </button>
  </form>

  <p class="mt-4 text-center text-sm text-muted">
    <a href="/login" class="text-accent no-underline hover:underline">Kembali masuk</a>
  </p>
</div>
