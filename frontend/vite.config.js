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
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('pdfjs-dist') || id.includes('react-pdf')) {
            return 'vendor-pdf'
          }
          if (
            id.includes('@tiptap') ||
            id.includes('prosemirror') ||
            id.includes('tiptap-markdown')
          ) {
            return 'vendor-editor'
          }
          if (id.includes('lucide-react')) {
            return 'vendor-icons'
          }
          if (id.includes('react-datepicker') || id.includes('date-fns')) {
            return 'vendor-dates'
          }
          if (
            id.includes('react-markdown') ||
            id.includes('remark-') ||
            id.includes('rehype-') ||
            id.includes('micromark') ||
            id.includes('unified')
          ) {
            return 'vendor-markdown'
          }
          if (
            id.includes('/react/') ||
            id.includes('\\react\\') ||
            id.includes('react-dom') ||
            id.includes('react-router') ||
            id.includes('scheduler')
          ) {
            return 'vendor-react'
          }
        },
      },
    },
  },
})
