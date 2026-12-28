import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base './' — чтобы сборка работала и на GitHub Pages (подпапка)
export default defineConfig({
  base: './',
  plugins: [vue()],
  server: { port: 5179 },
  build: { outDir: 'dist' },
})
