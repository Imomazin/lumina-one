const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const vps = { desktop: [1440, 900], tablet: [834, 1112], mobile: [390, 844] };
  const errors = [];
  for (const [name, [w, h]] of Object.entries(vps)) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
    await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/landing-${name}-hero.png` });
    await p.screenshot({ path: `${out}/landing-${name}-full.png`, fullPage: true });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(name, 'scrollWidth', sw, 'viewport', w, sw > w ? 'HORIZONTAL OVERFLOW' : 'ok');
    await p.close();
  }
  // cube animation frame sequence, desktop, 12 frames at 250ms
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  for (let i = 0; i < 12; i++) { await p.screenshot({ path: `${out}/cube-frame-${String.fromCharCode(97+i)}.png` }); await p.waitForTimeout(250); }
  // reduced motion
  const r = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await r.goto('http://localhost:4173/', { waitUntil: 'networkidle' }); await r.waitForTimeout(1500);
  await r.screenshot({ path: `${out}/landing-desktop-reduced-motion.png` });
  // routes
  for (const route of ['/login', '/app/overview', '/app/strategy', '/app/risk', '/app/finance', '/app/control-plane']) {
    const q = await b.newPage({ viewport: { width: 1440, height: 900 } });
    q.on('pageerror', e => errors.push(`${route}: ${e.message}`));
    await q.goto('http://localhost:4173' + route, { waitUntil: 'networkidle' });
    await q.waitForTimeout(800);
    console.log(route, '->', new URL(q.url()).pathname);
    await q.close();
  }
  console.log('errors:', JSON.stringify(errors, null, 1));
  await b.close();
})();
