<script lang="ts">
  import { enhance } from '$app/forms';
  import type { AuthUser, DiscussionDetail, Reply } from '@jipo/contracts';
  import ReportForm from '#lib/components/ReportForm.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import TagPill from '#lib/components/TagPill.svelte';
  import VoteButton from '#lib/components/VoteButton.svelte';
  import { formatDate, formatNumber } from '#lib/format';

  type ReplyWithHtml = Reply & { bodyHtml: string; canEdit: boolean };

  let {
    data,
    form,
  }: {
    data: {
      discussion: DiscussionDetail;
      bodyHtml: string;
      replies: ReplyWithHtml[];
      jsonLd: string;
      path: string;
      description: string;
      user: AuthUser | null;
      isOwner: boolean;
      canEditDiscussion: boolean;
      canDeleteDiscussion: boolean;
      canAccept: boolean;
      voteMap: Record<string, { voted: boolean; voteCount: number }>;
      bookmarked: boolean;
    };
    form?: {
      replyError?: string;
      replyBody?: string;
      editReplyId?: string;
      discussionError?: string;
      replied?: boolean;
      reportError?: string;
      reported?: boolean;
      reportReplyId?: string;
      reportedReply?: string;
      voteError?: string;
      votedToggle?: string;
      bookmarkToggled?: boolean;
      acceptedToggled?: string;
    } | null;
  } = $props();

  let replyPending = $state(false);
</script>

<Seo
  title={`${data.discussion.title} - JIPO Forum`}
  description={data.description}
  path={data.path}
  type="article"
  jsonLd={data.jsonLd}
/>

<nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2 text-xs text-muted">
  <a href="/" class="no-underline hover:text-ink">Beranda</a>
  <span aria-hidden="true">/</span>
  <a href={`/categories/${data.discussion.category.slug}`} class="no-underline hover:text-ink">
    {data.discussion.category.name}
  </a>
</nav>

<article class="mt-4 border-b border-line pb-8">
  <h1 class="max-w-3xl text-3xl leading-tight font-semibold tracking-tight md:text-[34px]">
    {data.discussion.title}
  </h1>

  <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
    <a
      href={`/members/${data.discussion.author.username}`}
      class="font-medium text-ink no-underline hover:text-accent"
    >
      {data.discussion.author.displayName}
    </a>
    <time datetime={data.discussion.publishedAt}>{formatDate(data.discussion.publishedAt)}</time>
    <span>{formatNumber(data.discussion.viewCount)} dilihat</span>
    <span>{formatNumber(data.discussion.replyCount)} balasan</span>
    {#if data.discussion.acceptedReplyId}
      <span class="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800">terjawab</span>
    {/if}
    {#if data.discussion.tags.length > 0}
      <span class="flex flex-wrap gap-1.5">
        {#each data.discussion.tags as tag}
          <TagPill {tag} />
        {/each}
      </span>
    {/if}
  </div>

  <div class="mt-4 flex flex-wrap items-center gap-2">
    {#if data.user}
      <VoteButton
        action="?/toggleVote"
        targetType="discussion"
        targetId={data.discussion.id}
        voted={data.voteMap[data.discussion.id]?.voted ?? false}
        count={data.voteMap[data.discussion.id]?.voteCount ?? data.discussion.voteCount}
      />
      <form method="POST" action="?/toggleBookmark">
        <input type="hidden" name="discussionId" value={data.discussion.id} />
        <button
          type="submit"
          title={data.bookmarked ? 'Hapus bookmark' : 'Simpan bookmark'}
          aria-pressed={data.bookmarked}
          class="rounded-md border px-2 py-0.5 text-xs font-medium transition-colors {data.bookmarked
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-accent'}"
        >
          {data.bookmarked ? '★ tersimpan' : '☆ simpan'}
        </button>
      </form>
    {:else}
      <span class="text-xs text-muted" title="Masuk untuk vote">▲ {data.discussion.voteCount}</span>
    {/if}
  </div>
  {#if form?.voteError}
    <p role="alert" class="mt-3 text-sm text-red-700">{form.voteError}</p>
  {/if}

  <div class="prose-jipo mt-6">{@html data.bodyHtml}</div>

  {#if data.isOwner || data.canDeleteDiscussion || (data.user && !data.isOwner)}
    <div class="mt-6 flex flex-wrap items-start gap-3">
      {#if data.canEditDiscussion}
        <a
          href={`/discussions/${data.discussion.slug}/edit`}
          class="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink no-underline hover:border-accent/40 hover:text-accent"
        >
          Ubah diskusi
        </a>
      {/if}
      {#if data.canDeleteDiscussion}
        <form method="POST" action="?/deleteDiscussion">
          <input type="hidden" name="discussionId" value={data.discussion.id} />
          <button
            type="submit"
            class="rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Hapus diskusi
          </button>
        </form>
      {/if}
      {#if data.user && !data.isOwner}
        <ReportForm
          action="?/reportDiscussion"
          targetField="discussionId"
          targetId={data.discussion.id}
          idPrefix="report-discussion"
        />
      {/if}
    </div>
  {/if}
  {#if form?.discussionError}
    <p role="alert" class="mt-3 text-sm text-red-700">{form.discussionError}</p>
  {/if}
  {#if form?.reported}
    <p
      role="status"
      class="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
    >
      Laporan terkirim. Moderator akan meninjau konten ini. Hatur nuhun.
    </p>
  {/if}
  {#if form?.reportError && !form?.reportReplyId}
    <p
      role="alert"
      class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {form.reportError}
    </p>
  {/if}
</article>

{#if data.discussion.status === 'locked'}
  <div class="mt-6 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
    Diskusi ini telah dikunci oleh moderator. Isi tetap dapat dibaca, tetapi balasan baru ditutup.
  </div>
{/if}

<section aria-labelledby="balasan" class="mt-8">
  <h2 id="balasan" class="text-lg font-semibold tracking-tight">
    Balasan <span class="text-muted">({data.replies.length})</span>
  </h2>

  {#if form?.replyError}
    <p
      role="alert"
      class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {form.replyError}
    </p>
  {/if}

  <div class="mt-4 space-y-4">
    {#each data.replies as reply}
      {@const isAccepted = data.discussion.acceptedReplyId === reply.id}
      <article
        class="rounded-xl border bg-surface p-5 {isAccepted
          ? 'border-green-300 ring-1 ring-green-200'
          : 'border-line'}"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <a
            href={`/members/${reply.author.username}`}
            class="font-medium text-ink no-underline hover:text-accent"
          >
            {reply.author.displayName}
          </a>
          {#if reply.author.role !== 'member'}
            <span class="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent">
              {reply.author.role === 'moderator' ? 'Moderator' : 'Admin'}
            </span>
          {/if}
          {#if isAccepted}
            <span class="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-800">
              ✓ jawaban diterima
            </span>
          {/if}
          <time datetime={reply.createdAt}>{formatDate(reply.createdAt)}</time>
        </div>
        <div class="prose-jipo mt-3">{@html reply.bodyHtml}</div>
        {#if form?.reportReplyId === reply.id && form?.reportError}
          <p role="alert" class="mt-3 text-sm text-red-700">{form.reportError}</p>
        {/if}
        {#if form?.reportedReply === reply.id}
          <p role="status" class="mt-3 text-sm text-green-800">Laporan terkirim. Hatur nuhun.</p>
        {/if}
        <div class="mt-3 flex flex-wrap items-start gap-2">
          {#if data.user}
            <VoteButton
              action="?/toggleVote"
              targetType="reply"
              targetId={reply.id}
              voted={data.voteMap[reply.id]?.voted ?? false}
              count={data.voteMap[reply.id]?.voteCount ?? reply.voteCount}
            />
          {:else}
            <span class="text-xs text-muted" title="Masuk untuk vote">▲ {reply.voteCount}</span>
          {/if}
          {#if data.canAccept && !isAccepted}
            <form method="POST" action="?/acceptAnswer">
              <input type="hidden" name="discussionId" value={data.discussion.id} />
              <input type="hidden" name="replyId" value={reply.id} />
              <button
                type="submit"
                class="rounded-md border border-green-300 bg-surface px-2 py-0.5 text-xs font-medium text-green-800 hover:bg-green-50"
              >
                ✓ tandai jawaban
              </button>
            </form>
          {/if}
          {#if data.canAccept && isAccepted}
            <form method="POST" action="?/acceptAnswer">
              <input type="hidden" name="discussionId" value={data.discussion.id} />
              <input type="hidden" name="replyId" value="" />
              <button
                type="submit"
                class="rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-muted hover:text-red-700 hover:underline"
              >
                batalkan tanda
              </button>
            </form>
          {/if}
          {#if reply.canEdit}
            <details class="text-sm">
              <summary class="cursor-pointer text-accent hover:underline">Ubah</summary>
              <form method="POST" action="?/editReply" class="mt-2">
                <input type="hidden" name="replyId" value={reply.id} />
                <label class="sr-only" for={`edit-${reply.id}`}>Ubah balasan</label>
                <textarea
                  id={`edit-${reply.id}`}
                  name="body"
                  rows={4}
                  minlength={2}
                  maxlength={30000}
                  required
                  class="w-full min-w-64 rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
                  >{reply.body}</textarea
                >
                <button
                  type="submit"
                  class="mt-2 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-strong"
                >
                  Simpan
                </button>
              </form>
            </details>
            <form method="POST" action="?/deleteReply">
              <input type="hidden" name="replyId" value={reply.id} />
              <button type="submit" class="text-sm text-muted hover:text-red-700 hover:underline">
                Hapus
              </button>
            </form>
          {/if}
          {#if data.user && reply.author.username !== data.user.username}
            <ReportForm
              action="?/reportReply"
              targetField="replyId"
              targetId={reply.id}
              idPrefix={`report-${reply.id}`}
            />
          {/if}
        </div>
      </article>
    {:else}
      <p
        class="rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
      >
        Belum ada balasan. Bantu jawab pertanyaan ini setelah masuk sebagai anggota.
      </p>
    {/each}
  </div>

  {#if data.discussion.status !== 'locked'}
    {#if data.user}
      <form
        method="POST"
        action="?/reply"
        class="mt-6 rounded-xl border border-line bg-surface p-5"
        use:enhance={() => {
          replyPending = true;
          return async ({ update }) => {
            replyPending = false;
            await update();
          };
        }}
      >
        <input type="hidden" name="discussionId" value={data.discussion.id} />
        <label for="reply-body" class="text-sm font-medium">
          Balas sebagai {data.user.displayName}
        </label>
        <textarea
          id="reply-body"
          name="body"
          rows={5}
          minlength={2}
          maxlength={30000}
          required
          placeholder="Tulis jawaban dengan Markdown…"
          class="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-accent"
          >{form?.replyBody ?? ''}</textarea
        >
        <button
          type="submit"
          disabled={replyPending}
          class="mt-3 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60"
        >
          {replyPending ? 'Mengirim…' : 'Kirim balasan'}
        </button>
      </form>
    {:else}
      <div class="mt-6 rounded-xl border border-line bg-surface p-5">
        <p class="text-sm font-medium">Ingin membalas?</p>
        <p class="mt-1 text-sm text-muted">
          Membaca bebas tanpa akun, tetapi menulis memerlukan akun anggota.
        </p>
        <a
          href={`/login?next=${encodeURIComponent(data.path)}`}
          class="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white no-underline hover:bg-accent-strong"
        >
          Masuk untuk membalas
        </a>
      </div>
    {/if}
  {/if}
</section>
