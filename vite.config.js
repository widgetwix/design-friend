import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: '/design-friend/',
  // The preview is one self-contained file, fonts included.
  build: {
    assetsInlineLimit: mode === 'preview' ? 1_000_000 : 4096,
    ...(mode === 'preview' && { rollupOptions: { output: { inlineDynamicImports: true } } }),
  },
  // The PDF library can also turn web pages into PDFs, which needs these. We don't.
  resolve: { alias: Object.fromEntries(['html2canvas', 'canvg', 'dompurify'].map((name) => [name, '/src/lib/unused.js'])) },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
}))
