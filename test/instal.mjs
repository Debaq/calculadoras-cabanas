// Uso: node test/instal.mjs URL carpeta — recorre Agua, luz y estufa en el navegador.
import { chromium } from 'playwright-core';
const [, , U, dir] = process.argv, b = await chromium.launch({ executablePath: '/usr/bin/chromium' }); let mal = 0; const ok = (t, c, d = '') => { if (!c) mal++; console.log(c ? 'ok   ' : 'FALLA', t, d) };
const abre = async (ini = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), _ = await c.addInitScript(() => { localStorage.vista ??= '"todo"' }), p = await c.newPage(); p.on('pageerror', e => ok('error ' + e.message, false)); await p.goto(U + '/'); await p.evaluate(o => { for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])) }, ini); return p }, sano = async p => !/NaN|undefined|Infinity/.test(await p.evaluate(() => document.body.innerText));
await Promise.all([
  (async () => { // todas las opciones, sin casa guardada
    const p = await abre(); await p.goto(U + '/instalaciones.html'); ok('sin casas parte a mano', await p.$eval('#s-casa', e => e.value) == 'M'); await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    for (const [k, vs] of [['ab', ['bomba', 'altura', 'red']], ['ac', ['termo', 'no', 'calefon']], ['des', ['red', 'pozo', 'seco', 'dren']], ['src', ['solar', 'red']], ['est', ['pellet', 'gas', 'paraf', 'elec', 'no', 'lena']]]) for (const v of vs) { await p.selectOption('#s-' + k, v); let bien = true; for (const t of ['agua', 'luz', 'estufa', 'compras']) { await p.click(`nav [data-t=${t}]`); bien &&= await sano(p) } ok(`${k} = ${v}`, bien) }
    await p.fill('#n-dlat', '0.1'); ok('avisa estufa pegada al muro', /10 cm del muro/.test(await p.textContent('#avisos'))); await p.fill('#n-dlat', '0.5'); await p.fill('#n-pers', '6'); await p.reload(); ok('recuerda lo escrito', await p.$eval('#n-pers', e => e.value) == '6' && await p.$eval('#n-dlat', e => e.value) == '0.5');
    await p.evaluate(() => localStorage.setItem('instal', '{"art":{"ino":"x"},"eq":5,"dot":"a","perm":"9"}')); await p.reload(); ok('datos dañados no la rompen', await sano(p));
  })(),
  ...[['casa-en-A', 'casaA', 'A'], ['casa-container', 'casaC', 'C'], ['domo', 'domo', 'D'], ['cabana', 'cabana', 'R'], ['tiny', 'tiny', 'T'], ['arbol', 'arbol', 'B']].map(async ([pag, clave, k]) => {
    const p = await abre(); await p.goto(`${U}/${pag}.html`); const m = p.locator('[data-mo]').last(); if (await m.count()) await m.click(); await p.waitForTimeout(400); if (!await p.evaluate(c => !!localStorage.getItem(c), clave)) { ok(pag + ' guarda su proyecto', false); return }
    await p.goto(U + '/confort.html'); const kw = (await p.textContent('#resumen')).match(/([\d,]+) kW/)[1]; await p.goto(U + '/instalaciones.html'); ok(`${pag}: llega la casa`, await p.$eval('#s-casa', e => e.value) == k, await p.textContent('#casares')); ok(`${pag}: mismo calor que Clima y confort`, (await p.textContent('#resumen')).includes(kw + ' kW'), kw);
    await p.click('nav [data-t=estufa]'); await p.locator('#estufac').screenshot({ path: `${dir}/i-${pag}-estufa.png` }); await p.click('nav [data-t=agua]'); await p.locator('#aguac .graf').screenshot({ path: `${dir}/i-${pag}-agua.png` });
    await p.click('nav [data-t=compras]'); await p.locator('[data-precio]').first().fill('1000'); const t = await p.textContent('#total'); await p.click('#pasa'); const ins = await p.evaluate(c => JSON.parse(localStorage.getItem(c)).B?.ins, clave); ok(`${pag}: pasa el costo`, ins > 0 && t.replace(/\D/g, '') == String(ins), t); await p.goto(`${U}/${pag}.html`); ok(`${pag}: la casa lo muestra`, await p.evaluate(c => JSON.parse(localStorage.getItem(c)).B?.ins, clave) == ins);
  })
]);
await b.close(); process.exit(mal ? 1 : 0);
