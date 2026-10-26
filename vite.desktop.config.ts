import { defineConfig, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { visualizer } from 'rollup-plugin-visualizer'

// Analyse du bundle :  ANALYZE=1 npm run build:desktop   → stats-desktop.html à la racine
const analyze: PluginOption = process.env.ANALYZE
  ? visualizer({ filename: 'stats-desktop.html', gzipSize: true, template: 'treemap' })
  : null

export default defineConfig(({ mode }) => ({
  root: path.resolve(__dirname, 'desktop'),
  publicDir: path.resolve(__dirname, 'public'),
  plugins: [react(), analyze],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  css: { postcss: __dirname },
  clearScreen: false,
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
  // En prod : on retire console.log/info/debug et debugger, mais on GARDE console.error/warn
  // (PaneBoundary et renderApp s'en servent pour le diagnostic).
  esbuild:
    mode === 'production'
      ? { pure: ['console.log', 'console.info', 'console.debug'], drop: ['debugger'], legalComments: 'none' }
      : {},
  server: { port: 1420, strictPort: true, fs: { allow: [__dirname] } },
  build: {
    outDir: path.resolve(__dirname, 'dist-desktop'),
    emptyOutDir: true,
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
    modulePreload: { polyfill: false },
    reportCompressedSize: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'desktop/index.html'),
        splash: path.resolve(__dirname, 'desktop/splash.html'),
      },
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/recharts|d3-/.test(id)) return 'vendor-charts'
          if (/leaflet/.test(id)) return 'vendor-maps'
          if (/pdfjs-dist/.test(id)) return 'vendor-pdf'
          if (/exceljs|[\\/]xlsx[\\/]/.test(id)) return 'vendor-office'
          if (/livekit/.test(id)) return 'vendor-video'
          if (/mammoth/.test(id)) return 'vendor-docx'
          if (/framer-motion/.test(id)) return 'vendor-motion'
        },
      },
    },
  },
}))