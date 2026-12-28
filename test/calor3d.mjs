import { chromium } from 'playwright-core';
// Calefacción elegida dentro del 3D de cada casa, y luz con tabiques en Mi terreno: node test/calor3d.mjs URL carpeta
const U = process.argv[2].replace(/\/?$/, '/'), dir = process.argv[3], b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), ok = (n, x, d = '') => console.log(x ? 'ok' : 'FALLA', n, x ? '' : d);
const uno = async ([pag, k]) => {
  const x = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); await x.addInitScript(() => { localStorage.vista ??= '"todo"' }); const p = await x.newPage(), er = []; p.setDefaultTimeout(9000); p.on('pageerror', e => er.push(e.message));
  try {
    const ver = async () => { await p.goto(`${U}${pag}.html`); await p.waitForTimeout(400); await p.locator('#capas3d [data-c^=dentro]').first().click(); await p.waitForTimeout(400); return p.evaluate(() => { const e = document.querySelector('#calor3'); return e && !e.hidden ? e.textContent : '' }) };
    ok(`${pag}: sin elegir nada no hay nota`, await ver() == '');
    for (const h of [['rusa', 'serp'], ['cohete', 'losa', 'bomba']]) {
      await p.evaluate(([k, h]) => { localStorage.calor = JSON.stringify({ casa: k, hace: h }) }, [k, h]); await p.goto(`${U}calefaccion.html`); await p.waitForTimeout(500);
      const t = await ver(); ok(`${pag}: ${h.join(' y ')}`, h[0] == 'rusa' ? /elegiste: estufa rusa, agua/.test(t) : /piso radiante/.test(t) && /cohete/.test(t) && /bomba/.test(t), t); await p.locator('#lienzo').screenshot({ path: `${dir}/calor-${k}-${h[0]}.png` });
      ok(`${pag}: no se sale a 360`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      ok(`${pag}: en otra vista no hay nota`, await p.evaluate(async () => { document.querySelector('#capas3d button:not([data-c^=dentro])').click(); await new Promise(r => setTimeout(r, 200)); return document.querySelector('#calor3').hidden }));
    }
    await p.evaluate(k => { const n = 41, z = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) z.push(300 + i * .5); localStorage.sitio = JSON.stringify({ lat: -39.3, lon: -71.9, des: [[-50, -50], [50, -50], [50, 50], [-50, 50]], listo: true, c: [0, 0], az: 330, casa: k, malla: { n, paso: 10, x0: -200, y0: -200, z }, lejos: Array(72).fill(2), man: [8, 6, 2.5], retiro: 5, arb: 0, mes: 5, hora: 12.5 }) }, k);
    await p.goto(`${U}lugar.html#casa`); await p.waitForTimeout(400); await p.click('nav [data-t=sol]'); await p.waitForTimeout(500); const s = await p.innerText('body'); ok(`${pag}: luz en Mi terreno`, /ventana/.test(await p.textContent('#ahora')) && !/NaN|undefined|Infinity/.test(s)); ok(`${pag}: nota de sombra`, 'CD'.includes(k) ? /No cuenta aleros ni árboles/.test(s) : /Descuenta la sombra de aleros/.test(s));
  } catch (e) { ok(pag, false, e.message.slice(0, 200)) } ok(`${pag}: sin errores`, !er.length, er.join(' | ')); await x.close();
};
const L = [['cabana', 'R'], ['casa-en-A', 'A'], ['casa-container', 'C'], ['domo', 'D'], ['yurta', 'Y'], ['troncos', 'K']]; await Promise.all(L.slice(0, 3).map(uno)); await Promise.all(L.slice(3).map(uno)); await b.close();
