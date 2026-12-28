import { expect, it } from 'vitest';
import { Datos, Est, aDia, aFecha, aISO, feriado, herramientas, ics, pascua, programa, tareas, tramites } from '../src/obra/calculo';
const S0: Est = { casa: '', man: [], ini: '2027-01-04', gente: 3, hora: 8, dias: 'lv', lluvia: 20, plazo: 7, valor: 5000, camion: 'tres', r: {}, no: [], hecho: [], listo: [], hue: true, cal: true };
const D0: Datos = { k: 'R', n: 'X', tipo: 'Cabaña rectangular', piso: 40, muro: 70, techo: 50, vanos: 10, banos: 1, dorm: 2, apoyos: 12, losa: 0, kg: 8000, kgF: 6000 };
const TIPOS = ['Cabaña rectangular', 'Casa en A', 'Container', 'Domo', 'Tiny house', 'Tiny house con ruedas', 'Casa en el árbol', 'Palafito', 'Casa de troncos', 'Yurta', 'Bodega', 'Escalera o terraza'];
const D = (t: string, losa = 0): Datos => ({ ...D0, tipo: t, losa, apoyos: losa ? 0 : 12, ...(/Escalera/.test(t) ? { ter: 14, pel: 6, bar: 12 } : {}) });
it('Pascua y feriados', () => { expect(aISO(pascua(2027))).toBe('2027-03-28'); expect(aISO(pascua(2026))).toBe('2026-04-05'); expect(feriado(aDia('2027-03-26'))).toBe(true); expect(feriado(aDia('2027-09-18'))).toBe(true); expect(feriado(aDia('2027-09-20'))).toBe(false) });
it.each(TIPOS)('%s: orden, gente y espera del hormigón', t => {
  for (const losa of [0, 40]) for (const gente of [1, 2, 3, 8]) for (const dias of ['lv', 'ls', 'fs', 'todos']) for (const no of [[], ['faena'], ['van', 'agua']]) {
    const d = D(t, losa), P = programa({ ...S0, gente, dias, no }, d), M = new Map(P.T.map(x => [x.id, x])), uso: number[] = []; expect(P.T.length).toBeGreaterThan(3); expect(new Set(P.T.map(x => x.id)).size).toBe(P.T.length);
    for (const x of P.T) { expect(Number.isFinite(x.hh) && x.fin >= x.ini).toBe(true); expect(x.per * 8 * (x.b - x.a) / 2 * (x.ext ? .8 : 1)).toBeGreaterThanOrEqual(x.hh - 1e-6); for (let i = x.a; i < x.b; i++) uso[i] = (uso[i] ?? 0) + x.per; for (const q of x.dep) { const y = M.get(q); if (y) { expect(x.a).toBeGreaterThanOrEqual(y.b); if (y.cura) expect(x.ini).toBeGreaterThan(y.fin + y.cura) } } if (dias == 'lv') expect([0, 6]).not.toContain(aFecha(x.ini).getUTCDay()); expect(feriado(x.ini)).toBe(false) }
    expect(Math.max(...uso.filter(Boolean))).toBeLessThanOrEqual(gente); expect(P.hh).toBeCloseTo(P.T.reduce((a, x) => a + x.q * x.r, 0), 6);
  }
  expect(tramites(D(t)).length).toBeGreaterThan(1); expect(herramientas(D(t)).length).toBeGreaterThan(3); const T = tareas(D(t)); T.forEach((x, i) => x.dep.forEach(q => { const j = T.findIndex(y => y.id == q); expect(j >= 0 && j < i, `${x.id} espera a ${q}`).toBe(true) }));
});
it('más gente no atrasa la obra, y el calendario exportado calza', () => {
  const f = [1, 2, 4, 8].map(g => programa({ ...S0, gente: g }, D0).fin); expect([...f].sort((a, b) => b - a)).toEqual(f); const P = programa({ ...S0, hecho: ['faena'] }, D0), t = ics(D0, P); expect(P.avance).toBeCloseTo(24 / P.hh, 6); expect(t.match(/BEGIN:VEVENT/g)!.length).toBe(P.T.length + P.compras.length); expect(t).not.toMatch(/NaN|undefined/); expect(programa({ ...S0, r: { muro: 2.2 } }, D0).hh - P.hh).toBeCloseTo(70 * 1.1, 6);
});
it('la huerta suma tareas sin atrasar la casa', () => {
  const hu = { llu: 1, hue: 54, inv: 6, gal: 1.8, mal: 21, com: 2, fru: 4, len: 5 }, a = programa(S0, D0), d = { ...D0, hu }, b = programa(S0, d); expect(b.T.length - a.T.length).toBe(8); for (const x of a.T) expect(b.T.find(y => y.id == x.id)).toMatchObject({ a: x.a, b: x.b });
  expect(b.hh - a.hh).toBeCloseTo(16 + 54 * 1.2 + 6 * 4 + 1.8 * 9 + 21 * .8 + 8 + 4 + 20, 6); const g = (id: string) => b.T.find(x => x.id == id)!; expect(g('gllu').a).toBeGreaterThanOrEqual(g('techo').b); expect(g('gmal').a).toBeGreaterThanOrEqual(g('ggal').b); expect(b.compras.length - a.compras.length).toBe(8);
  expect(tareas({ ...D0, hu: { llu: 0, hue: 0, inv: 0, gal: 0, mal: 0, com: 0, fru: 0, len: 0 } }).length).toBe(tareas(D0).length); for (const gente of [1, 2, 8]) { const P = programa({ ...S0, gente }, d), u: number[] = []; for (const x of P.T) for (let i = x.a; i < x.b; i++) u[i] = (u[i] ?? 0) + x.per; expect(Math.max(...u.filter(Boolean))).toBeLessThanOrEqual(gente) }
});
it('la calefacción suma tareas sin atrasar la casa y termina antes del piso', () => {
  const a = programa(S0, D0), b = programa(S0, { ...D0, ca: { masa: 1, tubos: 30, losa: 40, bomba: 1 } }); expect(b.T.length - a.T.length).toBe(4); expect(b.hh - a.hh).toBeCloseTo(8 + 24 + 36 + 12, 6); const g = (id: string) => b.T.find(x => x.id == id)!; expect(g('pint').a).toBeGreaterThanOrEqual(g('klosa').b); expect(g('kbomba').a).toBeGreaterThanOrEqual(g('luz').b); expect(tareas({ ...D0, ca: {} }).length).toBe(a.T.length);
});
it('los fletes cuentan huerta y calefacción', () => { const a = programa(S0, D0), b = programa(S0, { ...D0, ca: { rusa: 2 }, hu: { llu: 1, hue: 20, inv: 0, gal: 0, mal: 0, com: 0, fru: 0, len: 0 } }); expect(a.ex.hu.kg + a.ex.ca.kg).toBe(0); expect(b.kg - a.kg).toBeCloseTo(2000 + 650 + 900, 6); expect(b.viajes).toBeGreaterThanOrEqual(a.viajes); expect(b.m3).toBeGreaterThan(a.m3) });
