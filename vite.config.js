import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The game is published to https://nihoyecoder.github.io/puzlee/,
// so production builds (and `npm run preview` of them) load files from /puzlee/.
// `npm run dev` uses / so the local address stays simple.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: command === 'build' || isPreview ? '/puzlee/' : '/',
}))
