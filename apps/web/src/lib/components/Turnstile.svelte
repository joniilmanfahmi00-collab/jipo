<script lang="ts">
  import { onMount } from 'svelte';
  import { PUBLIC_TURNSTILE_SITE_KEY } from '$app/env/public';

  interface TurnstileApi {
    render(container: HTMLElement, options: Record<string, unknown>): string;
    remove(widgetId: string): void;
    reset(widgetId: string): void;
  }

  let { action = 'submit' }: { action?: string } = $props();

  let container: HTMLDivElement | undefined = $state();
  let token = $state('');
  let widgetId: string | null = null;

  const enabled = $derived(!!PUBLIC_TURNSTILE_SITE_KEY);

  function turnstileApi(): TurnstileApi | undefined {
    return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
  }

  function loadScript(): Promise<void> {
    if (turnstileApi()) return Promise.resolve();
    const existing = document.getElementById('cf-turnstile-script');
    if (existing) {
      return new Promise((resolve) =>
        existing.addEventListener('load', () => resolve(), { once: true }),
      );
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.id = 'cf-turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Gagal memuat Turnstile'));
      document.head.appendChild(script);
    });
  }

  onMount(() => {
    if (!PUBLIC_TURNSTILE_SITE_KEY) return;
    let disposed = false;
    loadScript()
      .then(() => {
        const api = turnstileApi();
        if (disposed || !container || !api) return;
        widgetId = api.render(container, {
          sitekey: PUBLIC_TURNSTILE_SITE_KEY,
          action,
          theme: 'light',
          callback: (value: string) => (token = value),
          'expired-callback': () => (token = ''),
          'error-callback': () => (token = ''),
        });
      })
      .catch(() => {
        // Widget gagal dimuat: biarkan form tetap bisa dikirim; server yang
        // memutuskan (menolak bila secret Turnstile aktif).
      });

    return () => {
      disposed = true;
      const api = turnstileApi();
      if (widgetId && api) api.remove(widgetId);
    };
  });
</script>

<input type="hidden" name="turnstileToken" value={token} />
{#if enabled}
  <div bind:this={container} class="mt-1" aria-label="Verifikasi anti-bot"></div>
{/if}
