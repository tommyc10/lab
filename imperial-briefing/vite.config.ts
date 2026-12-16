import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run single` builds with mode "single": every font and image inlined, one script, one
// stylesheet, so scripts/single.mjs can fold them all into one HTML file.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'single' && {
    base: './',
    build: { outDir: 'dist-single', assetsInlineLimit: Infinity, cssCodeSplit: false, modulePreload: false },
  }),
}))
