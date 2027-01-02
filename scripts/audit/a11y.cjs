/**
 * Accessibility audit. Runs axe-core (WCAG 2.0 to 2.2, levels A and AA) at desktop and phone widths, in light and dark appearance, and adds
 * scripted checks that axe does not make: visible keyboard focus, focus hidden behind sticky content, a skip link,
 * reflow at 320 CSS pixels, endless animation under reduced motion and page titles.
 * Automated checks cover only part of WCAG; screen reader and cognitive review still need a person.
 * Usage: node scripts/audit/a11y.cjs <baseUrl> <outFile> [route ...]
 */
const { chromium } = require('playwright')
const fs = require('fs')
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const base = process.argv[2] || 'http://localhost:4173'
const out = process.argv[3] || 'a11y.json'
const defaults = ['/', '/demo', '/login', '/research', '/research/workbench', '/app/overview', '/app/assistant', '/app/business',
  '/app/strategic-studio', '/app/strategic-studio/options', '/app/risk-studio', '/app/risk-studio/register', '/app/risk-studio/matrix',
  '/app/financial-studio', '/app/financial-studio/appraisal', '/app/decision-execution', '/app/frameworks/strategy', '/app/framework-registry',
  '/app/global-risk', '/app/corporate-intelligence', '/app/reporting-studio', '/app/simulation-lab', '/app/control-plane', '/app/workflow']
const routes = process.argv.slice(4).length ? process.argv.slice(4) : defaults
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const TABS = 40

async function open(page, path) {
  await page.goto(base + path, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForTimeout(500)
  // Let entrance animations settle so colours are measured as a reader sees them.
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))),
    new Promise((r) => setTimeout(r, 3000)),
  ]))
}

async function axe(page) {
  await page.addScriptTag({ content: axeSource })
  return page.evaluate(async (t) => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: t }, resultTypes: ['violations'] })
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, count: v.nodes.length,
      samples: v.nodes.slice(0, 3).map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(1, 2).join(' ').slice(0, 220) })) }))
  }, tags)
}

async function keyboard(page) {
  const stops = []
  for (let i = 0; i < TABS; i++) {
    await page.keyboard.press('Tab')
    const s = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const style = (e) => { const c = getComputedStyle(e); return [c.outlineStyle, c.outlineWidth, c.outlineColor, c.boxShadow, c.borderColor, c.backgroundColor, c.color, c.textDecorationLine].join('|') }
      const focused = style(el)
      const label = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.getAttribute('name') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60)
      const r = el.getBoundingClientRect()
      const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)
      const hit = document.elementFromPoint(cx, cy)
      const obscured = r.width > 0 && r.height > 0 && !!hit && !el.contains(hit) && !hit.contains(el)
      const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')
      el.setAttribute('data-a11y-probe', '1')
      return { id, label, tag: el.tagName, href: el.getAttribute('href'), focused, obscured, size: [Math.round(r.width), Math.round(r.height)], offscreen: r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth }
    })
    if (!s) { stops.push(null); continue }
    // Compare the focused look with the same element unfocused, without moving the tab order.
    const unfocused = await page.evaluate(() => {
      const el = document.querySelector('[data-a11y-probe]')
      const c = () => { const x = getComputedStyle(el); return [x.outlineStyle, x.outlineWidth, x.outlineColor, x.boxShadow, x.borderColor, x.backgroundColor, x.color, x.textDecorationLine].join('|') }
      el.blur(); const v = c(); el.focus({ preventScroll: true }); el.removeAttribute('data-a11y-probe'); return v
    })
    s.visibleFocus = s.focused !== unfocused
    delete s.focused
    stops.push(s)
  }
  const real = stops.filter(Boolean)
  return {
    stops: real.length,
    skipLink: !!real[0] && !!real[0].href && real[0].href.startsWith('#'),
    firstStop: real[0] ? real[0].label : null,
    noVisibleFocus: real.filter((s) => !s.visibleFocus).map((s) => s.id + ' "' + s.label + '"'),
    obscured: real.filter((s) => s.obscured && !s.offscreen).map((s) => s.id + ' "' + s.label + '"'),
    offscreen: real.filter((s) => s.offscreen).map((s) => s.id + ' "' + s.label + '"'),
  }
}

;(async () => {
  const b = await chromium.launch()
  const rows = []
  for (const path of routes) {
    const row = { path }
    try {
      const desk = await b.newContext({ viewport: { width: 1440, height: 900 } })
      let p = await desk.newPage()
      await open(p, path)
      row.title = await p.title()
      row.lang = await p.evaluate(() => document.documentElement.lang)
      row.h1 = await p.evaluate(() => [...document.querySelectorAll('h1')].filter((h) => h.getBoundingClientRect().height > 0).length)
      row.axeDesktop = await axe(p)
      await open(p, path)
      row.keyboard = await keyboard(p)
      await desk.close()

      const dark = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
      p = await dark.newPage()
      await open(p, path)
      row.axeDark = await axe(p)
      await dark.close()

      const phone = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      p = await phone.newPage()
      await open(p, path)
      row.axePhone = await axe(p)
      await phone.close()

      const narrow = await b.newContext({ viewport: { width: 320, height: 640 } })
      p = await narrow.newPage()
      await open(p, path)
      row.reflowOverflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      await narrow.close()

      const calm = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      p = await calm.newPage()
      await open(p, path)
      row.endlessMotion = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity)
        .map((a) => { const t = a.effect.target; return (a.animationName || a.constructor.name) + ' on ' + (t ? t.tagName.toLowerCase() + (typeof t.className === 'string' && t.className ? '.' + t.className.split(' ')[0] : '') : '?') }).slice(0, 6))
      await calm.close()
    } catch (e) { row.error = e.message.slice(0, 200) }
    rows.push(row)
    process.stdout.write(path + ' done\n')
  }
  await b.close()
  fs.writeFileSync(out, JSON.stringify(rows, null, 2))
})()
