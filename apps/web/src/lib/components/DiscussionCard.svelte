<script lang="ts">
  import type { DiscussionSummary } from '@jipo/contracts';
  import { formatDate, formatNumber } from '#lib/format';
  import TagPill from './TagPill.svelte';

  let { discussion }: { discussion: DiscussionSummary } = $props();
</script>

<article class="border-b border-line py-5">
  <div class="flex flex-wrap items-center gap-2 text-xs text-muted">
    <a
      href={`/categories/${discussion.category.slug}`}
      class="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent no-underline hover:bg-accent/15"
    >
      {discussion.category.name}
    </a>
    <span aria-hidden="true">·</span>
    <time datetime={discussion.publishedAt}>{formatDate(discussion.publishedAt)}</time>
  </div>

  <h3 class="mt-2 text-[17px] leading-snug font-semibold tracking-tight">
    <a href={`/discussions/${discussion.slug}`} class="text-ink no-underline hover:text-accent">
      {discussion.title}
    </a>
  </h3>

  <p class="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{discussion.excerpt}</p>

  <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
    <a
      href={`/members/${discussion.author.username}`}
      class="font-medium text-ink no-underline hover:text-accent"
    >
      {discussion.author.displayName}
    </a>
    <span title="Upvote">▲ {formatNumber(discussion.voteCount)}</span>
    <span>{formatNumber(discussion.replyCount)} balasan</span>
    <span>{formatNumber(discussion.viewCount)} dilihat</span>
    {#if discussion.acceptedReplyId}
      <span class="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800">
        terjawab
      </span>
    {/if}
    {#if discussion.tags.length > 0}
      <span class="flex flex-wrap gap-1.5">
        {#each discussion.tags as tag}
          <TagPill {tag} />
        {/each}
      </span>
    {/if}
  </div>
</article>
