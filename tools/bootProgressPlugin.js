// Vite plugin, for `npm run build` only: the pre-load screen's loading bar shows the game's code
// really downloading. See docs/components.md → Launch screen.
//
// Vite's built index.html starts the game's code (one file, about 1.3 MB) with a
// <script type="module"> tag, and nothing on the page can tell how far that download has got.
// This plugin swaps that tag for a small script, in the same place, which:
// 1. downloads the code file with fetch() and moves the bar as the bytes arrive, up to CODE_SHARE
//    of it (src/systems/boot/bootProgress.js);
// 2. then adds the module tag back, so the game starts. The browser takes the file from its
//    cache, so it is downloaded once;
// 3. if the code can't be loaded (no connection), puts a short message where the bar was.
// Once the build is written, the code file's size goes into that script: the bar measures
// against it.
//
// `npm run dev` doesn't use it: there the bar waits at 0% until the game starts, then fills.

import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { CODE_SHARE } from '../src/systems/boot/bootProgress.js'

export const SIZE_MARK = '__PUZZLE_ROT_CODE_BYTES__'
const ENTRY_TAG = /<script type="module" crossorigin src="([^"]+)"><\/script>/

// Runs in the page, before any of the game: plain browser JavaScript with no imports. The plugin
// copies this function's text into index.html.
// - src: the code file's address; bytes: its size; share: how much of the bar it fills (0–1)
function loadGameCode(src, bytes, share) {
  // Where the bar got to: the launch screen carries on from there (src/screens/LaunchScreen.jsx).
  var boot = (window.__puzzleRotBoot = { percent: 0 })

  function show(received) {
    var percent = Math.round(Math.min(1, received / bytes) * share * 100)
    var bar = document.querySelector('.launch-loading')
    if (!bar || percent <= boot.percent) return
    boot.percent = percent
    bar.setAttribute('aria-valuenow', String(percent))
    bar.querySelector('.launch-loading-fill').style.width = percent + '%'
    bar.querySelector('.launch-loading-percent').textContent = percent + '%'
  }

  function fail() {
    if (document.readyState === 'loading') return document.addEventListener('DOMContentLoaded', fail)
    var slot = document.querySelector('.launch-action')
    if (!slot) return
    slot.innerHTML = '<p class="launch-error" role="alert">Couldn’t load the game. Check your connection, then reload the page.</p>'
    var screen = document.querySelector('.launch')
    if (screen) screen.removeAttribute('aria-busy')
  }

  function start() {
    var script = document.createElement('script')
    script.type = 'module'
    script.crossOrigin = ''
    script.src = src
    script.onerror = fail
    document.head.appendChild(script)
  }

  if (!bytes || !window.fetch || !window.ReadableStream) return start()
  fetch(src)
    .then(function (response) {
      if (!response.ok || !response.body) return
      var reader = response.body.getReader()
      var received = 0
      function next() {
        return reader.read().then(function (part) {
          if (part.done) return
          received += part.value.byteLength
          show(received)
          return next()
        })
      }
      return next()
    })
    .catch(function () {}) // the module tag below tries again, and reports a failure
    .then(start)
}

// Swaps the built page's entry tag for the loader. Returns the new page and the code's address.
export function swapEntryTag(html) {
  const match = html.match(ENTRY_TAG)
  if (!match) {
    throw new Error('bootProgressPlugin: the built index.html has no <script type="module" crossorigin src="…">. Has Vite changed how it writes it?')
  }
  const loader = `<script>(${loadGameCode.toString()})(${JSON.stringify(match[1])}, ${SIZE_MARK}, ${CODE_SHARE})</script>`
  return { html: html.replace(match[0], () => loader), src: match[1] }
}

export function bootProgressPlugin() {
  let entryFile = null
  return {
    name: 'puzzle-rot-boot-progress',
    apply: 'build',
    transformIndexHtml: {
      order: 'post', // after Vite has added its tags
      handler(html, ctx) {
        const { html: page, src } = swapEntryTag(html)
        entryFile = ctx.chunk?.fileName ?? null
        if (!entryFile || !src.endsWith(`/${entryFile}`)) {
          throw new Error(`bootProgressPlugin: the page loads ${src}, but the entry file is ${entryFile}.`)
        }
        return page
      },
    },
    // The files are on disk now: measure the code file exactly as it will be served.
    writeBundle(options) {
      const dir = resolve(options.dir)
      const htmlPath = join(dir, 'index.html')
      const html = readFileSync(htmlPath, 'utf8')
      if (!entryFile || !html.includes(SIZE_MARK)) {
        throw new Error('bootProgressPlugin: the loader is missing from the built index.html.')
      }
      const bytes = statSync(join(dir, entryFile)).size
      writeFileSync(htmlPath, html.replace(SIZE_MARK, String(bytes)))
    },
  }
}
