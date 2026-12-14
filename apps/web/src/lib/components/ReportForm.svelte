<script lang="ts">
  import Turnstile from './Turnstile.svelte';

  const REASONS = [
    { value: 'spam', label: 'Spam atau promosi tidak relevan' },
    { value: 'harassment', label: 'Pelecehan atau ujaran kebencian' },
    { value: 'personal_info', label: 'Informasi pribadi atau credential' },
    { value: 'harmful', label: 'Konten berbahaya' },
    { value: 'copyright', label: 'Pelanggaran hak cipta' },
    { value: 'misleading', label: 'Informasi menyesatkan yang berisiko' },
    { value: 'other', label: 'Lainnya' },
  ];

  let {
    action,
    targetField,
    targetId,
    idPrefix,
  }: {
    action: string;
    targetField: 'discussionId' | 'replyId';
    targetId: string;
    idPrefix: string;
  } = $props();
</script>

<details class="text-sm">
  <summary class="cursor-pointer text-muted hover:text-red-700 hover:underline">Laporkan</summary>
  <form method="POST" {action} class="mt-2 rounded-lg border border-line bg-paper p-3">
    <input type="hidden" name={targetField} value={targetId} />
    <label for={`${idPrefix}-reason`} class="mb-1 block text-xs font-medium">Alasan</label>
    <select
      id={`${idPrefix}-reason`}
      name="reasonCode"
      required
      class="w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent"
    >
      <option value="">Pilih alasan…</option>
      {#each REASONS as reason}
        <option value={reason.value}>{reason.label}</option>
      {/each}
    </select>
    <label for={`${idPrefix}-details`} class="mt-2 mb-1 block text-xs font-medium">
      Detail (opsional)
    </label>
    <textarea
      id={`${idPrefix}-details`}
      name="details"
      rows={2}
      maxlength={1000}
      placeholder="Konteks tambahan untuk moderator…"
      class="w-full rounded-lg border border-line bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent"
    ></textarea>
    <Turnstile action="report" />
    <button
      type="submit"
      class="mt-2 rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
    >
      Kirim laporan
    </button>
  </form>
</details>
