// Bayer Matrix Dithering Fragment Shader
// Forces smooth color gradients into textured dot patterns
// Mimics the look of vintage CRT/printed raster graphics

precision highp float;

uniform sampler2D tDiffuse;
uniform float uDitherScale;    // Pattern scale: 1.0 = pixel-perfect, 2.0+ = larger
uniform float uColorLevels;    // Quantization: 4.0 = heavy retro, 32.0 = subtle

varying vec2 vUv;

// 4x4 Bayer threshold matrix (normalized 0–1)
float bayer4x4(vec2 fragCoord) {
	int x = int(mod(fragCoord.x / uDitherScale, 4.0));
	int y = int(mod(fragCoord.y / uDitherScale, 4.0));
	int index = x + y * 4;

	// Hardcoded 4x4 Bayer matrix values / 16.0
	float m[16];
	m[0]  =  0.0 / 16.0;  m[1]  =  8.0 / 16.0;  m[2]  =  2.0 / 16.0;  m[3]  = 10.0 / 16.0;
	m[4]  = 12.0 / 16.0;  m[5]  =  4.0 / 16.0;  m[6]  = 14.0 / 16.0;  m[7]  =  6.0 / 16.0;
	m[8]  =  3.0 / 16.0;  m[9]  = 11.0 / 16.0;  m[10] =  1.0 / 16.0;  m[11] =  9.0 / 16.0;
	m[12] = 15.0 / 16.0;  m[13] =  7.0 / 16.0;  m[14] = 13.0 / 16.0;  m[15] =  5.0 / 16.0;

	// Safe index lookup (avoid out-of-bounds)
	for (int i = 0; i < 16; i++) {
		if (i == index) return m[i];
	}
	return 0.0;
}

void main() {
	vec4 color = texture2D(tDiffuse, vUv);
	float threshold = bayer4x4(gl_FragCoord.xy);

	// Quantize with dither bias: adds ordered noise before rounding
	color.rgb = floor(color.rgb * uColorLevels + threshold) / uColorLevels;

	gl_FragColor = color;
}
