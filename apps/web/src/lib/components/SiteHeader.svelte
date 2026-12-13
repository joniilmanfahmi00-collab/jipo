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

<header class="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
  <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
    <a href="/" class="flex items-center gap-2 no-underline">
      <img src="/favicon.svg" alt="" aria-hidden="true" class="h-7 w-7" />
      <span class="text-[17px] font-semibold tracking-tight text-ink">
        JIPO <span class="text-accent">Forum</span>
      </span>
    </a>

    <nav
      aria-label="Navigasi utama"
      class="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted md:order-2 md:w-auto"
    >
      {#each links as link}
        <a href={link.href} class="no-underline hover:text-ink">{link.label}</a>
      {/each}
    </nav>

    <div class="ml-auto flex items-center gap-3">
      <a href="/search" class="text-sm text-muted no-underline hover:text-ink">Cari</a>
      {#if user}
        {#if user.role === 'moderator' || user.role === 'admin'}
          <a
            href="/moderation"
            class="text-sm font-medium text-accent no-underline hover:underline"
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
          class="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent no-underline"
          title={user.displayName}
          aria-label={`Profil ${user.displayName}`}
        >
          {user.displayName.slice(0, 1).toUpperCase()}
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
