import type { AudioBands } from '$lib/audio/types';

export type VisualizerMode = 'spectrum' | 'waveform' | 'lissajous';

export interface VisualizerContext {
  audioBands: AudioBands;
  gain: number;           // 0-1
  mode: VisualizerMode;
  bootProgress: number;   // 0-1
  overloadCount: number;
  error: string | null;
}

export type VisualizerEvent =
  | { type: 'POWER_ON' }
  | { type: 'POWER_OFF' }
  | { type: 'BOOT_COMPLETE' }
  | { type: 'AUDIO_READY' }
  | { type: 'AUDIO_DATA'; bands: AudioBands }
  | { type: 'GAIN_CHANGE'; value: number }
  | { type: 'MODE_CHANGE'; mode: VisualizerMode }
  | { type: 'AUDIO_OVERLOAD' }
  | { type: 'OVERLOAD_CLEARED' }
  | { type: 'SHUTDOWN' }
  | { type: 'ERROR'; message: string };

export type VisualizerState = 'powerOff' | 'booting' | 'calibrating' | 'visualizing' | 'overload' | 'error';
