/**
 * Simple damped spring for smooth audio-reactive animation.
 * Tracks a current value toward a target with configurable stiffness and damping.
 * Call `update(target, dt)` every frame.
 */
export class DampedSpring {
	current: number;
	velocity: number = 0;

	constructor(
		initial: number = 0,
		public stiffness: number = 300,
		public damping: number = 20
	) {
		this.current = initial;
	}

	/** Advance the spring toward `target` by `dt` seconds */
	update(target: number, dt: number): number {
		// Clamp dt to prevent instability on frame drops
		const clampedDt = Math.min(dt, 1 / 30);

		const force = -this.stiffness * (this.current - target);
		const dampingForce = -this.damping * this.velocity;
		const acceleration = force + dampingForce;

		this.velocity += acceleration * clampedDt;
		this.current += this.velocity * clampedDt;

		return this.current;
	}

	/** Immediately set current value without spring physics */
	set(value: number): void {
		this.current = value;
		this.velocity = 0;
	}
}

/**
 * Pre-allocate an array of springs for the phosphor grid.
 * One spring per grid column/instance for smooth per-bar animation.
 */
export function createSpringArray(
	count: number,
	stiffness: number = 300,
	damping: number = 20
): DampedSpring[] {
	return Array.from({ length: count }, () => new DampedSpring(0, stiffness, damping));
}
