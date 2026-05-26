import { createActor } from 'xstate';
import { visualizerMachine } from './visualizer-machine';
import type { VisualizerEvent } from './types';

export default class VisualizerStore {
	private actor = createActor(visualizerMachine);
	snapshot = $state(this.actor.getSnapshot());

	// Derived state helpers
	get state() {
		return this.snapshot.value as string;
	}
	get isBooting() {
		return this.snapshot.matches('booting');
	}
	get isCalibrating() {
		return this.snapshot.matches('calibrating');
	}
	get isVisualizing() {
		return this.snapshot.matches('visualizing');
	}
	get isOverloading() {
		return this.snapshot.matches('overload');
	}
	get isPoweredOff() {
		return this.snapshot.matches('powerOff');
	}
	get hasError() {
		return this.snapshot.matches('error');
	}
	get audioBands() {
		return this.snapshot.context.audioBands;
	}
	get gain() {
		return this.snapshot.context.gain;
	}
	get mode() {
		return this.snapshot.context.mode;
	}
	get error() {
		return this.snapshot.context.error;
	}
	get bootProgress() {
		return this.snapshot.context.bootProgress;
	}

	constructor() {
		$effect(() => {
			const sub = this.actor.subscribe((s) => {
				this.snapshot = s;
			});
			this.actor.start();
			return () => {
				sub.unsubscribe();
				this.actor.stop();
			};
		});
	}

	send(event: VisualizerEvent) {
		this.actor.send(event);
	}
}
