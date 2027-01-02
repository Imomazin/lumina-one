/** Computed-style checks for full-width rails and true-black appearance.
 * Run against a local Vite preview or an accessible Vercel preview.
 * Usage: node scripts/appearance-check.mjs http://localhost:4173
 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.argv[2] || 'http://localhost:4173'
const browser = await chromium.launch()
const sizes = [[390,844],[834,1112],[1440,900],[1920,1080],[2560,1440]]
const workspaceRoutes = [
  'overview','business','decision-execution','control-plane','exchange','external-intelligence','corporate-intelligence','global-risk',
  'strategic-studio','strategic-studio/diagnosis','strategic-studio/options','strategic-studio/execution','strategic-studio/integrations',
  'risk-studio','risk-studio/register','risk-studio/matrix','risk-studio/bowtie','risk-studio/quantitative','risk-studio/controls','risk-studio/indicators','risk-studio/incidents','risk-studio/integrations',
  'financial-studio','financial-studio/data','financial-studio/statements','financial-studio/analysis','financial-studio/variance','financial-studio/appraisal','financial-studio/integrations',
  'simulation-lab','recommendations','reporting-studio','enterprise-workspace','workflow','collaboration',
  'frameworks/strategy','frameworks/risk','frameworks/finance','framework-registry','scenario','strategy','risk','finance'
]
const rootStyle = (page, selector) => page.locator(selector).evaluate(el => {
  const r = el.getBoundingClientRect(), s = getComputedStyle(el)
  return { left:r.left, right:r.right, width:r.width, background:s.backgroundColor, viewport:innerWidth }
})
try {
  for (const [width,height] of sizes) {
    for (const appearance of ['light','dark']) {
      const page = await browser.newPage({ viewport:{width,height}, reducedMotion:'reduce' })
      await page.addInitScript(mode => { localStorage.setItem('lumina-appearance',mode); localStorage.setItem('theme',mode) }, appearance)
      await page.goto(url+'/',{waitUntil:'domcontentloaded'})
      await page.locator('.lumina-prism').waitFor()
      for (const sel of ['.prism-header','.prism-hero','.prism-engine-grid','.prism-atlas','.prism-decision','.prism-footer']) {
        const r = await rootStyle(page,sel)
        assert(r.width >= r.viewport * .85, `${appearance} ${width} ${sel}: too narrow, ${r.width}`)
        assert(r.left >= -1 && r.right <= r.viewport+1, `${appearance} ${width} ${sel}: out of bounds`)
      }
      const canvas = await rootStyle(page,'.lumina-prism')
      if (appearance==='dark') assert.equal(canvas.background,'rgb(0, 0, 0)')
      else assert.notEqual(canvas.background,'rgb(0, 0, 0)')
      await page.goto(url+'/login',{waitUntil:'domcontentloaded'})
      await page.locator('.lumina-login').waitFor()
      if (appearance==='dark') assert.equal((await rootStyle(page,'.lumina-login')).background,'rgb(0, 0, 0)')
      if(width===1440 || width===390) {
        for (const route of workspaceRoutes) {
          await page.goto(url+'/app/'+route,{waitUntil:'domcontentloaded'})
          await page.locator('.l1-workspace-main').waitFor()
          await page.waitForFunction(() => { const m=document.querySelector('.l1-workspace-main'); return m?.childElementCount > 0 && !m.innerText.includes('Loading module...') })
          const main = await rootStyle(page,'.l1-workspace-main')
          assert(main.width >= (width < 700 ? width*.92 : width*.70), `${appearance} ${width} ${route}: workspace too narrow`)
          if(appearance==='dark') assert.equal(main.background,'rgb(0, 0, 0)',`${route}: dark workspace not black`)
        }
        console.log(`${appearance} ${width}: checked ${workspaceRoutes.length} workspace routes`)
      }
      await page.close()
      console.log(`${appearance} ${width}x${height}: landing rails and sign-in pass`)
    }
  }
} finally { await browser.close() }
