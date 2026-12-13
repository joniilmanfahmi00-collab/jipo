<script lang="ts">
  import type { MemberDirectoryEntry } from '@jipo/contracts';
  import Seo from '#lib/components/Seo.svelte';
  import { formatDate, formatNumber } from '#lib/format';

  let { data }: { data: { members: MemberDirectoryEntry[] } } = $props();
</script>

<Seo
  title="Anggota - JIPO Forum"
  description="Direktori anggota komunitas JIPO Forum."
  path="/members"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Anggota</h1>
  <p class="mt-2 text-sm leading-6 text-muted">
    Kontributor komunitas, diurutkan berdasarkan reputasi.
  </p>
</header>

<ul class="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
  {#each data.members as member}
    <li>
      <a
        href={`/members/${member.username}`}
        class="flex items-center gap-4 px-4 py-3 no-underline hover:bg-paper"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-base font-semibold text-accent"
          aria-hidden="true"
        >
          {member.displayName.slice(0, 1).toUpperCase()}
        </span>
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-2">
            <span class="font-medium text-ink">{member.displayName}</span>
            <span class="font-mono text-xs text-muted">@{member.username}</span>
            {#if member.role !== 'member'}
              <span
                class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent"
              >
                {member.role === 'moderator' ? 'Moderator' : 'Admin'}
              </span>
            {/if}
          </span>
          <span class="mt-0.5 block text-xs text-muted">
            {formatNumber(member.discussionCount)} diskusi · {formatNumber(member.replyCount)} balasan
            · bergabung {formatDate(member.joinedAt)}
          </span>
        </span>
        <span
          class="shrink-0 rounded-full bg-paper px-2.5 py-1 font-mono text-xs text-muted"
          title="Reputasi"
        >
          ★ {formatNumber(member.reputation)}
        </span>
      </a>
    </li>
  {/each}
</ul>
