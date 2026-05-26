import { sveltekit } from '@sveltejs/kit/vite';
import glsl from 'vite-plugin-glsl';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit(), glsl(), tailwindcss()],
	ssr: {
		noExternal: ['three', 'postprocessing']
	}
});
