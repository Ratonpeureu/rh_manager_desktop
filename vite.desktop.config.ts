import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// ⚠️ Recopiez ici les plugins/alias de votre vite.config.ts s'ils existent (svgr, etc.)
export default defineConfig({

  root: path.resolve(__dirname, 'desktop'),
  publicDir: path.resolve(__dirname, 'public'),
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  css: { postcss: __dirname }, // réutilise postcss.config + tailwind.config de la racine
  clearScreen: false,
  server: { port: 1420, strictPort: true, fs: { allow: [__dirname] } },
  build: {
    outDir: path.resolve(__dirname, 'dist-desktop'),
    emptyOutDir: true,
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
})