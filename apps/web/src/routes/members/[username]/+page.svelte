<script lang="ts">
  import type { DiscussionSummary, MemberProfile } from '@jipo/contracts';
  import DiscussionCard from '#lib/components/DiscussionCard.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import { formatNumber } from '#lib/format';

  const BADGE_LABELS: Record<string, string> = {
    penanya: 'Penanya',
    penjawab: 'Penjawab',
    kontributor: 'Kontributor',
    'solusi-diterima': 'Solusi diterima',
    'diskusi-populer': 'Diskusi populer',
  };

  let {
    data,
  }: {
    data: { profile: MemberProfile; contributions: DiscussionSummary[]; joinedAtLabel: string };
  } = $props();
</script>

<Seo
  title={`${data.profile.displayName} (@${data.profile.username}) - JIPO Forum`}
  description={`Profil publik ${data.profile.displayName} di JIPO Forum. ${data.profile.bio ?? ''}`}
  path={`/members/${data.profile.username}`}
/>

<header class="flex flex-wrap items-start gap-5 border-b border-line pb-6">
  <div
    class="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-2xl font-semibold text-accent"
    aria-hidden="true"
  >
    {data.profile.displayName.slice(0, 1)}
  </div>
  <div class="min-w-0 flex-1">
    <h1 class="text-2xl font-semibold tracking-tight">{data.profile.displayName}</h1>
    <p class="mt-0.5 font-mono text-sm text-muted">@{data.profile.username}</p>
    {#if data.profile.bio}
      <p class="mt-3 max-w-2xl text-sm leading-6 text-muted">{data.profile.bio}</p>
    {/if}
    <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
      <span title="Reputasi dari kontribusi tervalidasi">
        ★ {formatNumber(data.profile.reputation)}
      </span>
      <span>Bergabung {data.joinedAtLabel}</span>
      {#if data.profile.role !== 'member'}
        <span class="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent">
          {data.profile.role === 'moderator' ? 'Moderator' : 'Admin'}
        </span>
      {/if}
      {#if data.profile.websiteUrl}
        <a
          href={data.profile.websiteUrl}
          rel="nofollow noopener"
          target="_blank"
          class="text-accent no-underline hover:underline"
        >
          Website
        </a>
      {/if}
      {#if data.profile.githubUrl}
        <a
          href={data.profile.githubUrl}
          rel="nofollow noopener"
          target="_blank"
          class="text-accent no-underline hover:underline"
        >
          GitHub
        </a>
      {/if}
    </div>
    {#if data.profile.badges.length > 0}
      <div class="mt-3 flex flex-wrap gap-1.5" aria-label="Badge">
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
</header>

<section aria-labelledby="kontribusi" class="mt-8">
  <h2 id="kontribusi" class="text-lg font-semibold tracking-tight">
    Kontribusi publik <span class="text-muted">({data.contributions.length})</span>
  </h2>
  <div class="mt-2">
    {#each data.contributions as discussion}
      <DiscussionCard {discussion} />
    {:else}
      <p
        class="mt-4 rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
      >
        Belum ada diskusi publik dari anggota ini.
      </p>
    {/each}
  </div>
</section>
