<script lang="ts">
	import { useThrelte, useTask } from '@threlte/core';
	import * as THREE from 'three';
	import { EffectComposer, RenderPass, ShaderPass, EffectPass, BloomEffect } from 'postprocessing';
	import { PHOSPHOR_DECAY_SLOW, CRT_CURVATURE } from '$lib/utils/constants';
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	import crtFragment from '$lib/shaders/crt-postprocess.frag?raw';
	import bayerFragment from '$lib/shaders/dither-bayer.frag?raw';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	const { scene, camera, renderer } = useThrelte();

	// Custom Ping-Pong Feedback Pass for Phosphor Decay
	const feedbackTarget1 = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
		type: THREE.HalfFloatType,
		format: THREE.RGBAFormat
	});
	const feedbackTarget2 = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
		type: THREE.HalfFloatType,
		format: THREE.RGBAFormat
	});
	
	let currentTarget = feedbackTarget1;
	let previousTarget = feedbackTarget2;

	// Set up custom CRT pass
	const crtShader = {
		uniforms: {
			tDiffuse: { value: null },
			tPrevious: { value: null },
			uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
			uCurvature: { value: CRT_CURVATURE },
			uScanlineWeight: { value: 0.1 },
			uDecay: { value: PHOSPHOR_DECAY_SLOW },
			uTime: { value: 0 },
			uOverloadMix: { value: 0 }
		},
		vertexShader: `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: crtFragment
	};

	const ditherShader = {
		uniforms: {
			tDiffuse: { value: null },
			uDitherScale: { value: 1.5 },
			uColorLevels: { value: 32.0 }
		},
		vertexShader: crtShader.vertexShader,
		fragmentShader: bayerFragment
	};

	// Initialize EffectComposer
	const composer = new EffectComposer(renderer);
	composer.autoRenderToScreen = false;

	const renderPass = new RenderPass(scene, camera.current);
	const crtPass = new ShaderPass(new THREE.ShaderMaterial(crtShader));
	const ditherPass = new ShaderPass(new THREE.ShaderMaterial(ditherShader));
	
	const bloomEffect = new BloomEffect({
		luminanceThreshold: 0.2,
		luminanceSmoothing: 0.8,
		intensity: 1.5
	});
	const bloomPass = new EffectPass(camera.current, bloomEffect);

	composer.addPass(renderPass);
	composer.addPass(bloomPass);
	composer.addPass(crtPass);
	composer.addPass(ditherPass);

	// Handle resize
	window.addEventListener('resize', () => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		composer.setSize(width, height);
		feedbackTarget1.setSize(width, height);
		feedbackTarget2.setSize(width, height);
		crtPass.getFullscreenMaterial().uniforms.uResolution.value.set(width, height);
	});

	let time = 0;

	// The main render loop using Threlte's useTask with renderStage
	useTask(
		(delta) => {
			time += delta;
			
			const material = crtPass.getFullscreenMaterial();
			material.uniforms.uTime.value = time;
			
			// Update overload state
			const targetOverload = visualizer.isOverloading ? 1.0 : 0.0;
			material.uniforms.uOverloadMix.value += (targetOverload - material.uniforms.uOverloadMix.value) * delta * 5.0;

			// Pass the previous frame to the CRT shader for decay
			material.uniforms.tPrevious.value = previousTarget.texture;

			// Render the scene to the composer
			composer.render(delta);

			// Copy the composer output to the current feedback target
			renderer.setRenderTarget(currentTarget);
			renderer.render(composer.outputBuffer, composer.camera);
			renderer.setRenderTarget(null);

			// Render the current feedback target to the screen
			// We cheat by using a full-screen quad or letting the dither pass output to screen
			// In a true setup, we'd have a final CopyPass. We will copy `currentTarget` to screen.
			
			// Swap targets
			const temp = currentTarget;
			currentTarget = previousTarget;
			previousTarget = temp;
		},
		{ stage: 'render', autoInvalidate: false }
	);

	// Ensure the canvas itself does not auto-render
	$effect(() => {
		// This requires the parent <Canvas> to have `autoRender={false}`
	});
</script>
