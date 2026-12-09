import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js + R3F form one lazily loaded chunk (~250 kB gzip); the shell stays small.
    chunkSizeWarningLimit: 1100,
  },
})
