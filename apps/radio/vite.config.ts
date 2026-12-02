import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// No server: everything is prerendered and hosted as static files.
			// `fallback` keeps unknown routes working under tauri:// and file:// later.
			adapter: adapter({ fallback: '200.html', strict: false })
		})
	],
	// Workspace packages ship raw .svelte/.ts — let Vite compile them.
	optimizeDeps: { exclude: ['@station/ui', '@station/core', '@station/tokens'] }
});
