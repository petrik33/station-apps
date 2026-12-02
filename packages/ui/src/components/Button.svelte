<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    variant = 'secondary',
    disabled = false,
    type = 'button',
    onclick,
    children
  }: {
    variant?: 'primary' | 'secondary' | 'ghost';
    disabled?: boolean;
    type?: 'button' | 'submit';
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  } = $props();
</script>

<button class="btn {variant}" {type} {disabled} {onclick}>
  {@render children()}
</button>

<style>
  .btn {
    appearance: none;
    font: inherit;
    font-size: var(--st-t-small-size);
    font-weight: 500;
    line-height: 1;
    padding: 9px 14px;
    border-radius: var(--st-r);
    border: var(--st-hair) solid transparent;
    cursor: pointer;
    transition:
      background var(--st-t-fast) var(--st-ease),
      border-color var(--st-t-fast) var(--st-ease),
      color var(--st-t-fast) var(--st-ease);
  }
  .btn:focus-visible {
    outline: 2px solid var(--st-accent);
    outline-offset: 2px;
  }
  .btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .primary {
    background: var(--st-accent);
    color: var(--st-accent-ink);
  }
  .primary:hover:not(:disabled) {
    background: color-mix(in oklab, var(--st-accent) 84%, #000);
  }
  .secondary {
    background: transparent;
    border-color: var(--st-line-strong);
    color: var(--st-fg);
  }
  .secondary:hover:not(:disabled) {
    background: var(--st-raise);
  }
  .ghost {
    background: transparent;
    color: var(--st-muted);
  }
  .ghost:hover:not(:disabled) {
    color: var(--st-fg);
  }
</style>
