<script lang="ts">
  import { enhance } from '$app/forms';
  import Seo from '#lib/components/Seo.svelte';
  import Turnstile from '#lib/components/Turnstile.svelte';

  let { data, form } = $props();
  let pending = $state(false);
</script>

<Seo title="Daftar - JIPO Forum" description="Buat akun anggota JIPO Forum." path="/signup" />

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-md py-12">
  <h1 class="text-2xl font-semibold tracking-tight">Daftar anggota</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Sudah punya akun?
    <a
      href={`/login${data.next !== '/' ? `?next=${encodeURIComponent(data.next)}` : ''}`}
      class="text-accent no-underline hover:underline"
    >
      Masuk di sini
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
        role={form?.verifyEmail ? 'status' : 'alert'}
        class="rounded-lg border px-3 py-2 text-sm {form?.verifyEmail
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
        value={form?.values?.email ?? ''}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {#if form?.fieldErrors?.email}<p class="mt-1 text-xs text-red-700">
          {form.fieldErrors.email}
        </p>{/if}
    </div>

    <div>
      <label for="username" class="mb-1 block text-sm font-medium">Username</label>
      <input
        id="username"
        name="username"
        type="text"
        autocomplete="username"
        required
        minlength={3}
        maxlength={30}
        value={form?.values?.username ?? ''}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <p class="mt-1 text-xs text-muted">
        Huruf kecil, angka, strip, underscore. Tidak dapat diubah.
      </p>
      {#if form?.fieldErrors?.username}<p class="mt-1 text-xs text-red-700">
          {form.fieldErrors.username}
        </p>{/if}
    </div>

    <div>
      <label for="displayName" class="mb-1 block text-sm font-medium">Nama tampilan</label>
      <input
        id="displayName"
        name="displayName"
        type="text"
        autocomplete="name"
        required
        maxlength={60}
        value={form?.values?.displayName ?? ''}
        class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
      />
    </div>

    <div>
      <label for="password" class="mb-1 block text-sm font-medium">Password</label>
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
      {#if form?.fieldErrors?.password}<p class="mt-1 text-xs text-red-700">
          {form.fieldErrors.password}
        </p>{/if}
    </div>

    <Turnstile action="signup" />

    <button
      type="submit"
      disabled={pending}
      class="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
    >
      {pending ? 'Mendaftar…' : 'Buat akun'}
    </button>
  </form>
</div>
