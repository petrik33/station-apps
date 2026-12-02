<script lang="ts">
  /**
   * The signature. One per screen, always composed last, never interactive.
   * 9px mono · +16% tracking · 55% of muted ink.
   */
  let {
    n = '176',
    placement = 'corner',
    class: className = ''
  }: {
    n?: string | number;
    placement?: 'corner' | 'inline';
    class?: string;
  } = $props();
</script>

<span class="mark {placement} {className}" aria-hidden="true">STATION {n}</span>

<style>
  .mark {
    font-family: var(--st-font-mono);
    font-size: 9px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
    color: var(--st-muted);
    opacity: 0.55;
    user-select: none;
    pointer-events: none;
    white-space: nowrap;
  }
  .corner {
    position: absolute;
    right: 10px;
    bottom: 8px;
  }
</style>
