import { afterEach, describe, expect, it, vi } from 'vitest'
import { SIZE_MARK, swapEntryTag } from './bootProgressPlugin.js'

// The head of a page as Vite builds it.
const PAGE = [
  '<head>',
  '<script type="module" crossorigin src="/puzlee/assets/index-abc.js"></script>',
  '<link rel="stylesheet" crossorigin href="/puzlee/assets/index-x.css">',
  '</head>',
].join('\n')

describe('swapEntryTag', () => {
  it('swaps the module tag for the loader, in the same place', () => {
    const { html, src } = swapEntryTag(PAGE)
    expect(src).toBe('/puzlee/assets/index-abc.js')
    expect(html).not.toContain('type="module"')
    expect(html).toContain(SIZE_MARK)
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('<link rel="stylesheet"'))
  })

  it('stops the build if Vite writes its tag differently', () => {
    expect(() => swapEntryTag('<head></head>')).toThrow(/has no <script type="module"/)
  })
})

// Runs the loader the way the page does, against a stand-in page and network: the code file is
// 1000 bytes and arrives in `parts`.
function runLoader({ parts = [], offline = false } = {}) {
  const code = swapEntryTag(PAGE).html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(SIZE_MARK, '1000')
  const shown = []
  const fill = { style: {} }
  const number = { set textContent(text) { shown.push(text) } }
  const bar = { attrs: {}, setAttribute(name, value) { this.attrs[name] = value }, querySelector: (sel) => (sel === '.launch-loading-fill' ? fill : number) }
  const slot = { innerHTML: '' }
  const added = []
  const elements = { '.launch-loading': bar, '.launch-action': slot, '.launch': { removeAttribute() {} } }
  const fetch = vi.fn(() => {
    if (offline) return Promise.reject(new TypeError('Failed to fetch'))
    let i = 0
    const read = () => Promise.resolve(i < parts.length ? { done: false, value: new Uint8Array(parts[i++]) } : { done: true })
    return Promise.resolve({ ok: true, body: { getReader: () => ({ read }) } })
  })
  const win = { fetch, ReadableStream: function ReadableStream() {} }
  vi.stubGlobal('window', win)
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('document', {
    readyState: 'complete',
    head: { appendChild: (el) => added.push(el) },
    createElement: (tag) => ({ tag }),
    querySelector: (sel) => elements[sel] ?? null,
    addEventListener() {},
  })
  new Function(code)()
  return { win, fill, bar, shown, slot, added, fetch }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the loader in the built page', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('moves the bar as the code arrives, up to the code share, then starts the game', async () => {
    const run = runLoader({ parts: [250, 250, 500] })
    await settle()
    expect(run.fetch).toHaveBeenCalledWith('/puzlee/assets/index-abc.js')
    expect(run.shown).toEqual(['23%', '45%', '90%'])
    expect(run.fill.style.width).toBe('90%')
    expect(run.bar.attrs['aria-valuenow']).toBe('90')
    expect(run.win.__puzzleRotBoot.percent).toBe(90)
    expect(run.added).toEqual([expect.objectContaining({ tag: 'script', type: 'module', crossOrigin: '', src: '/puzlee/assets/index-abc.js' })])
  })

  it('still starts the game when the download can’t be measured', async () => {
    const run = runLoader({ offline: true })
    await settle()
    expect(run.shown).toEqual([])
    expect(run.added).toHaveLength(1)
  })

  it('puts a message in the bar’s place when the game can’t load', async () => {
    const run = runLoader({ offline: true })
    await settle()
    run.added[0].onerror()
    expect(run.slot.innerHTML).toContain('Couldn’t load the game')
    expect(run.slot.innerHTML).toContain('role="alert"')
  })
})
