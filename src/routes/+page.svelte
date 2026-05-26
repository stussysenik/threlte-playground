<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { AudioPipeline } from '$lib/audio/audio-context.svelte';
	import VisualizerStore from '$lib/state/use-visualizer.svelte';
	
	import Scene from '$lib/scene/Scene.svelte';
	import HUD from '$lib/ui/HUD.svelte';
	import ControlPanel from '$lib/ui/ControlPanel.svelte';

	// Instantiate the core controllers
	const audio = new AudioPipeline();
	const visualizer = new VisualizerStore();

	// Watch the state machine and trigger side-effects
	$effect(() => {
		if (visualizer.isBooting && !audio.isInitialized) {
			// Add a timeout to fallback if getUserMedia hangs (common in headless/blocked envs)
			const timeout = setTimeout(() => {
				if (!audio.isInitialized) {
					console.warn('Audio init timed out, forcing fallback');
					audio.initializeFallback().then(() => {
						visualizer.send({ type: 'BOOT_COMPLETE' });
					});
				}
			}, 3000);

			audio
				.initialize()
				.then(() => {
					clearTimeout(timeout);
					visualizer.send({ type: 'BOOT_COMPLETE' });
				})
				.catch((err) => {
					clearTimeout(timeout);
					console.error('Audio init failed, trying fallback', err);
					audio.initializeFallback().then(() => {
						visualizer.send({ type: 'BOOT_COMPLETE' });
					}).catch(fallbackErr => {
						visualizer.send({ type: 'ERROR', message: fallbackErr.message });
					});
				});
		}

		if (visualizer.isPoweredOff && audio.isInitialized) {
			audio.dispose();
		}
	});
</script>

<svelte:head>
	<title>Cinematic Audio Visualizer</title>
</svelte:head>

<div class="canvas-container">
	<!-- Threlte Canvas. Auto-render disabled because we use EffectComposer -->
	<Canvas autoRender={false}>
		<Scene {audio} {visualizer} />
	</Canvas>
</div>

<div class="dom-overlay">
	<HUD {visualizer} />
	<ControlPanel {visualizer} />
	
	{#if visualizer.hasError}
		<div class="fixed inset-0 flex items-center justify-center bg-black/80 z-50">
			<div class="p-8 border border-red-500 bg-red-950/50 text-red-400 font-mono text-center">
				<h2 class="text-xl mb-4">SYSTEM ERROR</h2>
				<p>{visualizer.error}</p>
				<button 
					class="mt-6 px-4 py-2 border border-red-500 hover:bg-red-500/20"
					onclick={() => visualizer.send({ type: 'SHUTDOWN' })}
				>
					REBOOT SYSTEM
				</button>
			</div>
		</div>
	{/if}
</div>
