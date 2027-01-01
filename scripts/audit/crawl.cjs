/**
 * Programmatic surface inventory. Starts from the landing page and every route declared in the routers,
 * follows same-origin links breadth first and records controls, states and defects at three viewports.
 * Usage: node scripts/audit/crawl.cjs <baseUrl> <outDir>
 */
const { chromium } = require('playwright')
const fs = require('fs')
const base = process.argv[2] || 'http://localhost:4173'
const out = process.argv[3] || 'audit-output'
fs.mkdirSync(out + '/shots', { recursive: true })
const seeds = ['/', '/login', '/app/overview', '/app/control-plane', '/app/strategic-studio', '/app/risk-studio', '/app/financial-studio', '/app/business', '/app/collaboration', '/app/corporate-intelligence', '/app/decision-execution', '/app/enterprise-workspace', '/app/exchange', '/app/external-intelligence', '/app/framework-registry', '/app/frameworks', '/app/global-risk', '/app/integrations', '/app/recommendations', '/app/reporting-studio', '/app/simulation-lab', '/app/workflow', '/research', '/research/workbench']
const viewports = { desktop: [1440, 900], tablet: [834, 1112], mobile: [390, 844] }
;(async () => {
  const b = await chromium.launch()
  const seen = new Set(), queue = [...seeds], rows = []
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  while (queue.length) {
    const path = queue.shift()
    if (seen.has(path)) continue
    seen.add(path)
    const p = await ctx.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)) })
    const failed = []
    p.on('requestfailed', (r) => failed.push(r.url().slice(0, 120)))
    let status = 0
    try { const r = await p.goto(base + path, { waitUntil: 'networkidle', timeout: 30000 }); status = r ? r.status() : 0 } catch (e) { errors.push('goto ' + e.message.slice(0, 80)) }
    await p.waitForTimeout(600)
    const info = await p.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
      const q = (s) => [...document.querySelectorAll(s)].filter(vis)
      const text = document.body.innerText
      const buttons = q('button')
      return {
        finalPath: location.pathname + location.search,
        h1: (q('h1')[0]?.innerText || '').slice(0, 80),
        buttons: buttons.length,
        unnamedButtons: buttons.filter((x) => !(x.innerText.trim() || x.getAttribute('aria-label') || x.title)).length,
        links: [...new Set(q('a[href]').map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/') && !h.startsWith('//')))],
        externalLinks: q('a[href^="http"]').length,
        tabs: q('[role=tab]').length,
        inputs: q('input,select,textarea').length,
        unlabelledInputs: q('input:not([type=hidden]),select,textarea').filter((i) => !(i.labels?.length || i.getAttribute('aria-label') || i.getAttribute('aria-labelledby') || i.title)).length,
        forms: q('form').length,
        tables: q('table').length,
        charts: q('svg').filter((s) => s.getBoundingClientRect().width > 120).length + q('canvas').length,
        dialogs: document.querySelectorAll('[role=dialog]').length,
        images: q('img').length,
        brokenImages: q('img').filter((i) => i.complete && i.naturalWidth === 0).length,
        hotlinkedImages: q('img').filter((i) => /^https?:/.test(i.getAttribute('src') || '') && !i.src.startsWith(location.origin)).length,
        placeholderText: (text.match(/coming soon|lorem ipsum|placeholder|todo|not yet implemented|under construction/gi) || []).slice(0, 3),
        illustrativeLabels: (text.match(/illustrative|synthetic|sample|demo(nstration)? data|example data/gi) || []).length,
        words: text.split(/\s+/).length,
      }
    })
    for (const l of info.links) { const clean = l.split('#')[0]; if (clean && !seen.has(clean) && !/\.(pdf|csv|json|png|jpg)$/.test(clean)) queue.push(clean) }
    const slug = (path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home')
    await p.screenshot({ path: `${out}/shots/${slug}-desktop.png`, fullPage: false })
    const overflow = {}
    for (const [vn, [w, h]] of Object.entries(viewports)) {
      await p.setViewportSize({ width: w, height: h })
      await p.waitForTimeout(250)
      overflow[vn] = await p.evaluate(() => document.documentElement.scrollWidth)
      if (vn === 'mobile') await p.screenshot({ path: `${out}/shots/${slug}-mobile.png` })
    }
    rows.push({ path, status, ...info, links: info.links.length, overflowTablet: overflow.tablet > 834, overflowMobile: overflow.mobile > 390, mobileWidth: overflow.mobile, errors: [...new Set(errors)].slice(0, 4), failedRequests: failed.slice(0, 3) })
    process.stdout.write(`${path} -> ${info.finalPath} b${info.buttons} i${info.inputs} t${info.tables} c${info.charts} e${errors.length}\n`)
    await p.close()
    if (seen.size > 160) break
  }
  fs.writeFileSync(`${out}/surface.json`, JSON.stringify(rows, null, 1))
  await b.close()
})()
