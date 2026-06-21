import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Renderer-only Vite config. Electron is launched separately (see package.json scripts).
// base: './' makes the built index.html load assets with relative paths so it works
// when opened via file:// in the packaged Electron app.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    strictPort: true
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
})
