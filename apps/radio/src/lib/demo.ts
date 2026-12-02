import { createStation, type Station, type TrackRef } from '@station/core';

/**
 * Demo catalogue. Real tracks come from Spotify in M1; the shape is identical, which is the
 * point of `TrackRef`. Keeping a fake pool means the whole app runs with no account.
 */
const t = (
	id: string,
	title: string,
	artist: string,
	album: string,
	minutes: number,
	seconds: number,
	tags: string[]
): TrackRef => ({
	id,
	title,
	artist,
	album,
	durationMs: (minutes * 60 + seconds) * 1000,
	tags
});

export const DEMO_POOLS: Record<string, TrackRef[]> = {
	night: [
		t('n1', 'Coastal Transmitter', 'Marlow', 'Longwave', 4, 12, ['night', 'synth', 'slow']),
		t('n2', 'Static Between Stations', 'Ilse Vane', 'Interference', 3, 47, ['night', 'ambient']),
		t('n3', 'Third Shift', 'Kestrel', 'Nightwork', 5, 3, ['night', 'drive', 'noir']),
		t('n4', 'Halidon Hill', 'Marlow', 'Longwave', 4, 38, ['night', 'melancholy']),
		t('n5', 'Headlights, Nobody', 'Pale Signal', 'No Return', 6, 1, ['drive', 'slow']),
		t('n6', 'Marina Lights Out', 'Ilse Vane', 'Interference', 3, 24, ['night', 'warm'])
	],
	summer: [
		t('s1', 'Tarmac and Salt', 'Beachcomber', 'July', 3, 18, ['summer', 'bright']),
		t('s2', 'Ninety Two Degrees', 'The Palmaires', 'Heatwave', 2, 56, ['summer', 'upbeat']),
		t('s3', 'Poolside Static', 'Beachcomber', 'July', 4, 9, ['summer', 'smooth']),
		t('s4', 'Vespa Nights', 'Renzo', 'Litorale', 3, 41, ['summer', 'italo']),
		t('s5', 'Sunburnt', 'The Palmaires', 'Heatwave', 3, 2, ['summer', 'guitar'])
	],
	industrial: [
		t('i1', 'Foundry Floor', 'Unit 41', 'Cold Press', 5, 22, ['industrial', 'hard']),
		t('i2', 'Hydraulics', 'Unit 41', 'Cold Press', 4, 45, ['industrial', 'machine']),
		t('i3', 'Third Rail', 'Motorneer', 'Concrete', 6, 15, ['industrial', 'dark']),
		t('i4', 'Shift Change', 'Motorneer', 'Concrete', 4, 2, ['industrial', 'chug']),
		t('i5', 'Slag', 'Unit 41', 'Cold Press', 3, 58, ['industrial', 'harsh'])
	],
	latenight: [
		t('l1', 'Blue Hour', 'Sable', 'Quiet Rooms', 4, 51, ['jazz', 'night', 'slow']),
		t('l2', 'Elevator to Nothing', 'Sable', 'Quiet Rooms', 5, 12, ['jazz', 'noir']),
		t('l3', 'Rain on the Awning', 'Okada', 'Two Streets', 3, 33, ['quiet', 'piano']),
		t('l4', 'Last Call', 'Sable', 'Quiet Rooms', 6, 8, ['jazz', 'late']),
		t('l5', 'Somebody Else′s City', 'Okada', 'Two Streets', 4, 26, ['quiet', 'melancholy'])
	]
};

export interface DemoTrack {
	readonly key: string;
	readonly name: string;
	readonly description: string;
	readonly seed: number;
}

export const DEMO_STATIONS: DemoTrack[] = [
	{
		key: 'night',
		name: 'Night Drive',
		description:
			'Longwave synths and slow drums for empty roads. Everything under 100 bpm. Broadcasts from a car park above the coast.',
		seed: 176
	},
	{
		key: 'summer',
		name: 'Litorale',
		description: 'Sun-bleached guitar and Italo bass. Best between 14:00 and sunset.',
		seed: 3417
	},
	{
		key: 'industrial',
		name: 'Foundry',
		description: 'Machines, concrete, third shift. No vocals, no mercy.',
		seed: 90210
	},
	{
		key: 'latenight',
		name: 'Quiet Rooms',
		description: 'Jazz-adjacent, mostly instrumental. For the hour after everyone leaves.',
		seed: 7
	}
];

export function buildDemoStations(now: number): Station[] {
	const taken: number[] = [];
	const out: Station[] = [];

	DEMO_STATIONS.forEach((def, i) => {
		const epochMs = now - (i * 37 + 11) * 60_000;
		const station = createStation({
			slug: def.key,
			name: def.name,
			description: def.description,
			seed: def.seed,
			tracks: DEMO_POOLS[def.key] ?? [],
			epochMs,
			takenFrequencies: taken
		});
		taken.push(station.frequency);
		out.push({ ...station, id: `stn-176-${String(i + 1).padStart(2, '0')}` });
	});

	return out.sort((a, b) => a.frequency - b.frequency);
}
