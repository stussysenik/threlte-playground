# threlte-playground

CRT shaders and a frequency splitter turn sound into a phosphor-lit scene.

**Reviewed 2026-11-27** · 2026-05-26 → 2026-05-26 · 2 commits

- **What it is** — SvelteKit and Threlte sandbox with GLSL post-processing and live audio input.
- **Focus** — Study CRT artifacts — bloom, phosphor decay, Bayer dither — against a reactive 3D scene.
- **Learning outcome** — Tune visual parameters from the control panel while the spectrum drives the geometry.
- **Innovation** — An XState machine owns the visualizer state, keeping spring physics and audio analysis outside the Svelte components.
- **Build** — one-day build, 2 commits

## Screenshots / evidence

![Final visualization](final-visualization.png)
Captured Threlte scene with CRT post-processing active.

## Run

```sh
npm install
npm run dev
npm run build
npm run check
```

## Details

- `src/lib/shaders/` holds `crt-postprocess.frag`, `phosphor-decay.frag/.vert` and `dither-bayer.frag`.
- `src/lib/audio/frequency-splitter.ts` feeds `use-visualizer.svelte.ts` through an XState machine.
