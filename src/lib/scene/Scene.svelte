<script lang="ts">
	import { T } from '@threlte/core';
	import { AudioPipeline } from '$lib/audio/audio-context.svelte';
	import VisualizerStore from '$lib/state/use-visualizer.svelte';
	import PhosphorGrid from './PhosphorGrid.svelte';
	import LabEnvironment from './LabEnvironment.svelte';
	import DiegeticLights from './DiegeticLights.svelte';
	import CRTScreen from './CRTScreen.svelte';
	import PostProcessing from '$lib/postprocessing/PostProcessing.svelte';

	let {
		audio,
		visualizer
	}: {
		audio: AudioPipeline;
		visualizer: VisualizerStore;
	} = $props();
</script>

<!-- Cinematic framing -->
<T.PerspectiveCamera makeDefault position={[0, 1.2, 3.5]} fov={45} near={0.1} far={20}>
	<!-- Camera looks slightly down at the grid -->
	<T.Group rotation={[-0.2, 0, 0]} />
</T.PerspectiveCamera>

<DiegeticLights {visualizer} />
<LabEnvironment />
<PhosphorGrid {audio} {visualizer} />
<CRTScreen {visualizer} />

<!-- The post-processing pipeline replaces the standard Threlte renderer -->
<PostProcessing {visualizer} />
