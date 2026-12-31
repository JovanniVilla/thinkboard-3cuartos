import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // Limitar operaciones paralelas de disco para no saturar I/O en VPS de 2 vCPU
      maxParallelFileOps: 2,
    },
  },
})
