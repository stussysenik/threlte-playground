import type { AudioBands, FrequencyBandConfig, FrequencyBandIndices } from './types';

/**
 * Computes the FFT bin indices for each frequency band based on sample rate and FFT size.
 */
export function computeBandIndices(sampleRate: number, fftSize: number): FrequencyBandConfig {
	const hzPerBin = sampleRate / fftSize;

	return {
		subBass: { start: Math.floor(20 / hzPerBin), end: Math.floor(150 / hzPerBin) },
		mid: { start: Math.floor(150 / hzPerBin), end: Math.floor(4000 / hzPerBin) },
		presence: { start: Math.floor(4000 / hzPerBin), end: Math.floor(20000 / hzPerBin) }
	};
}

/**
 * Extracts normalized energy (0-1) for a specific frequency band.
 */
export function extractBandEnergy(data: Uint8Array, start: number, end: number): number {
	let sum = 0;
	const count = end - start;
	if (count <= 0) return 0;

	for (let i = start; i < end && i < data.length; i++) {
		sum += data[i];
	}

	return sum / count / 255;
}

/**
 * Extracts all audio bands and detects clipping.
 */
export function extractBands(
	analyser: AnalyserNode,
	frequencyData: Uint8Array,
	timeDomainData: Uint8Array,
	bandConfig: FrequencyBandConfig
): AudioBands {
	analyser.getByteFrequencyData(frequencyData);
	analyser.getByteTimeDomainData(timeDomainData);

	// Extract band energy
	const subBass = extractBandEnergy(frequencyData, bandConfig.subBass.start, bandConfig.subBass.end);
	const mid = extractBandEnergy(frequencyData, bandConfig.mid.start, bandConfig.mid.end);
	const presence = extractBandEnergy(frequencyData, bandConfig.presence.start, bandConfig.presence.end);

	// Detect clipping from time domain
	let peakAmplitude = 0;
	for (let i = 0; i < timeDomainData.length; i++) {
		const amplitude = Math.abs(timeDomainData[i] - 128) / 128;
		if (amplitude > peakAmplitude) {
			peakAmplitude = amplitude;
		}
	}

	const isClipping = peakAmplitude > 0.95;

	return {
		subBass,
		mid,
		presence,
		isClipping,
		isOverloading: false, // Tracked externally across frames
		rawSpectrum: frequencyData,
		peakAmplitude
	};
}
