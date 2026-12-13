<script lang="ts">
  import { enhance } from '$app/forms';
  import type { DiscussionSummary, OwnDiscussionSummary, SelfProfile } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import { formatDate, formatNumber } from '#lib/format';

  const BADGE_LABELS: Record<string, string> = {
    penanya: 'Penanya',
    penjawab: 'Penjawab',
    kontributor: 'Kontributor',
    'solusi-diterima': 'Solusi diterima',
    'diskusi-populer': 'Diskusi populer',
  };

  let {
    data,
    form,
  }: {
    data: {
      profile: SelfProfile;
      discussions: OwnDiscussionSummary[];
      bookmarks: DiscussionSummary[];
    };
    form?: {
      message?: string;
      saved?: boolean;
      passwordMessage?: string;
      passwordOk?: boolean;
      avatarMessage?: string;
      avatarOk?: boolean;
    } | null;
  } = $props();

  let pending = $state(false);
  const drafts = $derived(data.discussions.filter((item) => item.status === 'draft'));
  const published = $derived(data.discussions.filter((item) => item.status !== 'draft'));
</script>

<Seo title="Profil saya - JIPO Forum" description="Kelola profil dan diskusi Anda." path="/me" />

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-3xl">
  <header class="flex flex-wrap items-start gap-5 border-b border-line pb-6">
    <div class="flex flex-col items-center gap-2">
      <div
        class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft text-2xl font-semibold text-accent"
        aria-hidden="true"
      >
        {#if data.profile.avatarUrl}
          <img src={data.profile.avatarUrl} alt="" class="h-full w-full object-cover" />
        {:else}
          {data.profile.displayName.slice(0, 1).toUpperCase()}
        {/if}
      </div>
    </div>
    <div class="min-w-0 flex-1">
      <h1 class="text-2xl font-semibold tracking-tight">{data.profile.displayName}</h1>
      <p class="mt-0.5 font-mono text-sm text-muted">@{data.profile.username}</p>
      <p class="mt-1 text-xs text-muted">
        ★ {formatNumber(data.profile.reputation)} reputasi · Bergabung {formatDate(
          data.profile.joinedAt,
        )}
      </p>
      {#if data.profile.badges.length > 0}
        <div class="mt-2 flex flex-wrap gap-1.5">
          {#each data.profile.badges as badge}
            <span
              class="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-accent"
            >
              {BADGE_LABELS[badge] ?? badge}
            </span>
          {/each}
        </div>
      {/if}
    </div>
    <form method="POST" action="/logout">
      <button
        type="submit"
        class="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted hover:text-red-700"
      >
        Keluar
      </button>
    </form>
  </header>

  <section aria-labelledby="profil" class="mt-8">
    <h2 id="profil" class="text-lg font-semibold tracking-tight">Profil publik</h2>
    {#if form?.message}
      <p
        role="alert"
        class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
      >
        {form.message}
      </p>
    {/if}
    {#if form?.saved}
      <p
        role="status"
        class="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
      >
        Profil berhasil diperbarui.
      </p>
    {/if}
    <form
      method="POST"
      action="?/updateProfile"
      class="mt-4 space-y-4 rounded-2xl border border-line bg-surface p-5"
      use:enhance={() => {
        pending = true;
        return async ({ update }) => {
          pending = false;
          await update();
        };
      }}
    >
      <div>
        <label for="displayName" class="mb-1 block text-sm font-medium">Nama tampilan</label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          maxlength={60}
          value={data.profile.displayName}
          class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>
      <div>
        <label for="bio" class="mb-1 block text-sm font-medium">Bio</label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxlength={500}
          placeholder="Ceritakan fokus rekayasa Anda…"
          class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          >{data.profile.bio ?? ''}</textarea
        >
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label for="websiteUrl" class="mb-1 block text-sm font-medium">Website</label>
          <input
            id="websiteUrl"
            name="websiteUrl"
            type="url"
            placeholder="https://…"
            value={data.profile.websiteUrl ?? ''}
            class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label for="githubUrl" class="mb-1 block text-sm font-medium">GitHub</label>
          <input
            id="githubUrl"
            name="githubUrl"
            type="url"
            placeholder="https://github.com/…"
            value={data.profile.githubUrl ?? ''}
            class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
      >
        {pending ? 'Menyimpan…' : 'Simpan profil'}
      </button>
    </form>
  </section>

  <section aria-labelledby="foto" class="mt-10">
    <h2 id="foto" class="text-lg font-semibold tracking-tight">Foto profil</h2>
    {#if form?.avatarMessage}
      <p
        role={form.avatarOk ? 'status' : 'alert'}
        class="mt-3 rounded-lg border px-3 py-2 text-sm {form.avatarOk
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-red-200 bg-red-50 text-red-800'}"
      >
        {form.avatarMessage}
      </p>
    {/if}
    <form
      method="POST"
      action="?/uploadAvatar"
      enctype="multipart/form-data"
      class="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5"
      use:enhance={() => {
        pending = true;
        return async ({ update }) => {
          pending = false;
          await update();
        };
      }}
    >
      <div
        class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-accent-soft text-2xl font-semibold text-accent"
        aria-hidden="true"
      >
        {#if data.profile.avatarUrl}
          <img src={data.profile.avatarUrl} alt="" class="h-full w-full object-cover" />
        {:else}
          {data.profile.displayName.slice(0, 1).toUpperCase()}
        {/if}
      </div>
      <div class="min-w-0 flex-1">
        <label for="avatar" class="mb-1 block text-sm font-medium">
          Pilih gambar (jpg/png/webp/gif, maks 2MB)
        </label>
        <input
          id="avatar"
          name="avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          class="w-full text-sm text-muted file:mr-3 file:rounded-lg file:border file:border-line file:bg-paper file:px-3 file:py-1.5 file:text-sm file:text-ink hover:file:border-accent/40"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
      >
        {pending ? 'Mengunggah…' : 'Unggah'}
      </button>
    </form>
    <p class="mt-2 text-xs text-muted">
      Avatar tersimpan di object storage (R2). Bila tombol gagal dengan pesan konfigurasi, hubungi
      admin.
    </p>
  </section>

  <section aria-labelledby="keamanan" class="mt-10">
    <h2 id="keamanan" class="text-lg font-semibold tracking-tight">Keamanan</h2>
    {#if form?.passwordMessage}
      <p
        role={form.passwordOk ? 'status' : 'alert'}
        class="mt-3 rounded-lg border px-3 py-2 text-sm {form.passwordOk
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-red-200 bg-red-50 text-red-800'}"
      >
        {form.passwordMessage}
      </p>
    {/if}
    <form
      method="POST"
      action="?/changePassword"
      class="mt-4 space-y-4 rounded-2xl border border-line bg-surface p-5"
      use:enhance={() => {
        pending = true;
        return async ({ update }) => {
          pending = false;
          await update();
        };
      }}
    >
      <div class="grid gap-4 md:grid-cols-2">
        <div>
          <label for="newPassword" class="mb-1 block text-sm font-medium">Password baru</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autocomplete="new-password"
            required
            minlength={8}
            class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label for="newPasswordConfirm" class="mb-1 block text-sm font-medium">
            Ulangi password baru
          </label>
          <input
            id="newPasswordConfirm"
            name="newPasswordConfirm"
            type="password"
            autocomplete="new-password"
            required
            minlength={8}
            class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
      >
        {pending ? 'Menyimpan…' : 'Ganti password'}
      </button>
    </form>
  </section>

  <section aria-labelledby="diskusi" class="mt-10">
    <div class="flex items-baseline justify-between">
      <h2 id="diskusi" class="text-lg font-semibold tracking-tight">
        Diskusi saya <span class="text-muted">({data.discussions.length})</span>
      </h2>
      <a href="/discussions/new" class="text-sm text-accent no-underline hover:underline">
        + Tulis baru
      </a>
    </div>

    {#if drafts.length > 0}
      <h3 class="mt-6 text-xs font-semibold tracking-wider text-muted uppercase">
        Draft ({drafts.length})
      </h3>
      <div class="mt-2 divide-y divide-line rounded-xl border border-dashed border-line bg-surface">
        {#each drafts as item}
          <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <span class="font-medium">{item.title}</span>
            <a
              href={`/discussions/${item.slug}/edit`}
              class="shrink-0 text-accent no-underline hover:underline"
            >
              Lanjutkan
            </a>
          </div>
        {/each}
      </div>
    {/if}

    <div class="mt-2">
      {#each published as item}
        <DiscussionCard
          discussion={{
            slug: item.slug,
            title: item.title,
            excerpt: item.excerpt,
            category: item.category,
            tags: item.tags,
            author: {
              username: data.profile.username,
              displayName: data.profile.displayName,
              role: data.profile.role,
            },
            replyCount: item.replyCount,
            viewCount: item.viewCount,
            voteCount: item.voteCount,
            acceptedReplyId: item.acceptedReplyId,
            publishedAt: item.publishedAt ?? item.createdAt,
          }}
        />
      {:else}
        <p
          class="mt-4 rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
        >
          Belum ada diskusi terbit. Mulai tulis yang pertama.
        </p>
      {/each}
    </div>
  </section>

  <section aria-labelledby="disimpan" class="mt-10">
    <h2 id="disimpan" class="text-lg font-semibold tracking-tight">
      Disimpan <span class="text-muted">({data.bookmarks.length})</span>
    </h2>
    <div class="mt-2">
      {#each data.bookmarks as discussion}
        <DiscussionCard {discussion} />
      {:else}
        <p
          class="mt-4 rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
        >
          Belum ada diskusi tersimpan. Tekan ☆ simpan pada diskusi yang ingin dibaca lagi.
        </p>
      {/each}
    </div>
  </section>
</div>
