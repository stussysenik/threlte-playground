<script lang="ts">
	import { T } from '@threlte/core';
	import * as THREE from 'three';
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	// A subtle curvature mesh that sits *in front* of the grid
	// to capture reflections and provide a physical bounds to the screen
</script>

<T.Mesh position={[0, 0.5, 1.5]}>
	<!-- Slightly curved screen bounds -->
	<T.PlaneGeometry args={[3.2, 2.0, 16, 16]} />
	<T.MeshPhysicalMaterial
		color={0x050505}
		transmission={0.95}
		opacity={1}
		transparent={true}
		roughness={0.05}
		metalness={0.1}
		clearcoat={1.0}
		clearcoatRoughness={0.1}
		side={THREE.DoubleSide}
	/>
</T.Mesh>
