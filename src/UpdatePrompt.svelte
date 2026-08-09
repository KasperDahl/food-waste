<script>
  import { pwa } from './pwa.svelte.js'
</script>

{#if pwa.needRefresh}
  <div class="toast" role="status" aria-live="polite">
    <span class="msg">Ny version tilgængelig</span>
    <button class="apply" on:click={pwa.applyUpdate}>Opdatér</button>
    <button
      class="dismiss"
      on:click={() => (pwa.needRefresh = false)}
      aria-label="Luk"
      title="Luk"
    >×</button>
  </div>
{/if}

<style>
  .toast {
    position: fixed;
    left: 50%;
    bottom: 1rem;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.6rem 0.5rem 1rem;
    background: #1e293b;
    color: #fff;
    border-radius: 10px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    font-size: 0.875rem;
    z-index: 1000;
    max-width: calc(100vw - 2rem);
  }
  .msg {
    white-space: nowrap;
  }
  .apply {
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 0.35rem 0.75rem;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.15s;
  }
  .apply:hover {
    background: #1d4ed8;
  }
  .dismiss {
    background: transparent;
    color: #cbd5e1;
    border: none;
    border-radius: 6px;
    width: 1.75rem;
    height: 1.75rem;
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .dismiss:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
  }
</style>
