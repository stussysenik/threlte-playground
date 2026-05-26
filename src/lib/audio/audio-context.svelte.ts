import { extractBands, computeBandIndices } from './frequency-splitter';
import type { AudioBands, FrequencyBandConfig } from './types';
import { EMPTY_BANDS } from './types';

export class AudioPipeline {
	audioContext: AudioContext | null = null;
	stream: MediaStream | null = null;
	analyser: AnalyserNode | null = null;
	source: MediaStreamAudioSourceNode | null = null;
	oscillator: OscillatorNode | null = null;

	frequencyData: Uint8Array = new Uint8Array(0);
	timeDomainData: Uint8Array = new Uint8Array(0);
	bandConfig: FrequencyBandConfig | null = null;

	isInitialized = $state(false);
	error = $state<string | null>(null);
	sampleRate = $state(44100);

	get analyserNode() {
		return this.analyser;
	}

	async initialize(): Promise<void> {
		try {
			this.stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: false,
					noiseSuppression: false,
					autoGainControl: false
				}
			});

			this.audioContext = new AudioContext();
			if (this.audioContext.state === 'suspended') {
				await this.audioContext.resume();
			}

			this.sampleRate = this.audioContext.sampleRate;
			this.analyser = this.audioContext.createAnalyser();
			this.analyser.fftSize = 2048;
			this.analyser.smoothingTimeConstant = 0.8;
			this.analyser.minDecibels = -90;
			this.analyser.maxDecibels = -10;

			this.source = this.audioContext.createMediaStreamSource(this.stream);
			this.source.connect(this.analyser); // Do NOT connect to destination

			this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
			this.timeDomainData = new Uint8Array(this.analyser.frequencyBinCount);
			this.bandConfig = computeBandIndices(this.sampleRate, this.analyser.fftSize);

			this.isInitialized = true;
			this.error = null;
		} catch (err: any) {
			this.error = err.message || 'Failed to initialize audio.';
			this.isInitialized = false;
			throw err;
		}
	}

	async initializeFallback(): Promise<void> {
		try {
			this.audioContext = new AudioContext();
			if (this.audioContext.state === 'suspended') {
				await this.audioContext.resume();
			}

			this.sampleRate = this.audioContext.sampleRate;
			this.analyser = this.audioContext.createAnalyser();
			this.analyser.fftSize = 2048;
			this.analyser.smoothingTimeConstant = 0.8;
			this.analyser.minDecibels = -90;
			this.analyser.maxDecibels = -10;

			this.oscillator = this.audioContext.createOscillator();
			this.oscillator.type = 'sawtooth';
			this.oscillator.frequency.value = 110;
			
			// Modulate with another oscillator for demo
			const lfo = this.audioContext.createOscillator();
			lfo.type = 'sine';
			lfo.frequency.value = 2;
			const lfoGain = this.audioContext.createGain();
			lfoGain.gain.value = 50;
			lfo.connect(lfoGain);
			lfoGain.connect(this.oscillator.frequency);
			
			this.oscillator.connect(this.analyser);
			this.analyser.connect(this.audioContext.destination); // Demo can be heard

			this.oscillator.start();
			lfo.start();

			this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
			this.timeDomainData = new Uint8Array(this.analyser.frequencyBinCount);
			this.bandConfig = computeBandIndices(this.sampleRate, this.analyser.fftSize);

			this.isInitialized = true;
			this.error = null;
		} catch (err: any) {
			this.error = err.message || 'Failed to initialize fallback audio.';
			this.isInitialized = false;
			throw err;
		}
	}

	sample(): AudioBands {
		if (!this.analyser || !this.bandConfig || !this.isInitialized) {
			return EMPTY_BANDS;
		}
		return extractBands(this.analyser, this.frequencyData, this.timeDomainData, this.bandConfig);
	}

	dispose(): void {
		if (this.stream) {
			this.stream.getTracks().forEach((track) => track.stop());
		}
		if (this.oscillator) {
			this.oscillator.stop();
			this.oscillator.disconnect();
		}
		if (this.audioContext) {
			this.audioContext.close();
		}
		this.isInitialized = false;
	}
}
