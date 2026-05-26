// Instanced vertex shader for phosphor grid bars
// Passes per-instance data to fragment shader

attribute vec3 aInstanceColor;
attribute float aIntensity;

varying vec3 vColor;
varying float vIntensity;
varying vec2 vUv;
varying vec3 vWorldPosition;

uniform float uTime;

void main() {
	vUv = uv;
	vColor = aInstanceColor;
	vIntensity = aIntensity;

	// Instance transform is handled by Three.js instanceMatrix
	vec4 worldPos = instanceMatrix * vec4(position, 1.0);
	vWorldPosition = worldPos.xyz;

	gl_Position = projectionMatrix * modelViewMatrix * worldPos;
}
