import { setup, assign } from 'xstate';
import type { VisualizerContext, VisualizerEvent } from './types';
import { EMPTY_BANDS } from '$lib/audio/types';

export const visualizerMachine = setup({
	types: {
		context: {} as VisualizerContext,
		events: {} as VisualizerEvent
	},
	actions: {
		assignBands: assign({
			audioBands: ({ event }) => (event.type === 'AUDIO_DATA' ? event.bands : EMPTY_BANDS)
		}),
		assignGain: assign({
			gain: ({ event }) => (event.type === 'GAIN_CHANGE' ? event.value : 0.75)
		}),
		assignMode: assign({
			mode: ({ event }) => (event.type === 'MODE_CHANGE' ? event.mode : 'spectrum')
		}),
		assignError: assign({
			error: ({ event }) => (event.type === 'ERROR' ? event.message : 'Unknown error')
		}),
		clearError: assign({ error: null }),
		incrementOverload: assign({
			overloadCount: ({ context }) => context.overloadCount + 1
		})
	},
	guards: {
		isSignalPresent: ({ event }) => {
			if (event.type !== 'AUDIO_DATA') return false;
			return event.bands.subBass > 0.05 || event.bands.mid > 0.05 || event.bands.presence > 0.05;
		},
		isOverloading: ({ event }) => {
			if (event.type !== 'AUDIO_DATA') return false;
			return event.bands.isClipping;
		}
	}
}).createMachine({
	id: 'visualizer',
	initial: 'powerOff',
	context: {
		audioBands: EMPTY_BANDS,
		gain: 0.75,
		mode: 'spectrum',
		bootProgress: 0,
		overloadCount: 0,
		error: null
	},
	states: {
		powerOff: {
			on: {
				POWER_ON: 'booting'
			}
		},
		booting: {
			on: {
				BOOT_COMPLETE: 'calibrating',
				ERROR: {
					target: 'error',
					actions: 'assignError'
				}
			},
			after: {
				3000: 'calibrating'
			}
		},
		calibrating: {
			on: {
				AUDIO_DATA: [
					{
						guard: 'isSignalPresent',
						target: 'visualizing',
						actions: 'assignBands'
					},
					{
						actions: 'assignBands'
					}
				],
				ERROR: {
					target: 'error',
					actions: 'assignError'
				},
				SHUTDOWN: 'powerOff'
			}
		},
		visualizing: {
			on: {
				AUDIO_DATA: [
					{
						guard: 'isOverloading',
						target: 'overload',
						actions: 'assignBands'
					},
					{
						actions: 'assignBands'
					}
				],
				AUDIO_OVERLOAD: {
					target: 'overload',
					actions: 'incrementOverload'
				},
				GAIN_CHANGE: {
					actions: 'assignGain'
				},
				MODE_CHANGE: {
					actions: 'assignMode'
				},
				SHUTDOWN: 'powerOff'
			}
		},
		overload: {
			on: {
				OVERLOAD_CLEARED: 'visualizing',
				AUDIO_DATA: {
					actions: 'assignBands'
				},
				SHUTDOWN: 'powerOff'
			},
			after: {
				3000: 'visualizing'
			}
		},
		error: {
			on: {
				POWER_ON: {
					target: 'booting',
					actions: 'clearError'
				},
				SHUTDOWN: 'powerOff'
			}
		}
	}
});
