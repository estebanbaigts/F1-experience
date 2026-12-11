import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // The site's path: `/` locally, `/<repository>/` on GitHub Pages (set by the deploy workflow).
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  build: {
    // three.js alone is ~1 MB minified (~290 kB gzip) and cannot be split further.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // Stable vendor chunks: cached across deploys and downloaded in parallel.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'r3f', test: /node_modules[\\/](@react-three|three-stdlib|maath|@monogrid)[\\/]/ },
            { name: 'postfx', test: /node_modules[\\/](postprocessing|n8ao)[\\/]/ },
          ],
        },
      },
    },
  },
})
