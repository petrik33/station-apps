<script lang="ts">
	import { onMount } from 'svelte';
	import { Timeline, formatClock, formatFrequency, type Station } from '@station/core';
	import { Button, StationMark, StationRow, Transport } from '@station/ui';
	import { buildDemoStations } from '#lib/demo';

	const bootedAt = Date.now();
	const stations: Station[] = buildDemoStations(bootedAt);
	const timelines = new Map(stations.map((s) => [s.id, new Timeline(s.versions)]));

	let now = $state(bootedAt);
	let paused = $state(false);
	let frozenAt = $state(0);
	/** how far the listener has moved the playhead (skip / resume), simulating a tuner */
	let shiftMs = $state(0);

	let tunedId = $state(stations[0]?.id ?? '');
	let station = $derived(stations.find((s) => s.id === tunedId) ?? stations[0]);
	let timeline = $derived(timelines.get(tunedId) ?? timelines.get(stations[0]?.id ?? ''));
	let clock = $derived(paused ? frozenAt : now);
	let head = $derived(timeline?.at(clock + shiftMs) ?? null);
	let upNext = $derived(head && timeline ? timeline.upcoming(head.endsAt, 3) : []);
	let elapsed = $derived(head?.offsetMs ?? 0);
	let total = $derived(head?.track.durationMs ?? 1);
	let pct = $derived(Math.min(100, Math.max(0, (elapsed / Math.max(1, total)) * 100)));
	let currentTime = $derived(
		new Date(clock).toLocaleTimeString('en-GB', {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		})
	);

	onMount(() => {
		const id = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(id);
	});

	function tune(id: string) {
		tunedId = id;
		shiftMs = 0;
	}

	function togglePlay() {
		if (!paused) {
			frozenAt = now;
			paused = true;
		} else {
			shiftMs += now - frozenAt;
			paused = false;
		}
	}

	function skip() {
		if (!head) return;
		shiftMs += head.endsAt - (clock + shiftMs);
	}

	function onAir(s: Station): string {
		return timelines.get(s.id)?.at(clock)?.track.title ?? '—';
	}

	function flipSurface() {
		const root = document.documentElement;
		root.dataset.theme = root.dataset.theme === 'paper' ? 'night' : 'paper';
	}
</script>

<svelte:head>
	<title>{station?.name ?? 'Stations'} — Station 176</title>
</svelte:head>

<div class="app">
	<header class="bar">
		<div class="brand">
			<span class="wordmark">STATION</span>
			<span class="fig">NO. 176</span>
		</div>
		<div class="right">
			<span class="pill">SIMULATED BROADCAST</span>
			<span class="time">{currentTime}</span>
		</div>
	</header>

	<main>
		<aside class="tuner">
			<div class="rail-head">
				<span>TUNING</span><span>{stations.length} STATIONS</span>
			</div>
			{#each stations as s (s.id)}
				<StationRow
					frequency={formatFrequency(s.frequency)}
					name={s.name}
					now={onAir(s)}
					active={s.id === tunedId}
					onselect={() => tune(s.id)}
				/>
			{/each}
			<div class="band">
				<span>87.5</span><span class="rule"></span><span>108.0</span>
			</div>
			<div class="rail-note">
				Frequencies are assigned once per station and never change. Each station keeps its own
				continuous timeline — tune in at any moment and you land mid-song, where the broadcast
				actually is.
			</div>
		</aside>

		<section class="stage">
			{#if station && head}
				<div class="plate">
					<div class="plate-left">
						<span class="lbl">ON AIR</span>
						<span class="freq">{formatFrequency(station.frequency)}</span>
						<span class="unit">MHz</span>
					</div>
					<div class="plate-right">
						<h1>{station.name}</h1>
						<p>{station.description}</p>
					</div>
					<StationMark n="176" />
				</div>

				<div class="now">
					<div class="now-head">
						<div>
							<div class="lbl">NOW PLAYING · ROTATION {head.lap + 1}</div>
							<div class="title">{head.track.title}</div>
							<div class="artist">{head.track.artist} — {head.track.album}</div>
						</div>
						<div class="times mono">
							{formatClock(elapsed)}<span class="dim"> / {formatClock(total)}</span>
						</div>
					</div>

					<div class="progress" aria-hidden="true"><i style="width:{pct}%"></i></div>

					<Transport
						playing={!paused}
						positionMs={elapsed}
						durationMs={total}
						label={paused ? 'PAUSED — BROADCAST HELD' : 'LIVE FROM THE TIMELINE'}
						sub={`${(head.track.tags ?? []).join(' · ').toUpperCase()} · ${formatClock(
							head.endsAt - (clock + shiftMs)
						)} REMAINING`}
						onplay={togglePlay}
						onnext={skip}
					/>
				</div>

				<div class="next">
					<div class="lbl">UP NEXT</div>
					<ol>
						{#each upNext as track, i (track.id + i)}
							<li>
								<span class="nom">{String(i + 1).padStart(2, '0')}</span>
								<span class="tt">{track.title}</span>
								<span class="aa">{track.artist}</span>
								<span class="dd mono">{formatClock(track.durationMs)}</span>
							</li>
						{/each}
					</ol>
				</div>
			{/if}
		</section>
	</main>

	<footer class="status">
		<div class="left">
			<span>LOCAL STORAGE · NO SERVER</span>
			<span class="sep">/</span>
			<span>AUDIO ENGINE NOT CONNECTED — M2</span>
		</div>
		<div class="right">
			<Button variant="ghost" onclick={flipSurface}>Surfaces</Button>
			<StationMark n="176" placement="inline" />
		</div>
	</footer>
</div>

<style>
	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		max-width: 1180px;
		margin: 0 auto;
		padding: 0 var(--st-s4);
	}

	.bar {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--st-s4);
		padding: var(--st-s4) 0;
		border-bottom: var(--st-hair) solid var(--st-line);
	}
	.brand {
		display: flex;
		align-items: baseline;
		gap: var(--st-s3);
	}
	.wordmark {
		font-weight: 600;
		letter-spacing: 0.14em;
		font-size: var(--st-t-small-size);
	}
	.fig {
		font-family: var(--st-font-mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		color: var(--st-accent-text);
	}
	.right {
		display: flex;
		align-items: baseline;
		gap: var(--st-s4);
	}
	.pill,
	.time {
		font-family: var(--st-font-mono);
		font-size: 9px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--st-faint);
	}
	.time {
		color: var(--st-muted);
		font-variant-numeric: tabular-nums;
	}

	main {
		display: grid;
		grid-template-columns: 320px minmax(0, 1fr);
		flex: 1;
		border-bottom: var(--st-hair) solid var(--st-line);
	}

	.tuner {
		border-right: var(--st-hair) solid var(--st-line);
		padding-bottom: var(--st-s5);
	}
	.rail-head {
		display: flex;
		justify-content: space-between;
		padding: var(--st-s3);
		font-family: var(--st-font-mono);
		font-size: 9px;
		letter-spacing: 0.14em;
		color: var(--st-faint);
		border-bottom: var(--st-hair) solid var(--st-line);
	}
	.band {
		display: flex;
		align-items: center;
		gap: var(--st-s2);
		padding: var(--st-s3);
		font-family: var(--st-font-mono);
		font-size: 9px;
		color: var(--st-faint);
		letter-spacing: 0.08em;
	}
	.band .rule {
		flex: 1;
		height: 1px;
		background: var(--st-line);
	}
	.rail-note {
		padding: var(--st-s3);
		font-size: 11px;
		line-height: 1.5;
		color: var(--st-faint);
		max-width: 34ch;
	}

	.stage {
		padding: var(--st-s5);
		display: flex;
		flex-direction: column;
		gap: var(--st-s5);
		min-width: 0;
	}

	.plate {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 190px) minmax(0, 1fr);
		gap: var(--st-s5);
		border: var(--st-hair) solid var(--st-line);
		background: var(--st-surface);
		padding: var(--st-s5) var(--st-s5) 34px;
	}
	.plate-left {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.lbl {
		font-family: var(--st-font-mono);
		font-size: 9px;
		letter-spacing: 0.16em;
		color: var(--st-faint);
	}
	.freq {
		font-family: var(--st-font-mono);
		font-size: 44px;
		line-height: 1;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
		color: var(--st-accent-text);
	}
	.unit {
		font-family: var(--st-font-mono);
		font-size: 9px;
		letter-spacing: 0.14em;
		color: var(--st-faint);
	}
	.plate-right h1 {
		margin: 0 0 var(--st-s2);
		font-size: var(--st-t-section-size);
		line-height: var(--st-t-section-line);
		letter-spacing: var(--st-t-section-track);
		font-weight: var(--st-t-section-weight);
	}
	.plate-right p {
		margin: 0;
		color: var(--st-muted);
		font-size: var(--st-t-small-size);
		line-height: 1.5;
		max-width: 52ch;
	}

	.now-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--st-s4);
		margin-bottom: var(--st-s3);
	}
	.title {
		font-size: var(--st-t-title-size);
		line-height: 1.05;
		letter-spacing: var(--st-t-title-track);
		font-weight: 600;
		margin-top: 6px;
	}
	.artist {
		color: var(--st-muted);
		font-size: var(--st-t-small-size);
		margin-top: 4px;
	}
	.times {
		font-size: var(--st-t-small-size);
		color: var(--st-fg);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.dim {
		color: var(--st-faint);
	}
	.mono {
		font-family: var(--st-font-mono);
	}

	.progress {
		height: 2px;
		background: var(--st-line-strong);
		position: relative;
		margin-bottom: var(--st-s4);
	}
	.progress i {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--st-accent);
		transition: width 1s linear;
	}

	.next ol {
		list-style: none;
		margin: var(--st-s2) 0 0;
		padding: 0;
	}
	.next li {
		display: grid;
		grid-template-columns: 28px minmax(0, 1.4fr) minmax(0, 1fr) 52px;
		gap: var(--st-s3);
		align-items: baseline;
		padding: var(--st-s2) 0;
		border-bottom: var(--st-hair) solid var(--st-line);
		font-size: var(--st-t-small-size);
	}
	.nom {
		font-family: var(--st-font-mono);
		font-size: 9px;
		color: var(--st-faint);
	}
	.tt {
		color: var(--st-fg);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.aa {
		color: var(--st-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.dd {
		text-align: right;
		font-size: 10px;
		color: var(--st-faint);
	}

	.status {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--st-s4);
		padding: var(--st-s3) 0;
		font-family: var(--st-font-mono);
		font-size: 9px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--st-faint);
	}
	.status .left {
		display: flex;
		gap: var(--st-s2);
		align-items: center;
	}
	.status .right {
		display: flex;
		gap: var(--st-s4);
		align-items: center;
	}

	@media (max-width: 860px) {
		main {
			grid-template-columns: 1fr;
		}
		.tuner {
			border-right: 0;
			border-bottom: var(--st-hair) solid var(--st-line);
		}
		.stage {
			padding: var(--st-s4);
		}
		.plate {
			grid-template-columns: 1fr;
		}
		.title {
			font-size: var(--st-t-section-size);
		}
		.status .left {
			display: none;
		}
	}
</style>
