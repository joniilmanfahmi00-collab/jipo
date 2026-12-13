<script lang="ts">
  import { enhance } from '$app/forms';

  let {
    action,
    targetType,
    targetId,
    voted,
    count,
    disabled,
  }: {
    action: string;
    targetType: 'discussion' | 'reply';
    targetId: string;
    voted: boolean;
    count: number;
    disabled?: boolean;
  } = $props();

  let pending = $state(false);
</script>

<form
  method="POST"
  {action}
  use:enhance={() => {
    pending = true;
    return async ({ update }) => {
      pending = false;
      await update();
    };
  }}
>
  <input type="hidden" name="targetType" value={targetType} />
  <input type="hidden" name="targetId" value={targetId} />
  <button
    type="submit"
    disabled={disabled || pending}
    title={voted ? 'Batalkan upvote' : 'Upvote'}
    aria-pressed={voted}
    aria-label={voted ? `Batalkan upvote (${count})` : `Upvote (${count})`}
    class="flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium no-underline transition-colors {voted
      ? 'border-accent bg-accent-soft text-accent'
      : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-accent'} disabled:opacity-60"
  >
    <span aria-hidden="true">▲</span>
    <span>{count}</span>
  </button>
</form>
