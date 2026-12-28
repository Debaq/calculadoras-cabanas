import { describe, expect, it } from 'vitest';
import { Estado, GUARDA, MODELOS, completa, corrige, entera, materiales, modelo, muroCom, uTablero } from '../src/recta/modelo';
import { casaR } from '../src/confort/casas';
import { deCasa } from '../src/obra/datos';
import { herramientas, tareas, tramites } from '../src/obra/calculo';
import { arma } from '../src/elige/casas';
import { ficha } from '../src/faena/pasos';
import { muebles } from '../src/recta/muebles';
import { caja } from '../src/comun/muebles';
const S = (x: Partial<Estado> = {}, i = 0) => completa({ ...MODELOS.bodega[i].s, ...x }), noms = (s: Estado) => materiales(s, modelo(s)).flatMap(g => g.i.map(i => i.nom));
describe('bodega', () => {
  it('no lleva aislante, forro, piso terminado ni barrera de vapor', () => {
    for (const m of MODELOS.bodega) { const s = completa(m.s), l = noms(s).join('|'); expect(l).not.toMatch(/[Aa]islamiento|Barrera de vapor|Revestimiento interior|Piso terminado|tabique|Poliestireno/); expect(l).toMatch(/Tablero estructural 11 mm/); expect(modelo(s).items.map(x => x[0]).join()).not.toMatch(/Aislamiento|Cocina/) }
    expect(noms(S({ guarda: 'no' })).join('|')).toMatch(/Aislamiento de techo/);
  });
  it('pesa menos que la misma casa y carga el piso completo', () => { const b = modelo(S()), c = modelo(S({ guarda: 'no' })); expect(b.res.casa).toBeLessThan(c.res.casa); expect(b.res.uso).toBeCloseTo(3 * 2.4 * 3 / .00981, 0) });
  it('la mitad de lo guardado cuenta en sismo', () => { // con el doble de carga, el empuje sube la parte sísmica de la mitad de lo agregado
    const lin = (q: number, t: string) => +modelo(S({ qPiso: q })).lat.lin.find((x: any) => x[0].startsWith(t))![1].replace(/[^\d]/g, ''), C = lin(3, 'Parte del peso') / 100;
    expect(Math.abs(lin(6, 'Empuje de costado por sismo') - lin(3, 'Empuje de costado por sismo') - C * .5 * modelo(S()).res.uso)).toBeLessThan(15);
  });
  it('tablero del piso: cuenta a mano', () => { const l = .4, w = .018 ** 2 / 6, I = .018 ** 3 / 12; expect(uTablero(6, l)).toBeCloseTo(Math.max(6 * l * l / 8 / w / 5000, 6 * l ** 4 / 185 / 4.5e6 / I / (l / 360)), 9); expect(uTablero(12, .6)).toBeGreaterThan(1) });
  it('la corrección junta las vigas cuando el tablero queda corto', () => { const s = S({ guarda: 'pesado', qPiso: 12, sepPiso: .6 }); expect(modelo(s).rev.find(r => r.id == 'tab')!.u).toBeGreaterThan(1); const c = corrige(s); expect(c.sepPiso).toBeLessThan(.6); expect(modelo(c).av).toEqual([]) });
  it('todo lo que se puede guardar tiene solución en cada modelo', () => { for (const m of MODELOS.bodega) for (const [g, x] of Object.entries(GUARDA)) for (const apoyo of ['pilotes', 'losa']) expect([m.id, g, apoyo, modelo(corrige(completa({ ...m.s, guarda: g, qPiso: x.q, apoyo }))).av.map(a => a.t)]).toEqual([m.id, g, apoyo, []]) });
  it('no comparte muro ni se amplía', () => { const s = S({ mcI: 'usa', ant: S() }); expect(muroCom(s, 'I')).toBe('no'); expect(modelo(s).amp).toBe(false); expect(entera(s).L).toBe(s.L) });
  it('lo guardado cabe adentro y deja libre la puerta', () => { for (const m of MODELOS.bodega) { const s = completa(m.s), M = modelo(s), l = muebles(s, M).map(x => caja(x)), v = s.vanos[0]; expect(l.length).toBeGreaterThan(1); for (const q of l) { expect(q.x0).toBeGreaterThanOrEqual(-s.W / 2 + M.em - 1e-6); expect(q.y1).toBeLessThanOrEqual(s.L - M.em + 1e-6); expect(q.y0 < .85 && q.x0 < v.x + v.w / 2 - s.W / 2 && q.x1 > v.x - v.w / 2 - s.W / 2).toBe(false) } } });
  it('obra: sin baño, aislamiento ni estufa, y con piezas para Modo obra', () => {
    for (const m of MODELOS.bodega) { const s = completa(m.s), K = casaR(s), D = deCasa('G', K), T = tareas(D).map(t => t.id); expect(K.tipo).toBe('Bodega'); expect([K.dorm, K.banos]).toEqual([0, 0]); expect(T).toEqual(expect.arrayContaining(['faena', 'muro', 'techo', 'van', 'ext', 'pint'])); for (const x of ['agua', 'ais', 'forro', 'bano', 'est2']) expect(T).not.toContain(x); expect(JSON.stringify(T.map(t => ficha(t, D)))).not.toMatch(/aislamiento entre|cocina|Arma la bodega/); expect(JSON.stringify(tramites(D))).not.toMatch(/alcantarillado|gas/); expect(herramientas(D).length).toBeGreaterThan(3); expect(arma('G' as any, s, false).mat.length).toBeGreaterThan(5) }
  });
});
