// CRT Post-Processing Fragment Shader
// Applies scanlines, barrel distortion (CRT curvature), and phosphor persistence
// Used as a custom ShaderPass in the EffectComposer pipeline

precision highp float;

uniform sampler2D tDiffuse;      // Current scene render
uniform sampler2D tPrevious;     // Previous frame (feedback buffer)
uniform vec2 uResolution;
uniform float uCurvature;        // 4.0 - 8.0 typical
uniform float uScanlineWeight;   // 0.05 - 0.15
uniform float uDecay;            // 0.90 - 0.96, phosphor persistence
uniform float uTime;
uniform float uOverloadMix;      // 0 = normal, 1 = glitch mode

varying vec2 vUv;

// Barrel distortion — simulates CRT screen curvature
vec2 curveUV(vec2 uv, float curvature) {
	uv = uv * 2.0 - 1.0;
	vec2 offset = abs(uv.yx) / curvature;
	uv = uv + uv * offset * offset;
	uv = uv * 0.5 + 0.5;
	return uv;
}

void main() {
	// Apply barrel distortion
	vec2 curved = curveUV(vUv, uCurvature);

	// Black border outside the curved screen area
	if (curved.x < 0.0 || curved.x > 1.0 || curved.y < 0.0 || curved.y > 1.0) {
		gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
		return;
	}

	// Sample current and previous frames
	vec4 current = texture2D(tDiffuse, curved);
	vec4 previous = texture2D(tPrevious, curved);

	// Phosphor decay: max of current emission and faded previous
	// Using max() prevents over-saturation vs additive blending
	float currentLum = dot(current.rgb, vec3(0.299, 0.587, 0.114));
	vec3 greenEmission = vec3(0.0, currentLum, currentLum * 0.15);
	vec3 decayed = previous.rgb * uDecay;
	vec3 result = max(current.rgb, decayed);

	// Scanlines — modulated by pixel row
	float scanline = sin(curved.y * uResolution.y * 3.14159) * uScanlineWeight;
	result -= vec3(scanline * 0.5);

	// Subtle interlace flicker (every other frame)
	float interlace = mod(gl_FragCoord.y + uTime * 60.0, 2.0) < 1.0 ? 0.97 : 1.0;
	result *= interlace;

	// Vignette from curvature — natural darkening at edges
	float dist = length(curved - 0.5);
	float vignette = smoothstep(0.7, 0.3, dist);
	result *= vignette;

	// Overload glitch: violent RGB shift + resolution degradation
	if (uOverloadMix > 0.01) {
		float glitchOffset = uOverloadMix * 0.02 * sin(uTime * 50.0 + curved.y * 100.0);
		float r = texture2D(tDiffuse, curved + vec2(glitchOffset, 0.0)).r;
		float b = texture2D(tDiffuse, curved - vec2(glitchOffset, 0.0)).b;
		result.r = mix(result.r, r, uOverloadMix);
		result.b = mix(result.b, b, uOverloadMix);

		// Frame tearing
		float tear = step(0.98, fract(sin(uTime * 73.0 + curved.y * 37.0) * 43758.5453));
		result += vec3(tear * uOverloadMix * 0.3);
	}

	gl_FragColor = vec4(result, 1.0);
}
