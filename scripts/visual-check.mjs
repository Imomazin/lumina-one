/**
 * Visual regression check for the approved landing page (UI_REV=007, commit 531eaf1).
 *
 * Compares a candidate build with a baseline build of 531eaf1 under a frozen page clock, with every
 * CSS animation paused and seeked to the same time, so the animated cube is captured at identical moments. Both builds must be served first:
 *   baseline:  git worktree add ../lumina-baseline 531eaf1 && (cd ../lumina-baseline && npm ci && npm run build && npx vite preview --port 4174)
 *   candidate: npm run build && npx vite preview --port 4173
 * Usage: node scripts/visual-check.mjs [baselineUrl] [candidateUrl] [outDir]
 * The build stamp text (commit and build time) is masked. A capture that differs is retried up to twice.
 * Exit code 0 only when every capture is pixel identical.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const baseUrl = process.argv[2] ?? 'http://localhost:4174'
const candUrl = process.argv[3] ?? 'http://localhost:4173'
const outDir = process.argv[4] ?? 'visual-check-output'
const viewports = { desktop: [1440, 900], tablet: [834, 1112], mobile: [390, 844] }
const moments = [0, 1500, 4000]
const FROZEN = new Date('2026-12-15T09:00:00Z')

async function capture(browser, url, [w, h], ms, fullPage) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await page.clock.install({ time: FROZEN })
  await page.goto(url + '/', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.clock.runFor(ms)
  // CSS keyframe animations (cube, diamond, pulses) run on the compositor clock, so pause and seek them too.
  await page.evaluate((t) => {
    for (const a of document.getAnimations()) {
      a.pause()
      a.currentTime = t
    }
  }, ms)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  // The build stamp's commit and build time differ between any two builds by design, so only that text is masked.
  const stamp = page.locator('div.font-mono:has-text("UI_REV=") > span:not(.font-bold)')
  const png = await page.screenshot({ fullPage, animations: 'allow', mask: [stamp], maskColor: '#ff00ff' })
  await page.close()
  return png
}

async function diff(browser, a, b) {
  const page = await browser.newPage()
  const result = await page.evaluate(
    async ([a64, b64]) => {
      const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s })
      const [ia, ib] = await Promise.all([load(a64), load(b64)])
      if (ia.width !== ib.width || ia.height !== ib.height) return { sizeMismatch: true, a: [ia.width, ia.height], b: [ib.width, ib.height] }
      const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data }
      const da = px(ia), db = px(ib)
      let changed = 0
      const box = [Infinity, Infinity, -1, -1]
      for (let i = 0; i < da.length; i += 4) {
        if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2] || da[i + 3] !== db[i + 3]) {
          changed++
          const p = i / 4, x = p % ia.width, y = Math.floor(p / ia.width)
          box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y)
        }
      }
      return { changed, total: da.length / 4, box: changed ? box : null }
    },
    [a.toString('base64'), b.toString('base64')],
  )
  await page.close()
  return result
}

const browser = await chromium.launch()
mkdirSync(outDir, { recursive: true })
let failures = 0
const lines = []
for (const [name, vp] of Object.entries(viewports)) {
  const shots = [...moments.map((ms) => ({ label: `${name}-t${ms}`, ms, full: false })), { label: `${name}-full`, ms: 1500, full: true }]
  for (const s of shots) {
    // A real change differs on every attempt; a rare compositor timing flake does not, so retry up to twice.
    let a, b, r, ok, attempt = 0
    do {
      attempt++
      a = await capture(browser, baseUrl, vp, s.ms, s.full)
      b = await capture(browser, candUrl, vp, s.ms, s.full)
      r = await diff(browser, a, b)
      ok = !r.sizeMismatch && r.changed === 0
    } while (!ok && attempt < 3)
    if (!ok) {
      failures++
      writeFileSync(`${outDir}/${s.label}-baseline.png`, a)
      writeFileSync(`${outDir}/${s.label}-candidate.png`, b)
    }
    const line = `${ok ? 'identical' : 'DIFFERENT'} ${s.label} ${r.sizeMismatch ? `size ${r.a} vs ${r.b}` : `${r.changed} of ${r.total} pixels differ${r.box ? ` in box x${r.box[0]}-${r.box[2]} y${r.box[1]}-${r.box[3]}` : ''}`} (attempts ${attempt})`
    lines.push(line)
    console.log(line)
  }
}
// Control: the same build captured twice must be identical, otherwise the frozen clock is not holding.
const c1 = await capture(browser, candUrl, viewports.desktop, 1500, false)
const c2 = await capture(browser, candUrl, viewports.desktop, 1500, false)
const ctl = await diff(browser, c1, c2)
const ctlOk = ctl.changed === 0
lines.push(`control ${ctlOk ? 'stable' : 'UNSTABLE'} ${ctl.changed} pixels differ between two captures of the candidate`)
console.log(lines.at(-1))
writeFileSync(`${outDir}/summary.txt`, lines.join('\n') + '\n')
await browser.close()
process.exit(failures === 0 && ctlOk ? 0 : 1)
