// Uso: node test/captura.mjs URL carpeta pagina[:ancho] ... — abre cada página, recorre sus pestañas y falla si hay errores.
import { chromium } from 'playwright-core';
const [, , url, dir, ...pags] = process.argv, b = await chromium.launch({ executablePath: '/usr/bin/chromium' }); let mal = 0;
await Promise.all(pags.map(async x => {
  const [p, w = '390'] = x.split(':'), c = await b.newContext({ viewport: { width: +w, height: +w > 900 ? 900 : 844 }, serviceWorkers: 'block' }), _ = await c.addInitScript(() => { localStorage.vista ??= '"todo"' }), g = await c.newPage(), er = [];
  g.on('pageerror', e => er.push(e.message)); g.on('console', m => m.type() == 'error' && er.push(m.text()));
  await g.goto(`${url}/${p}.html`); await g.waitForTimeout(500);
  const ts = await g.$$eval('nav [data-t]', a => a.filter(t => t.offsetParent).map(t => t.dataset.t));
  for (const t of ts.length ? ts : ['']) { if (t) await g.click(`nav [data-t=${t}]`); await g.waitForTimeout(250); await g.screenshot({ path: `${dir}/${p}-${w}-${t || 'todo'}.png`, fullPage: +w < 900 }); const d = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (d > 1) er.push(`${t}: desborda ${d}px`); const n = await g.evaluate(() => (document.body.innerText.match(/NaN|undefined|Infinity|∞/g) || []).join()); if (n) er.push(`${t}: ${n}`) }
  if (er.length) mal++; console.log(p, w, er.length ? er : 'sin errores');
}));
await b.close(); process.exit(mal ? 1 : 0);
