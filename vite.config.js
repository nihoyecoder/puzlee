import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { bootProgressPlugin } from './tools/bootProgressPlugin.js'

// The game is published to https://nihoyecoder.github.io/puzlee/,
// so production builds (and `npm run preview` of them) load files from /puzlee/.
// `npm run dev` uses / so the local address stays simple.
// bootProgressPlugin: the pre-load screen's loading bar follows the game's code downloading
// (builds only; see the file).
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), bootProgressPlugin()],
  base: command === 'build' || isPreview ? '/puzlee/' : '/',
}))
