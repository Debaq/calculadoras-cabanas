import { describe, expect, it } from 'vitest';
import { DEF, Estado, MODELOS, RUTA, completa, corrige, materiales, modelo } from '../src/recta/modelo';
import { uLat } from '../src/comun/lateral';
declare const process: { env: Record<string, string | undefined> };
const S = (x: Partial<Estado>) => completa({ ...DEF, ...x }), sal: string[] = [];
const lin = (n: string, M: any) => `${n} | ${M.rev.map((r: any) => r.id + ' ' + (r.u * 100).toFixed(0)).join(' ')} | ${M.lat.rev.map((r: any) => r.nom.slice(0, 16) + ' ' + (r.u * 100).toFixed(0)).join(' ')} | casa ${M.res.casa | 0} kg, suelo ${M.res.u?.toFixed(2)} H ${M.H.toFixed(2)} ${M.rem ? `tot ${M.rem.tot | 0} pct ${(M.rem.pct * 100).toFixed(1)} ejes ${M.rem.uEjes.toFixed(2)} z ${M.rem.z.toFixed(2)} x ${M.rem.x.toFixed(3)} alto ${M.rem.alto.toFixed(2)} ancho ${M.rem.ancho.toFixed(2)} vuelco ${M.rem.vuelco.toFixed(2)}` : ''}\n${M.av.map((a: any) => '     ' + a.n + ': ' + a.t).join('\n')}`;
describe('modelos', () => {
  for (const g of ['cabana', 'tiny', 'arbol', 'palafito', 'troncos', 'bodega'] as const) for (const m of MODELOS[g]) it(`${g} ${m.id}`, () => {
    const s = S(m.s), M = modelo(s), mt = materiales(s, M), c = corrige(s), N = modelo(c); sal.push(lin(`${g} ${m.id}`, M), lin('  corregida', N) + '\n     ' + Object.keys(c).filter(k => JSON.stringify((c as any)[k]) != JSON.stringify((s as any)[k])).map(k => `${k} ${JSON.stringify((s as any)[k])}→${JSON.stringify((c as any)[k])}`).join('; ').slice(0, 600));
    expect(M.av.map(a => a.t)).toEqual([]); expect(N.av.filter(a => a.n == 'error')).toEqual([]); expect(Math.max(...N.rev.map(r => r.u), uLat(N.lat))).toBeLessThanOrEqual(1);
    mt.forEach(g => g.i.forEach(i => { expect(Number.isFinite(i.c)).toBe(true); expect(i.nom + i.det).not.toMatch(/undefined|NaN|Infinity/) })); const ids = mt.flatMap(g => g.i.map(i => i.id)), noms = mt.flatMap(g => g.i.map(i => i.nom + i.u)); expect(new Set(ids).size).toBe(ids.length); expect(new Set(noms).size).toBe(noms.length);
  });
});
it('las piezas suman lo mismo en la lista, en el dibujo y en la compra', () => {
  for (const m of [...MODELOS.cabana, ...MODELOS.tiny, ...MODELOS.arbol, ...MODELOS.palafito, ...MODELOS.troncos, ...MODELOS.bodega]) { const M = modelo(S(m.s)), dib = M.palos.reduce((a, p) => a + p.l * p.n, 0), lis = M.piezas.reduce((a, p) => a + p.l * p.n, 0), com = Object.values(M.compra).reduce((a, c) => a + c.util, 0); expect(Math.abs(lis - dib)).toBeLessThan(.001 * M.palos.length * 3); expect(com).toBeCloseTo(lis, 1); expect(M.items.reduce((a, x) => a + x[1], 0)).toBeCloseTo(M.res.casa, 6) }
});
it('ninguna pieza sale de la casa ni atraviesa una abertura', () => {
  for (const m of [...MODELOS.cabana, ...MODELOS.tiny, ...MODELOS.arbol, ...MODELOS.palafito, ...MODELOS.troncos, ...MODELOS.bodega]) { const s = S(m.s), M = modelo(s); M.palos.forEach(p => { for (const q of [p.p0, p.p1]) { if (!/Travesaño/.test(p.nom)) expect(Math.abs(q[0])).toBeLessThanOrEqual(M.xa + .06); expect(q[2]).toBeLessThanOrEqual(M.H + .01) } });
    s.vanos.forEach(v => M.palos.filter(p => p.m == v.c && Math.abs(p.p0[2] - p.p1[2]) > .3 && !/Solera|deslizante/.test(p.nom)).forEach(p => { const u = v.c == 'I' || v.c == 'D' ? p.p0[1] : p.p0[0] + s.W / 2; if (u > v.x - v.w / 2 + .001 && u < v.x + v.w / 2 - .001) expect(Math.min(p.p1[2], v.z + v.h) - Math.max(p.p0[2], v.z), `${m.id} ${p.nom}`).toBeLessThanOrEqual(.001) })) }
});
it('momentos del remolque: mover los ejes atrás carga más la lanza, y el equilibrio cierra', () => {
  const s = S(MODELOS.tiny[0].s), a = modelo({ ...s, posEje: 3 }).rem!, b = modelo({ ...s, posEje: 3.8 }).rem!; expect(b.pct).toBeGreaterThan(a.pct); expect(b.lanza * (3.8 + s.lanza)).toBeCloseTo(b.tot * (3.8 - b.y), 3); expect(b.enEjes + b.lanza).toBeCloseTo(b.tot, 6);
});
it('corregir deja circulable una casa muy ancha y alta', () => { const c = corrige(S({ ...MODELOS.tiny[0].s, W: 2.6, pend: 35, al: .3 })), R = modelo(c).rem!; expect(R.ancho).toBeLessThanOrEqual(RUTA.ancho + 1e-6); expect(R.alto).toBeLessThanOrEqual(RUTA.alto + 1e-6); expect(R.pct).toBeGreaterThan(.1); expect(R.pct).toBeLessThan(.15) });
it('barrido: corregir resuelve vigas, muros y apoyos', () => {
  for (const W of [3, 4.5, 6]) for (const techo of ['una', 'dos']) for (const cielo of ['inclinado', 'plano']) for (const nieve of [.5, 2]) for (const apoyo of ['pilotes', 'losa']) for (const sec of ['2x4', 'A4']) { const c = corrige(S({ W, cielo, techo, nieve, apoyo, secMuro: sec, pend: techo == 'una' ? 12 : 35, vanos: [{ c: 'F', t: 'puerta', w: .9, h: 2.05, z: 0, x: 1 }, { c: 'I', t: 'ventana', w: 1.5, h: 1.1, z: .9, x: 2 }] })), M = modelo(c), mal = [...M.rev, ...M.lat.rev].filter(r => r.u > 1).map(r => `${W} ${cielo} ${techo} ${nieve} ${apoyo} ${sec}: ${r.nom} ${r.u.toFixed(2)}`); sal.push(...mal); if (!(W == 6 && techo == 'una')) expect(mal).toEqual([]) }
}, 60000);
it('corregir libera aberturas mal puestas, incluso apiladas', () => {
  const s = S({ ...MODELOS.cabana[3].s }); s.vanos[0].x = 1.2; s.vanos[2].x = 3.9; const t = performance.now(), c = corrige(s); sal.push(`choques ${(performance.now() - t) | 0} ms`); expect(modelo(s).av.some(a => a.n == 'error')).toBe(true); expect(modelo(c).av.filter(a => a.n == 'error')).toEqual([]);
});
it('árbol: las filas suman la carga, el hoyo queda libre y corregir resuelve combinaciones', () => {
  for (const m of MODELOS.arbol) { const s = S(m.s), M = modelo(s); if (s.arb != '4') M.palos.filter(p => p.et == 3 && Math.abs(p.p0[1] + s.T / 2) < s.dArb / 2 && Math.abs(p.p1[1] + s.T / 2) < s.dArb / 2).forEach(p => expect(Math.min(Math.abs(p.p0[0]), Math.abs(p.p1[0]))).toBeGreaterThan(s.dArb / 2)) }
  for (const arb of ['0', '1', '2', '4']) for (const W of [2.4, 3.2]) for (const L of [2.4, 4]) for (const nieve of [.5, 2]) for (const hPil of [1.2, 3]) { const c = corrige(S({ ...MODELOS.arbol[0].s, arb, W, L, nieve, hPil, vanos: [{ c: 'F', t: 'puerta', w: .75, h: 1.95, z: 0, x: 1.7 }] })), M = modelo(c), mal = [...M.av.filter(a => a.n == 'error').map(a => a.t), ...[...M.rev, ...M.lat.rev].filter(r => r.u > 1).map(r => r.nom + ' ' + r.u.toFixed(2))]; if (mal.length) sal.push(`arb ${arb} ${W}x${L} n${nieve} h${hPil}: ${mal.join('; ')}`); expect(mal.filter(x => !/^Tronco/.test(x))).toEqual([]) }
}, 60000);
it('ver', () => { if (process.env.VER) (globalThis as any).process.getBuiltinModule('fs').writeFileSync(process.env.VER, sal.join('\n')) });
it('pendiente: sin desnivel nada cambia y con desnivel el pilote corto manda si no hay tensores', () => {
  const p = MODELOS.cabana[1].s, a = modelo(S(p)), b = modelo(S({ ...p, desn: 0, bajaA: 'D' })); expect(b.res).toEqual(a.res); expect(b.piezas).toEqual(a.piezas);
  for (const bajaA of ['F', 'P', 'I', 'D'] as const) { const M = modelo(S({ ...p, desn: 1.2, bajaA, arr: 'si' })), hs = M.hPils.map(x => x.h); expect(Math.min(...hs)).toBeGreaterThanOrEqual(.5); expect(Math.max(...hs)).toBeLessThanOrEqual(1.7); expect(M.fondo(0, bajaA == 'P' ? 7.2 : bajaA == 'F' ? -1.8 : 3) - M.fondo(0, bajaA == 'P' ? -1.8 : bajaA == 'F' ? 7.2 : 3)).toBeCloseTo(/[FP]/.test(bajaA) ? 1.2 : 0, 6); const m = materiales(S({ ...p, desn: 1.2, bajaA, arr: 'si', tipoPil: 'madera' }), modelo(S({ ...p, desn: 1.2, bajaA, arr: 'si', tipoPil: 'madera' }))).flatMap(g => g.i).filter(i => /^pil/.test(i.id)); expect(m.reduce((s, i) => s + i.c, 0)).toBe(M.npil); expect(m.length).toBeGreaterThan(1) }
  const sin = modelo(S({ ...p, desn: 1.2, arr: 'no' })), pla = modelo(S({ ...p, desn: 0, arr: 'no' })); expect(uLat(sin.lat, /^Apoyos/)).toBeGreaterThan(uLat(pla.lat, /^Apoyos/));
});
it('palafito: el agua empuja, socava y pide altura; corregir lo resuelve', () => {
  const p = MODELOS.palafito[0].s, a = modelo(S({ ...p, agua: 2.4, ola: .8 })); expect(a.av.some(x => /cresta del agua/.test(x.t))).toBe(true); expect(a.empAgua).toBeCloseTo(.5 * 1.75 * 10.05 * .25 * .64, 6); expect(a.socav).toBeCloseTo(.5, 6);
  for (const agua of [0, 1.5, 3]) for (const corr of [0, 1.5]) for (const desn of [0, 1.5]) for (const tipoPil of ['madera', 'concreto', 'dado']) { const c = corrige(S({ ...p, agua, corr, ola: .5, desn, tipoPil, hPil: 1.2, ePil: .8, arr: 'no' })), M = modelo(c); expect(M.av.map(x => x.t), `${agua} ${corr} ${desn} ${tipoPil}`).toEqual([]) }
}, 60000);
it('troncos: hiladas completas, asentamiento de 6 % y corrección', () => {
  for (const m of MODELOS.troncos) { const s = S(m.s), M = modelo(s); expect(M.hil * Math.round(s.hm / M.hil)).toBeCloseTo(s.hm, 6); expect(M.baja).toBeCloseTo(s.hm * .06, 6); const vol = M.palos.filter(p => p.s == 'TR').reduce((a, p) => a + p.l * M.hil, 0); expect(Math.abs(vol - M.aTro) / M.aTro).toBeLessThan(.12) }
  for (const W of [4, 5.4]) for (const L of [5, 8]) for (const tro of ['redondo', 'cuadrado']) for (const dTro of [.15, .25]) for (const nieve of [.5, 2]) { const c = corrige(S({ ...MODELOS.troncos[0].s, W, L, tro, dTro, nieve })), M = modelo(c), mal = [...M.rev, ...M.lat.rev].filter(r => r.u > 1).map(r => `${W} ${L} ${tro} ${dTro} ${nieve} ${r.nom} ${r.u.toFixed(2)}`); expect(mal).toEqual([]) }
}, 60000);
it('techo de paja y muros de colihue', () => {
  const s = S({ cub: 'paja', ext: 'colihue', pend: 45 }), M = modelo(s), N = modelo(S({ pend: 45 })), i = materiales(s, M).flatMap(g => g.i), id = i.map(x => x.id);
  expect(id).toEqual(expect.arrayContaining(['paj', 'ama', 'colv', 'cola'])); expect(id).not.toContain('sid'); expect(id).not.toContain('tejm'); expect(M.res.casa - N.res.casa).toBeGreaterThan(M.aTecho * 30);
  expect(M.av.some(a => /más pendiente/.test(a.t))).toBe(false); expect(modelo(S({ cub: 'paja', pend: 30 })).av.some(a => /más pendiente/.test(a.t))).toBe(true); expect(i.find(x => x.id == 'colv')!.c).toBeGreaterThan(M.aMuros / .025);
});
it('quincha y quila por dentro', () => {
  const a = S({}), b = S({ int: 'barro', rtab: 'barro', rcie: 'quila', rbar: 'quila' }), M = modelo(a), N = modelo(b), i = materiales(b, N).flatMap(g => g.i), c = (id: string) => i.find(x => x.id == id)?.c ?? 0, k = 1 + b.merma / 100, m2 = N.aMuros + 2 * N.aTab;
  expect(c('rev')).toBe(0); expect(c('tab')).toBe(0); expect(c('tieb')).toBeCloseTo(m2 * .04 * k * .8, 0); expect(c('quib')).toBeCloseTo(m2 / .1 * k, -1); expect(c('quin')).toBeCloseTo(N.aPiso / N.cos / .025 * k, -2);
  expect(N.res.casa - M.res.casa).toBeCloseTo(N.aMuros * 59 + (N.aTab + N.nPI * 1.6) * 2 * 59 + b.W * b.L / N.cos * 5, -2); expect(N.av.some(x => /tabique de quincha pesa/.test(x.t))).toBe(true); expect(N.sup).toBeGreaterThan(M.sup);
  expect(new Set(i.map(x => x.id)).size).toBe(i.length); expect(modelo(corrige(b)).lat.rev.every(r => r.u <= 1)).toBe(true); expect(modelo(S({ int: 'barro', apoyo: 'ruedas' })).av.some(x => /se parte/.test(x.t))).toBe(true);
});
it('árbol: la copa suma esfuerzo al tronco con el viento, no con el sismo', () => {
  const u = (x: Partial<Estado>) => modelo(S({ ...MODELOS.arbol[2].s, ...x })).lat.rev.find(r => r.nom == 'Tronco')!.u, v = { viento: 1.5, zsis: '1' }; expect(u({ ...v, hCop: 0 })).toBeLessThan(u({ ...v, hoja: 'ancha' })); expect(u({ ...v, hoja: 'ancha' })).toBeLessThan(u(v)); expect(u({ ...v, hArb: 20 })).toBeGreaterThan(u(v));
  const F = .6 * 1.5 * .4 * Math.PI / 4 * 5 * 3.5, d = u({ ...v }) - u({ ...v, hCop: 0 }), Mr = Math.PI * .35 ** 3 / 32 * 8000; expect(d).toBeLessThanOrEqual(F * 7.5 / Mr + 1e-9); expect(u({ viento: .01, aCop: 9 })).toBeCloseTo(u({ viento: .01, aCop: 1 }), 9);
});
describe('muro compartido', () => {
  const p = { ...MODELOS.cabana[1].s, vanos: DEF.vanos.filter(v => v.c == 'F').concat([{ c: 'P', t: 'ventana', w: 1.2, h: 1, z: .95, x: 1.2 }]) }, cu = (s: Estado) => { const M = modelo(s), i = materiales(s, M).flatMap(g => g.i); return { M, c: (id: string) => i.find(x => x.id == id)?.c ?? 0, mad: M.volMad } };
  it('las dos casas suman un muro menos de estructura, tablero y aislante, y dos menos de forro', () => {
    for (const apoyo of ['pilotes', 'losa']) for (const secMuro of ['2x4', 'A4']) {
      const q = { ...p, apoyo, secMuro, La: 0 }, a = cu(S(q)), b = cu(S({ ...q, mcD: 'pone' })), c = cu(S({ ...q, mcI: 'usa' })), m = a.M.muros.D.area;
      expect(b.M.aEst + c.M.aEst).toBeCloseTo(2 * a.M.aEst - m, 6); expect(b.M.aFor + c.M.aFor).toBeCloseTo(2 * a.M.aFor - 2 * m, 6); expect(b.M.aMuros).toBeCloseTo(a.M.aMuros, 6); expect(b.c('rev')).toBe(a.c('rev')); expect(b.c('sid') + c.c('sid')).toBeLessThan(2 * a.c('sid') - 2 * m); expect(b.c('osbf') + c.c('osbf')).toBeLessThan(2 * a.c('osbf'));
      const muro = (M: typeof a.M, l: string) => M.palos.filter(x => x.m == l).length; expect(muro(b.M, 'D')).toBe(muro(a.M, 'D')); expect(muro(c.M, 'I')).toBe(0); expect(muro(c.M, 'D')).toBe(muro(a.M, 'D')); expect(c.M.items.reduce((s, x) => s + x[1], 0)).toBeCloseTo(c.M.res.casa, 6);
    }
  });
  it('el que lo construye carga el techo de las dos y ese muro frena la mitad para cada una', () => {
    for (const apoyo of ['pilotes', 'losa']) { const q = { ...p, apoyo }, a = modelo(S(q)), b = modelo(S({ ...q, mcD: 'pone' })), u = (M: typeof a, id: string) => M.rev.find(r => r.id == id)?.u ?? 0; expect(b.res.s).toBeGreaterThan(a.res.s); expect(u(b, 'pie')).toBeGreaterThan(u(a, 'pie')); if (apoyo == 'pilotes') { const n = { ...q, nb: 5, nieve: 2 }; expect(u(modelo(S({ ...n, mcD: 'pone' })), 'mae')).toBeGreaterThan(u(modelo(S(n)), 'mae')) } expect(b.muros.D.sano).toBeCloseTo(a.muros.D.sano / 2, 9); expect(b.muros.I.sano).toBe(a.muros.I.sano) }
  });
  it('sin aberturas, y no cambia nada donde no se puede compartir', () => {
    expect(modelo(S({ ...MODELOS.cabana[1].s, mcD: 'pone' })).av.some(a => a.n == 'error' && /muro compartido/.test(a.t))).toBe(true);
    for (const m of [MODELOS.troncos[0], MODELOS.arbol[0], MODELOS.tiny[0], MODELOS.cabana[4]]) { const a = modelo(S(m.s)), b = modelo(S({ ...m.s, mcI: 'usa', mcD: 'pone' })); expect(b.piezas).toEqual(a.piezas); expect(b.res).toEqual(a.res); expect(b.aFor).toBe(b.aMuros) }
  });
  it('corregir la deja dentro de los límites', () => { for (const x of [{ mcD: 'pone' }, { mcI: 'usa' }, { mcI: 'usa', mcD: 'pone' }]) for (const La of [0, 3]) for (const nieve of [.5, 2]) { const M = modelo(corrige(S({ ...p, hm: 2.9, hl: 2.5, La, nieve, ...x }))); expect([...M.rev, ...M.lat.rev].filter(r => r.u > 1).map(r => `${JSON.stringify(x)} ${La} ${nieve} ${r.nom} ${r.u.toFixed(2)}`)).toEqual([]) } });
});
