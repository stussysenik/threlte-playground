// CRT Phosphor Decay Fragment Shader
// Simulates P31 green phosphor glow with temporal decay trails
//
// Architecture: This shader is used in the phosphor grid material.
// The actual decay persistence (ping-pong FBO) is handled in
// the post-processing pipeline, not here. This shader handles:
// 1. Per-bar phosphor emission color
// 2. Intensity-based glow falloff
// 3. Scanline modulation
// 4. Edge glow (bloom-friendly emission)

precision highp float;

varying vec3 vColor;
varying float vIntensity;
varying vec2 vUv;
varying vec3 vWorldPosition;

uniform float uTime;
uniform float uDecay;         // 0.92 - 0.96
uniform float uScanlineWeight; // 0.05 - 0.15
uniform vec2 uResolution;
uniform float uOverloadMix;   // 0.0 = normal, 1.0 = full overload

// P31 phosphor green with slight cyan tint
const vec3 PHOSPHOR_BASE = vec3(0.0, 1.0, 0.15);
const vec3 PHOSPHOR_DIM = vec3(0.05, 0.15, 0.04);
const vec3 OVERLOAD_RED = vec3(1.0, 0.2, 0.1);

void main() {
	// Intensity-driven emission
	float intensity = clamp(vIntensity, 0.0, 1.0);

	// Luminance from vertex color (allows per-instance tinting)
	float luminance = dot(vColor, vec3(0.299, 0.587, 0.114));

	// P31 phosphor emission: bright green at high intensity, dim at low
	vec3 emission = mix(PHOSPHOR_DIM, PHOSPHOR_BASE, intensity * luminance);

	// Edge glow: brighter at bar edges for bloom pickup
	float edgeGlow = 1.0 - smoothstep(0.0, 0.3, abs(vUv.x - 0.5) * 2.0);
	edgeGlow *= 1.0 - smoothstep(0.0, 0.1, abs(vUv.y - 0.5) * 2.0);
	emission += emission * edgeGlow * 0.3;

	// Scanline modulation (horizontal bands)
	float scanline = sin(gl_FragCoord.y * 3.14159 * 1.5) * uScanlineWeight;
	emission -= vec3(scanline);

	// Height-based intensity falloff: bars glow brightest at top
	float heightFade = smoothstep(0.0, 0.8, vUv.y);
	emission *= mix(0.4, 1.0, heightFade);

	// Overload: shift toward hot white/red
	vec3 overloadColor = mix(vec3(1.0), OVERLOAD_RED, sin(uTime * 15.0) * 0.5 + 0.5);
	emission = mix(emission, overloadColor * intensity, uOverloadMix);

	// Final alpha: dim bars are transparent for clean compositing
	float alpha = smoothstep(0.01, 0.05, intensity);

	gl_FragColor = vec4(emission, alpha);
}
