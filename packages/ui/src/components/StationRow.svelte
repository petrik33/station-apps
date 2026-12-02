<script lang="ts">
  let {
    frequency,
    name,
    now = '',
    active = false,
    onselect
  }: {
    frequency: string;
    name: string;
    now?: string;
    active?: boolean;
    onselect?: () => void;
  } = $props();
</script>

<button class="row" class:active onclick={onselect}>
  <span class="freq">{frequency}</span>
  <span class="meta">
    <span class="name">{name}</span>
    {#if now}<span class="now">{now}</span>{/if}
  </span>
  <span class="tick" aria-hidden="true"></span>
</button>

<style>
  .row {
    appearance: none;
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr) 16px;
    align-items: center;
    gap: var(--st-s3);
    width: 100%;
    text-align: left;
    background: transparent;
    border: 0;
    border-bottom: var(--st-hair) solid var(--st-line);
    padding: var(--st-s3) var(--st-s3);
    cursor: pointer;
    color: inherit;
    font: inherit;
    transition: background var(--st-t-fast) var(--st-ease);
  }
  .row:hover {
    background: var(--st-raise);
  }
  .row:focus-visible {
    outline: 2px solid var(--st-accent);
    outline-offset: -2px;
  }
  .active {
    background: var(--st-accent-wash);
  }
  .freq {
    font-family: var(--st-font-mono);
    font-size: var(--st-t-small-size);
    font-variant-numeric: tabular-nums;
    color: var(--st-muted);
    letter-spacing: 0.02em;
  }
  .active .freq {
    color: var(--st-accent-text);
  }
  .meta {
    min-width: 0;
  }
  .name {
    display: block;
    font-size: var(--st-t-body-size);
    color: var(--st-fg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .now {
    display: block;
    font-family: var(--st-font-mono);
    font-size: 10px;
    letter-spacing: 0.06em;
    color: var(--st-faint);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .active .now {
    color: color-mix(in oklab, var(--st-muted) 88%, var(--st-fg));
  }
  .tick {
    width: 5px;
    height: 5px;
    background: transparent;
    justify-self: end;
  }
  .active .tick {
    background: var(--st-accent);
  }
</style>
