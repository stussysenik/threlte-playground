<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import * as THREE from 'three';
	import {
		GRID_COLUMNS,
		GRID_ROWS,
		INSTANCE_COUNT,
		BAR_WIDTH,
		BAR_DEPTH,
		GRID_SPACING,
		PHOSPHOR_GREEN,
		PHOSPHOR_DIM,
		SPRING_STIFFNESS_MID,
		SPRING_DAMPING
	} from '$lib/utils/constants';
	import { createSpringArray, DampedSpring } from '$lib/utils/spring';
	import { mapRange, clamp } from '$lib/utils/math';
	import type { AudioPipeline } from '$lib/audio/audio-context.svelte';
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	import vertexShader from '$lib/shaders/phosphor-decay.vert?raw';
	import fragmentShader from '$lib/shaders/phosphor-decay.frag?raw';

	let {
		audio,
		visualizer
	}: {
		audio: AudioPipeline;
		visualizer: VisualizerStore;
	} = $props();

	const { invalidate } = useThrelte();
	
	let meshRef = $state<THREE.InstancedMesh>();

	// Pre-allocate instance attributes
	const dummy = new THREE.Object3D();
	const colorObj = new THREE.Color();
	const baseColor = new THREE.Color(PHOSPHOR_DIM);
	const activeColor = new THREE.Color(PHOSPHOR_GREEN);

	// Custom instance attributes
	const colors = new Float32Array(INSTANCE_COUNT * 3);
	const intensities = new Float32Array(INSTANCE_COUNT);

	// Setup layout offsets
	const gridWidth = (GRID_COLUMNS - 1) * GRID_SPACING;
	const gridDepth = (GRID_ROWS - 1) * GRID_SPACING;
	const offsetX = -gridWidth / 2;
	const offsetZ = -gridDepth / 2;

	// Initialize instances
	$effect(() => {
		if (!meshRef) return;

		for (let i = 0; i < INSTANCE_COUNT; i++) {
			const x = (i % GRID_COLUMNS) * GRID_SPACING + offsetX;
			const z = Math.floor(i / GRID_COLUMNS) * GRID_SPACING + offsetZ;

			dummy.position.set(x, 0, z);
			dummy.scale.set(1, 0.01, 1); // Start flat
			dummy.updateMatrix();
			meshRef.setMatrixAt(i, dummy.matrix);

			baseColor.toArray(colors, i * 3);
			intensities[i] = 0.0;
		}

		meshRef.instanceMatrix.needsUpdate = true;
		meshRef.geometry.setAttribute('aInstanceColor', new THREE.InstancedBufferAttribute(colors, 3));
		meshRef.geometry.setAttribute('aIntensity', new THREE.InstancedBufferAttribute(intensities, 1));
		
		invalidate();
	});

	// Pre-allocate springs (one per column for waveform, one per bin for spectrum)
	const springs = createSpringArray(GRID_COLUMNS, SPRING_STIFFNESS_MID, SPRING_DAMPING);

	// Uniforms for the shader
	const uniforms = {
		uTime: { value: 0 },
		uDecay: { value: 0.94 },
		uScanlineWeight: { value: 0.1 },
		uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
		uOverloadMix: { value: 0.0 }
	};

	let time = 0;

	useTask((delta) => {
		if (!meshRef) return;
		
		time += delta;
		uniforms.uTime.value = time;
		
		// Update overload mix
		const targetOverload = visualizer.isOverloading ? 1.0 : 0.0;
		uniforms.uOverloadMix.value += (targetOverload - uniforms.uOverloadMix.value) * delta * 5.0;

		const isSampling = visualizer.isVisualizing || visualizer.isOverloading || visualizer.isCalibrating;
		let bands = visualizer.audioBands;

		// Sample new audio if we're actively visualizing or calibrating
		if (isSampling && audio.isInitialized) {
			bands = audio.sample();
			visualizer.send({ type: 'AUDIO_DATA', bands });
		}

		const spectrum = bands?.rawSpectrum;
		const gain = visualizer.gain || 0.75;
		const mode = visualizer.mode || 'spectrum';

		for (let x = 0; x < GRID_COLUMNS; x++) {
			let targetHeight = 0.01;
			let targetIntensity = 0.0;

			if (isSampling && spectrum && spectrum.length > 0) {
				if (mode === 'spectrum') {
					// Map x to frequency bin (logarithmic or linear)
					// Simple linear mapping for now
					const binIndex = Math.floor(mapRange(x, 0, GRID_COLUMNS - 1, 0, spectrum.length * 0.5));
					const val = spectrum[binIndex] / 255.0;
					targetHeight = Math.max(0.01, val * 2.0 * gain);
					targetIntensity = val * gain;
				} else if (mode === 'waveform') {
					// Need time domain data for waveform — approximation from subBass for now
					targetHeight = Math.max(0.01, bands.subBass * 2.0 * gain * (Math.sin(x * 0.5 + time * 10) * 0.5 + 0.5));
					targetIntensity = targetHeight;
				}
			}

			// Apply spring physics
			const currentHeight = springs[x].update(targetHeight, delta);

			// Update the grid (extrude the height across rows)
			for (let z = 0; z < GRID_ROWS; z++) {
				const i = z * GRID_COLUMNS + x;
				
				// Optional: add a slight depth falloff or wave effect
				const depthScale = Math.max(0.1, 1.0 - (z / GRID_ROWS) * 0.5);
				const h = Math.max(0.01, currentHeight * depthScale);

				dummy.position.set(
					x * GRID_SPACING + offsetX,
					h / 2, // Pivot at base
					z * GRID_SPACING + offsetZ
				);
				dummy.scale.set(1, h, 1);
				dummy.updateMatrix();
				meshRef.setMatrixAt(i, dummy.matrix);

				// Update intensity and color
				intensities[i] = targetIntensity * depthScale;
				colorObj.lerpColors(baseColor, activeColor, targetIntensity * depthScale);
				colorObj.toArray(colors, i * 3);
			}
		}

		meshRef.instanceMatrix.needsUpdate = true;
		const attrColor = meshRef.geometry.getAttribute('aInstanceColor') as THREE.InstancedBufferAttribute;
		if (attrColor) {
			attrColor.needsUpdate = true;
		}
		const attrIntensity = meshRef.geometry.getAttribute('aIntensity') as THREE.InstancedBufferAttribute;
		if (attrIntensity) {
			attrIntensity.needsUpdate = true;
		}
		
		invalidate();
	});
</script>

<T.InstancedMesh 
	bind:ref={meshRef} 
	args={[undefined, undefined, INSTANCE_COUNT]}
	frustumCulled={false}
>
	<T.BoxGeometry args={[BAR_WIDTH, 1.0, BAR_DEPTH]} />
	
	<!-- Phosphor Decay Shader -->
	<T.ShaderMaterial
		{vertexShader}
		{fragmentShader}
		transparent={true}
		depthWrite={false}
		blending={THREE.AdditiveBlending}
		{uniforms}
	/>
</T.InstancedMesh>
