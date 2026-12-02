<script lang="ts">
  /**
   * Transport bar. The play button is the only filled accent surface in the app.
   */
  let {
    playing = true,
    positionMs = 0,
    durationMs = 1,
    label = '',
    sub = '',
    onplay,
    onnext
  }: {
    playing?: boolean;
    positionMs?: number;
    durationMs?: number;
    label?: string;
    sub?: string;
    onplay?: () => void;
    onnext?: () => void;
  } = $props();

  let pct = $derived(Math.min(100, Math.max(0, (positionMs / Math.max(1, durationMs)) * 100)));
</script>

<div class="transport">
  <button class="play" onclick={onplay} aria-label={playing ? 'Pause' : 'Play'}>
    {#if playing}
      <svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="0" width="3.5" height="12" /><rect x="7.5" y="0" width="3.5" height="12" /></svg>
    {:else}
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 0 L11 6 L1 12 Z" /></svg>
    {/if}
  </button>

  <div class="meta">
    <div class="label">{label}</div>
    <div class="sub">{sub}</div>
  </div>

  <div class="track" aria-hidden="true"><i style="width:{pct}%"></i></div>

  <button class="next" onclick={onnext} aria-label="Next track">
    <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 0 L8 6 L1 12 Z" /><rect x="9" y="0" width="2" height="12" /></svg>
  </button>
</div>

<style>
  .transport {
    display: flex;
    align-items: center;
    gap: var(--st-s3);
    padding: var(--st-s3);
    border: var(--st-hair) solid var(--st-line);
    background: var(--st-surface);
  }
  .play {
    appearance: none;
    flex: 0 0 auto;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: var(--st-r);
    background: var(--st-accent);
    color: var(--st-accent-ink);
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .play svg {
    width: 11px;
    height: 11px;
    fill: currentColor;
  }
  .play:focus-visible,
  .next:focus-visible {
    outline: 2px solid var(--st-accent);
    outline-offset: 2px;
  }
  .meta {
    min-width: 0;
    flex: 1;
  }
  .label {
    font-family: var(--st-font-mono);
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--st-fg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sub {
    font-family: var(--st-font-mono);
    font-size: 9px;
    letter-spacing: 0.08em;
    color: var(--st-faint);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .track {
    flex: 0 0 26%;
    height: 2px;
    background: var(--st-line-strong);
    position: relative;
  }
  .track i {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--st-accent);
    transition: width 1s linear;
  }
  .next {
    appearance: none;
    background: none;
    border: 0;
    padding: 4px;
    cursor: pointer;
    color: var(--st-muted);
    display: grid;
    place-items: center;
  }
  .next:hover {
    color: var(--st-fg);
  }
  .next svg {
    width: 10px;
    height: 10px;
    fill: currentColor;
  }
  @media (max-width: 560px) {
    .track {
      display: none;
    }
  }
</style>
