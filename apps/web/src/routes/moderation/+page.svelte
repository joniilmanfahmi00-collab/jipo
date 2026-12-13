<script lang="ts">
  import { enhance } from '$app/forms';
  import type { AuthUser, ModerationAction, Report } from '@jipo/contracts';
  import Seo from '#lib/components/Seo.svelte';
  import { formatDate } from '#lib/format';

  const REASON_LABELS: Record<string, string> = {
    spam: 'Spam',
    harassment: 'Pelecehan',
    personal_info: 'Info pribadi',
    harmful: 'Berbahaya',
    copyright: 'Hak cipta',
    misleading: 'Menyesatkan',
    other: 'Lainnya',
  };

  let {
    data,
    form,
  }: {
    data: {
      tab: 'reports' | 'audit' | 'roles';
      status: string;
      reports: Report[];
      actions: ModerationAction[];
      user: AuthUser;
    };
    form?: {
      message?: string;
      reviewed?: boolean;
      moderated?: boolean;
      roleChanged?: boolean;
    } | null;
  } = $props();

  const tabHref = (tab: string) => `/moderation?tab=${tab}`;
  const statusHref = (status: string) => `/moderation?tab=reports&status=${status}`;
</script>

<Seo
  title="Moderasi - JIPO Forum"
  description="Antrean laporan dan audit moderasi."
  path="/moderation"
/>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-4xl">
  <p class="text-xs text-muted">Area khusus {data.user.role === 'admin' ? 'admin' : 'moderator'}</p>
  <h1 class="mt-1 text-3xl font-semibold tracking-tight">Moderasi</h1>

  <nav aria-label="Tab moderasi" class="mt-5 flex gap-2 border-b border-line pb-3 text-sm">
    <a
      href={tabHref('reports')}
      class="rounded-full px-3 py-1 no-underline {data.tab === 'reports'
        ? 'bg-accent text-white'
        : 'text-muted hover:text-ink'}"
    >
      Laporan
    </a>
    <a
      href={tabHref('audit')}
      class="rounded-full px-3 py-1 no-underline {data.tab === 'audit'
        ? 'bg-accent text-white'
        : 'text-muted hover:text-ink'}"
    >
      Audit
    </a>
    <a
      href={tabHref('roles')}
      class="rounded-full px-3 py-1 no-underline {data.tab === 'roles'
        ? 'bg-accent text-white'
        : 'text-muted hover:text-ink'}"
    >
      Peran
    </a>
  </nav>

  {#if form?.message}
    <p
      role="alert"
      class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {form.message}
    </p>
  {/if}
  {#if form?.reviewed || form?.moderated || form?.roleChanged}
    <p
      role="status"
      class="mt-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
    >
      Tersimpan.
    </p>
  {/if}

  {#if data.tab === 'reports'}
    <div class="mt-4 flex flex-wrap gap-2 text-sm">
      {#each ['open', 'reviewing', 'resolved', 'rejected'] as status}
        <a
          href={statusHref(status)}
          class="rounded-full border px-3 py-1 no-underline {data.status === status
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-line text-muted hover:text-ink'}"
        >
          {status}
        </a>
      {/each}
    </div>

    <div class="mt-4 space-y-4">
      {#each data.reports as report}
        <article class="rounded-xl border border-line bg-surface p-5">
          <div class="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span class="rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent">
              {report.status}
            </span>
            <span>{REASON_LABELS[report.reasonCode] ?? report.reasonCode}</span>
            <span aria-hidden="true">·</span>
            <span>{report.targetType === 'discussion' ? 'Diskusi' : 'Balasan'}</span>
            <span aria-hidden="true">·</span>
            <time datetime={report.createdAt}>{formatDate(report.createdAt)}</time>
            <span aria-hidden="true">·</span>
            <span>pelapor @{report.reporterUsername}</span>
          </div>
          <p class="mt-2 font-medium">{report.targetSnapshot}</p>
          {#if report.details}
            <p class="mt-1 text-sm text-muted">{report.details}</p>
          {/if}
          <div class="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {#if report.targetSlug}
              <a
                href={`/discussions/${report.targetSlug}`}
                class="text-accent no-underline hover:underline"
              >
                Buka konten →
              </a>
            {:else}
              <span class="text-muted">(konten sudah dihapus)</span>
            {/if}
          </div>
          <div class="mt-3 grid gap-3 border-t border-line pt-3 md:grid-cols-2">
            <form method="POST" action="?/reviewReport" class="flex items-center gap-2">
              <input type="hidden" name="reportId" value={report.id} />
              <label class="sr-only" for={`status-${report.id}`}>Status laporan</label>
              <select
                id={`status-${report.id}`}
                name="status"
                value={report.status}
                class="rounded-lg border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent"
              >
                <option value="open">open</option>
                <option value="reviewing">reviewing</option>
                <option value="resolved">resolved</option>
                <option value="rejected">rejected</option>
              </select>
              <button
                type="submit"
                class="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-strong"
              >
                Simpan
              </button>
            </form>
            {#if report.targetType === 'discussion'}
              <form
                method="POST"
                action="?/moderateDiscussion"
                class="flex flex-wrap items-center gap-2"
              >
                <input type="hidden" name="discussionId" value={report.targetId} />
                <label class="sr-only" for={`mod-${report.id}`}>Tindakan</label>
                <select
                  id={`mod-${report.id}`}
                  name="status"
                  class="rounded-lg border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent"
                >
                  <option value="published">restore</option>
                  <option value="locked">lock</option>
                  <option value="hidden">hide</option>
                </select>
                <input
                  type="text"
                  name="reason"
                  required
                  minlength={3}
                  placeholder="Alasan (wajib)…"
                  class="min-w-40 flex-1 rounded-lg border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  class="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Terapkan
                </button>
              </form>
            {:else}
              <form
                method="POST"
                action="?/moderateReply"
                class="flex flex-wrap items-center gap-2"
              >
                <input type="hidden" name="replyId" value={report.targetId} />
                <label class="sr-only" for={`mod-${report.id}`}>Tindakan</label>
                <select
                  id={`mod-${report.id}`}
                  name="status"
                  class="rounded-lg border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent"
                >
                  <option value="visible">restore</option>
                  <option value="hidden">hide</option>
                </select>
                <input
                  type="text"
                  name="reason"
                  required
                  minlength={3}
                  placeholder="Alasan (wajib)…"
                  class="min-w-40 flex-1 rounded-lg border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  class="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Terapkan
                </button>
              </form>
            {/if}
          </div>
        </article>
      {:else}
        <p
          class="mt-4 rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
        >
          Tidak ada laporan berstatus {data.status}. Antrean bersih. 🎉
        </p>
      {/each}
    </div>
  {:else if data.tab === 'audit'}
    <div class="mt-4 space-y-3">
      {#each data.actions as action}
        <article class="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
          <div class="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span class="font-medium text-ink">@{action.moderatorUsername}</span>
            <span class="rounded-full bg-paper px-2 py-0.5">{action.actionType}</span>
            <span>{action.targetType}:{action.targetId.slice(0, 8)}…</span>
            <time datetime={action.createdAt}>{formatDate(action.createdAt)}</time>
          </div>
          <p class="mt-1 text-muted">{action.reason}</p>
        </article>
      {:else}
        <p
          class="mt-4 rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted"
        >
          Belum ada tindakan moderasi tercatat.
        </p>
      {/each}
    </div>
  {:else}
    <div class="mt-4 rounded-xl border border-line bg-surface p-5">
      {#if data.user.role === 'admin'}
        <h2 class="font-semibold">Ubah role anggota</h2>
        <p class="mt-1 text-sm text-muted">
          Hanya admin. Tindakan tercatat di audit dan tidak dapat mengubah role sendiri.
        </p>
        <form
          method="POST"
          action="?/changeRole"
          class="mt-3 flex flex-wrap items-center gap-2"
          use:enhance={() =>
            ({ update }) =>
              update()}
        >
          <label class="sr-only" for="role-username">Username</label>
          <input
            id="role-username"
            type="text"
            name="username"
            required
            placeholder="username"
            class="rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <label class="sr-only" for="role-role">Role</label>
          <select
            id="role-role"
            name="role"
            class="rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="member">member</option>
            <option value="moderator">moderator</option>
            <option value="admin">admin</option>
          </select>
          <button
            type="submit"
            class="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong"
          >
            Simpan role
          </button>
        </form>
      {:else}
        <p class="text-sm text-muted">
          Hanya admin yang dapat mengubah role. Kamu login sebagai moderator — minta admin untuk
          perubahan role.
        </p>
      {/if}
    </div>
  {/if}
</div>
