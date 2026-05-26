<script lang="ts">
	import { useThrelte, useTask } from '@threlte/core';
	import * as THREE from 'three';
	import { EffectComposer, RenderPass, ShaderPass, EffectPass, BloomEffect } from 'postprocessing';
	import { PHOSPHOR_DECAY_SLOW, CRT_CURVATURE } from '$lib/utils/constants';
	import type VisualizerStore from '$lib/state/use-visualizer.svelte';

	import crtFragment from '$lib/shaders/crt-postprocess.frag?raw';
	import bayerFragment from '$lib/shaders/dither-bayer.frag?raw';

	let { visualizer }: { visualizer: VisualizerStore } = $props();

	const threlte = useThrelte();

	// State for our pipeline objects
	let composer: EffectComposer | undefined = $state();
	let crtPass: ShaderPass | undefined;
	let feedbackTarget1: THREE.WebGLRenderTarget | undefined;
	let feedbackTarget2: THREE.WebGLRenderTarget | undefined;
	let currentTarget: THREE.WebGLRenderTarget | undefined;
	let previousTarget: THREE.WebGLRenderTarget | undefined;

	// Full-screen quad for copying buffers
	const copyScene = new THREE.Scene();
	const copyCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const copyMesh = new THREE.Mesh(
		new THREE.PlaneGeometry(2, 2),
		new THREE.MeshBasicMaterial({ transparent: true })
	);
	copyScene.add(copyMesh);

	$effect(() => {
		const { renderer, scene, camera } = threlte;
		// In Threlte v8, camera is often a Ref/Store
		const actualCamera = (camera as any).current || camera;
		if (!renderer || !actualCamera || !scene) return;

		const width = window.innerWidth;
		const height = window.innerHeight;

		// Initialize targets
		feedbackTarget1 = new THREE.WebGLRenderTarget(width, height, {
			type: THREE.HalfFloatType,
			format: THREE.RGBAFormat
		});
		feedbackTarget2 = new THREE.WebGLRenderTarget(width, height, {
			type: THREE.HalfFloatType,
			format: THREE.RGBAFormat
		});
		currentTarget = feedbackTarget1;
		previousTarget = feedbackTarget2;

		// Set up custom CRT pass
		const crtShader = {
			uniforms: {
				tDiffuse: { value: null },
				tPrevious: { value: null },
				uResolution: { value: new THREE.Vector2(width, height) },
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
					gl_Position = vec4(position.xy, 0.0, 1.0);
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
		const newComposer = new EffectComposer(renderer);
		newComposer.autoRenderToScreen = false;

		const renderPass = new RenderPass(scene, actualCamera);
		crtPass = new ShaderPass(new THREE.ShaderMaterial(crtShader));
		const ditherPass = new ShaderPass(new THREE.ShaderMaterial(ditherShader));
		
		const bloomEffect = new BloomEffect({
			luminanceThreshold: 0.2,
			luminanceSmoothing: 0.8,
			intensity: 1.5
		});
		const bloomPass = new EffectPass(actualCamera, bloomEffect);

		newComposer.addPass(renderPass);
		newComposer.addPass(bloomPass);
		newComposer.addPass(crtPass);
		newComposer.addPass(ditherPass);

		composer = newComposer;

		const handleResize = () => {
			const w = window.innerWidth;
			const h = window.innerHeight;
			composer?.setSize(w, h);
			feedbackTarget1?.setSize(w, h);
			feedbackTarget2?.setSize(w, h);
			if (crtPass) {
				crtPass.getFullscreenMaterial().uniforms.uResolution.value.set(w, h);
			}
		};

		window.addEventListener('resize', handleResize);

		return () => {
			window.removeEventListener('resize', handleResize);
			composer?.dispose();
			feedbackTarget1?.dispose();
			feedbackTarget2?.dispose();
			composer = undefined;
		};
	});

	let time = 0;

	useTask((delta) => {
		if (!composer || !threlte.renderer || !crtPass || !previousTarget || !currentTarget) return;
		
		time += delta;
		
		try {
			// Update uniforms
			const material = crtPass.getFullscreenMaterial();
			material.uniforms.uTime.value = time;
			const targetOverload = visualizer.isOverloading ? 1.0 : 0.0;
			material.uniforms.uOverloadMix.value += (targetOverload - material.uniforms.uOverloadMix.value) * delta * 5.0;

			// Pass the previous frame to the CRT shader for decay
			material.uniforms.tPrevious.value = previousTarget.texture;

			// 1. Render the scene to the composer's internal buffer
			composer.render(delta);

			// 2. Copy the composer output to the current feedback target
			copyMesh.material.map = composer.outputBuffer.texture;
			threlte.renderer.setRenderTarget(currentTarget);
			threlte.renderer.render(copyScene, copyCamera);
			
			// 3. Render the feedback target to the screen
			threlte.renderer.setRenderTarget(null);
			threlte.renderer.render(copyScene, copyCamera);

			// 4. Swap targets for next frame
			const temp = currentTarget;
			currentTarget = previousTarget;
			previousTarget = temp;

			threlte.invalidate();
		} catch (err) {
			console.error('Render error:', err);
		}
	});
</script>
