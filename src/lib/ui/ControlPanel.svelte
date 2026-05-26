<script lang="ts">
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';
	import type { VisualizerMode } from '$lib/state/types';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	function handlePower() {
		if (visualizer.isPoweredOff) {
			visualizer.send({ type: 'POWER_ON' });
		} else {
			visualizer.send({ type: 'SHUTDOWN' });
		}
	}

	function handleMode() {
		const current = visualizer.mode;
		const modes: VisualizerMode[] = ['spectrum', 'waveform'];
		const next = modes[(modes.indexOf(current) + 1) % modes.length];
		visualizer.send({ type: 'MODE_CHANGE', mode: next });
	}

	function handleGainChange(e: Event) {
		const target = e.target as HTMLInputElement;
		visualizer.send({ type: 'GAIN_CHANGE', value: parseFloat(target.value) });
	}
</script>

<div class="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-8 bg-black/80 p-6 rounded-lg border border-[#1a3a1a] backdrop-blur-md">
	<!-- Power Switch -->
	<div class="flex flex-col items-center gap-2">
		<button
			class="switch-track"
			data-on={!visualizer.isPoweredOff}
			onclick={handlePower}
			aria-label="Power"
		>
			<div class="switch-thumb"></div>
		</button>
		<span class="text-xs tracking-widest text-[#1a3a1a] uppercase font-mono">POWER</span>
	</div>

	<!-- Mode Toggle -->
	<div class="flex flex-col items-center gap-2">
		<button
			class="px-4 py-2 bg-[#121212] border border-[#1a3a1a] rounded text-sm text-[#39ff14] hover:bg-[#1a3a1a]/30 transition-colors uppercase"
			onclick={handleMode}
			disabled={visualizer.isPoweredOff || visualizer.isBooting}
		>
			{visualizer.mode}
		</button>
		<span class="text-xs tracking-widest text-[#1a3a1a] uppercase font-mono">MODE</span>
	</div>

	<!-- Gain Knob (Slider for now) -->
	<div class="flex flex-col items-center gap-2">
		<input
			type="range"
			min="0"
			max="2"
			step="0.1"
			value={visualizer.gain}
			oninput={handleGainChange}
			disabled={visualizer.isPoweredOff || visualizer.isBooting}
			class="w-32 accent-[#39ff14]"
		/>
		<span class="text-xs tracking-widest text-[#1a3a1a] uppercase font-mono">GAIN</span>
	</div>
</div>
