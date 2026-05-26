<script lang="ts">
	import { T, useTask } from '@threlte/core';
	import { PHOSPHOR_GREEN, PHOSPHOR_OVERLOAD, PHOSPHOR_DIM } from '$lib/utils/constants';
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	let intensity = $state(0.5);
	let color = $state(PHOSPHOR_GREEN);
	let targetIntensity = $state(0.5);
	let targetColor = $state(PHOSPHOR_GREEN);

	// Dynamic lighting based on audio peaks
	useTask((delta) => {
		if (visualizer.isOverloading) {
			targetColor = PHOSPHOR_OVERLOAD;
			targetIntensity = 2.0;
		} else if (visualizer.isVisualizing) {
			targetColor = PHOSPHOR_GREEN;
			// Use peak amplitude to drive the main light intensity
			const peak = visualizer.audioBands?.peakAmplitude || 0;
			targetIntensity = 0.5 + peak * 1.5;
		} else {
			targetColor = PHOSPHOR_DIM;
			targetIntensity = 0.2;
		}

		// Smooth lerp
		intensity += (targetIntensity - intensity) * delta * 10.0;
		// Color lerp is more complex, keeping it simple by instant switching for now
		color = targetColor;
	});
</script>

<!-- Ambient fill for the chassis -->
<T.AmbientLight intensity={0.1} />

<!-- Main tube emission light pointing outwards -->
<T.PointLight
	position={[0, 1.0, 1.0]}
	{color}
	{intensity}
	distance={5}
	decay={2}
/>

<!-- Subtle backglow -->
<T.PointLight
	position={[0, 0.5, -1.0]}
	color={PHOSPHOR_DIM}
	intensity={0.2}
	distance={3}
/>
