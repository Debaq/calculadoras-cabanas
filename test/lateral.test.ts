import { describe, expect, it } from 'vitest';
import { apoyos, coef, corteTablero, uLat } from '../src/comun/lateral';
import { pilote } from '../src/comun/suelo';
import { CON_ZONA, zonaSismica } from '../src/comun/sismo';
import { LUGARES } from '../src/confort/norma';
import * as A from '../src/casa-a/modelo.js';
import * as C from '../src/container/modelo.js';
import * as D from '../src/domo/modelo';
const lin = (n: string, M: any) => `${n.padEnd(26)}${M.lat.rev.map((r: any) => `${r.nom.slice(0, 14)} ${(r.u * 100).toFixed(0)}`).join(' | ')} | tens ${M.lat.tens} av ${M.av.length}`;
describe('norma', () => {
  it('coeficientes de NCh433', () => {
    expect(coef({ zsis: '3', tsis: 'E' }, 5.5)).toBeCloseTo(.4 * 1.3 * .4); expect(coef({ zsis: '1', tsis: 'A' }, 2)).toBeCloseTo(.9 * .9 * .2);
  });
  it('tablero: 480 lb/pie nominal son 3,33 kN/m admisibles', () => { expect(corteTablero('150').s).toBeCloseTo(3.327, 2); expect(corteTablero('75').w).toBeCloseTo(8.73, 1) });
  it('todas las comunas con zona 1 o 2 existen en la lista', () => {
    const c = new Set(LUGARES.map(l => l.comuna)); expect(CON_ZONA.filter(x => !c.has(x))).toEqual([]); expect(new Set(CON_ZONA).size).toBe(CON_ZONA.length);
    expect(['Valparaíso', 'Santiago', 'Pucón', 'Villarrica', 'Concepción', 'Punta Arenas', 'Lampa'].map(zonaSismica)).toEqual(['3', '2', '1', '2', '3', '2', '3']);
  });
  it('apoyo: se despeja la fórmula del poste enterrado', () => {
    const S = { suelo: 'grava', qSuelo: 0, tipoPil: 'madera' }, P = pilote({ tipoPil: 'madera', base: .4, dPil: .25, hPil: 1, ePil: 1.2 }), r = apoyos(S, P, 1, 2, { s: 1, w: 0 }, 1, 0.001).rev[0], cap = 1 / r.u;
    const A = 2.34 * cap / (2 * 31.4 * 1.2 / 3 * .4), d = .5 * A * (1 + Math.sqrt(1 + 4.36 / A)); expect(d).toBeCloseTo(1.2, 3);
  });
  it('más empuje, más uso; más carga o más fondo, menos', () => {
    const S = { suelo: 'nose', qSuelo: 0, tipoPil: 'concreto' }, p = (e: number, b = .7) => pilote({ tipoPil: 'concreto', base: b, dPil: .25, hPil: .5, ePil: e }), u = (V: number, e = .6, b = .7) => apoyos(S, p(e, b), .5, 2, { s: V, w: 0 }, 10, 12).rev[0].u;
    expect(u(20)).toBeGreaterThan(u(10)); expect(u(20, .6, 1)).toBeLessThan(u(20)); expect(apoyos({ ...S, arr: 'si' }, p(.6), .5, 2, { s: 20, w: 0 }, 10, 12).rev[0].u).toBeLessThan(u(20));
  });
});
declare const process: { env: Record<string, string | undefined> };
const zonas = ['3', '1'], sal: string[] = [];
describe('modelos: se revisan, y la corrección deja viento y sismo resueltos', () => {
  for (const z of zonas) {
    for (const m of A.MODELOS) it(`A ${m.id} zona ${z}`, () => { const S = A.completa({ arr: 'no', ...m.s, zsis: z }), M: any = A.modelo(S), c: any = A.corrige(S).S, N: any = A.modelo(c); sal.push(lin(`A ${m.id} z${z}`, M), lin('   corregida', N) + ` base ${c.base} e ${c.ePil} sep ${c.sepPil} ${c.arr} ${c.clav}`); expect(N.lat.rev.every((r: any) => Number.isFinite(r.u))).toBe(true); expect(uLat(N.lat)).toBeLessThanOrEqual(1) }, 30000);
    for (const m of D.MODELOS) it(`D ${m.id} zona ${z}`, () => { const S = D.completa({ arr: 'no', ...m.s, zsis: z }), M = D.modelo(S), c = D.corrige(S), N = D.modelo(c); sal.push(lin(`D ${m.id} z${z}`, M), lin('   corregida', N) + ` base ${c.base} e ${c.ePil} sep ${c.sepPil} ${c.arr}`); expect(uLat(N.lat)).toBeLessThanOrEqual(1) }, 30000);
    for (const m of C.MODELOS) it(`C ${m.id} zona ${z}`, () => { const S = C.completa({ arr: 'no', ...JSON.parse(JSON.stringify(m.s)), zsis: z }), M = C.modelo(S), c = C.corrige(S), N = C.modelo(c); expect(uLat(N.lat, /^Plancha/)).toBeLessThanOrEqual(1); sal.push(lin(`C ${m.id} z${z}`, M), lin('   corregida', N) + ` base ${c.base} e ${c.ePil} ${c.arr}`); expect(uLat(N.lat, /^(Apoyos|Desl|Suelo)/)).toBeLessThanOrEqual(1) }, 30000);
  }
  it('resumen', () => { if (process.env.VER) (globalThis as any).process.getBuiltinModule('fs').writeFileSync(process.env.VER, sal.join('\n')) });
});
