<script lang="ts">
  import type { AuthUser } from '@jipo/contracts';

  let { user }: { user: AuthUser | null } = $props();

  const links = [
    { href: '/discussions', label: 'Diskusi' },
    { href: '/categories', label: 'Kategori' },
    { href: '/tags', label: 'Tag' },
    { href: '/members', label: 'Anggota' },
    { href: '/about', label: 'Tentang' },
  ];
</script>

<!--
  Drawer mobile sengaja DI LUAR <header>:
  header memakai backdrop-blur (backdrop-filter), dan backdrop-filter membuat
  elemen tersebut menjadi containing block untuk position:fixed. Jika aside
  berada di dalam header, overlay/drawer hanya setinggi header, bukan viewport.
-->
<div>
  <input type="checkbox" id="nav-toggle" class="peer sr-only" />

  <label
    for="nav-toggle"
    aria-hidden="true"
    class="invisible fixed inset-0 z-40 bg-black/30 opacity-0 transition-opacity peer-checked:visible peer-checked:opacity-100 md:hidden"
  ></label>

  <aside
    class="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] -translate-x-full overflow-y-auto bg-surface shadow-xl transition-transform peer-checked:translate-x-0 md:hidden"
    aria-label="Menu navigasi"
  >
    <div class="flex items-center justify-between border-b border-line px-4 py-3">
      <span class="text-[17px] font-semibold tracking-tight">
        JIPO <span class="text-accent">Forum</span>
      </span>
      <label
        for="nav-toggle"
        class="cursor-pointer rounded-lg border border-line px-2 py-1 text-sm text-muted"
        aria-label="Tutup menu navigasi"
      >
        ✕
      </label>
    </div>
    <nav aria-label="Navigasi seluler" class="flex flex-col gap-1 px-4 py-4 text-[15px]">
      <form action="/search" method="GET" class="mb-2 flex gap-2">
        <label for="q-mobile" class="sr-only">Cari diskusi</label>
        <input
          id="q-mobile"
          name="q"
          type="search"
          minlength={2}
          placeholder="Cari diskusi…"
          class="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          class="shrink-0 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white"
        >
          Cari
        </button>
      </form>
      {#each links as link}
        <a href={link.href} class="rounded-lg px-2 py-2 no-underline hover:bg-paper hover:text-ink">
          {link.label}
        </a>
      {/each}
      <div class="mt-2 border-t border-line pt-3">
        {#if user}
          <a
            href="/discussions/new"
            class="block rounded-lg px-2 py-2 font-medium text-accent no-underline hover:bg-paper"
          >
            + Tulis diskusi
          </a>
          {#if user.role === 'moderator' || user.role === 'admin'}
            <a
              href="/moderation"
              class="block rounded-lg px-2 py-2 text-accent no-underline hover:bg-paper"
            >
              Moderasi
            </a>
          {/if}
          <a
            href="/me"
            class="block rounded-lg px-2 py-2 no-underline hover:bg-paper hover:text-ink"
          >
            Profil saya
          </a>
        {:else}
          <a
            href="/login"
            class="block rounded-lg bg-accent px-3 py-2 text-center font-medium text-white no-underline"
          >
            Masuk / Daftar
          </a>
        {/if}
      </div>
    </nav>
  </aside>

  <header class="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
    <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
      <!-- Burger (mobile): checkbox hack tanpa JS; drawer ada di luar header -->
      <label
        for="nav-toggle"
        class="cursor-pointer rounded-lg border border-line bg-surface p-2 text-ink md:hidden"
        aria-label="Buka menu navigasi"
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M2 4h16M2 10h16M2 16h16"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </label>

      <a href="/" class="flex items-center gap-2 no-underline">
        <img src="/favicon.svg" alt="" aria-hidden="true" class="h-7 w-7" />
        <span class="hidden text-[17px] font-semibold tracking-tight text-ink sm:inline">
          JIPO <span class="text-accent">Forum</span>
        </span>
      </a>

      <!-- Navigasi desktop -->
      <nav aria-label="Navigasi utama" class="hidden items-center gap-5 text-sm text-muted md:flex">
        {#each links as link}
          <a href={link.href} class="no-underline hover:text-ink">{link.label}</a>
        {/each}
      </nav>

      <!-- Search inline (desktop) -->
      <form
        action="/search"
        method="GET"
        class="ml-auto hidden min-w-0 max-w-xs flex-1 items-center gap-2 lg:flex"
        role="search"
      >
        <label for="q-desktop" class="sr-only">Cari diskusi</label>
        <input
          id="q-desktop"
          name="q"
          type="search"
          minlength={2}
          maxlength={100}
          placeholder="Cari diskusi…"
          class="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          class="shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-muted hover:text-accent"
        >
          Cari
        </button>
      </form>

      <!-- Aksi kanan -->
      <div class="ml-auto flex items-center gap-2 lg:ml-0">
        <a
          href="/search"
          class="rounded-lg px-2 py-1.5 text-sm text-muted no-underline hover:text-ink lg:hidden"
        >
          Cari
        </a>
        {#if user}
          {#if user.role === 'moderator' || user.role === 'admin'}
            <a
              href="/moderation"
              class="hidden rounded-lg px-2 py-1.5 text-sm font-medium text-accent no-underline hover:underline sm:inline"
            >
              Moderasi
            </a>
          {/if}
          <a
            href="/discussions/new"
            class="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white no-underline hover:bg-accent-strong"
          >
            + Tulis
          </a>
          <a
            href="/me"
            class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-sm font-semibold text-accent no-underline"
            title={user.displayName}
            aria-label={`Profil ${user.displayName}`}
          >
            {#if user.avatarUrl}
              <img src={user.avatarUrl} alt="" class="h-full w-full object-cover" />
            {:else}
              {user.displayName.slice(0, 1).toUpperCase()}
            {/if}
          </a>
        {:else}
          <a
            href="/login"
            class="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white no-underline hover:bg-accent-strong"
          >
            Masuk
          </a>
        {/if}
      </div>
    </div>
  </header>
</div>
