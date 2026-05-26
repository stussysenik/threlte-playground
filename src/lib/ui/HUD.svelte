<script lang="ts">
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	// Format number to 2 decimal places
	const fmt = (n: number | undefined) => (n || 0).toFixed(2);
</script>

<div class="perf-hud">
	<dl>
		<dt>STATUS</dt>
		<dd class:text-red-500={visualizer.isOverloading}>{visualizer.state.toUpperCase()}</dd>
		<br />

		<dt>MODE</dt>
		<dd>{visualizer.mode.toUpperCase()}</dd>
		<br />

		<dt>GAIN</dt>
		<dd>{fmt(visualizer.gain)}</dd>
		<br />

		{#if visualizer.isVisualizing || visualizer.isOverloading}
			<dt>BASS</dt>
			<dd>{fmt(visualizer.audioBands?.subBass)}</dd>
			<br />
			<dt>MID</dt>
			<dd>{fmt(visualizer.audioBands?.mid)}</dd>
			<br />
			<dt>HIGH</dt>
			<dd>{fmt(visualizer.audioBands?.presence)}</dd>
			<br />
			<dt>PEAK</dt>
			<dd class:text-red-500={visualizer.audioBands?.isClipping}>
				{fmt(visualizer.audioBands?.peakAmplitude)}
			</dd>
			<br />
			<dt>OVL_CNT</dt>
			<dd>{visualizer.snapshot.context.overloadCount}</dd>
		{/if}
	</dl>
</div>
