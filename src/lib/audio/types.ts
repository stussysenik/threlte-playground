export interface AudioBands {
  readonly subBass: number;   // [0, 1] normalized
  readonly mid: number;       // [0, 1] normalized
  readonly presence: number;  // [0, 1] normalized
  readonly isClipping: boolean;
  readonly isOverloading: boolean;
  readonly rawSpectrum: Uint8Array;
  readonly peakAmplitude: number; // [0, 1]
}

export interface FrequencyBandIndices {
  readonly start: number;
  readonly end: number;
}

export interface FrequencyBandConfig {
  readonly subBass: FrequencyBandIndices;
  readonly mid: FrequencyBandIndices;
  readonly presence: FrequencyBandIndices;
}

export const EMPTY_BANDS: AudioBands = {
  subBass: 0,
  mid: 0,
  presence: 0,
  isClipping: false,
  isOverloading: false,
  rawSpectrum: new Uint8Array(0),
  peakAmplitude: 0,
};
