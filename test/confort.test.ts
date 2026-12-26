import { describe, expect, it } from 'vitest';
import { DIAS, Elem, RSI, condensa, espesorPara, humedad, largoDia, psat, radiacion, rocio, sol, transmitancia, ventilacion } from '../src/confort/calculo';
import { LUGARES, PROVINCIAS_SIN_DATO, VENTANAS, ZONAS, clima, maxVent } from '../src/confort/norma';
import { casaA, casaC, casaDomo, manual } from '../src/confort/casas';
import { DEF } from '../src/domo/modelo';
const E = (capas: [string, number, boolean?][], est = 'no', frac = 0): Elem => ({ capas: capas.map(([m, e, x]) => ({ m, e, x })), est, frac });
describe('transmitancia', () => {
  it('hormigón de 150 mm da el valor del listado oficial MINVU (3,82)', () => expect(transmitancia(E([['hormigon', 150]]), 'muro').U).toBeCloseTo(3.82, 1));
  it('capas heterogéneas, cálculo a mano', () => {
    const r = transmitancia(E([['yeso', 12.5], ['lana', 90, true], ['osb', 11]], 'madera', 12), 'muro'), f = RSI.muro + .04 + .05 + .011 / .13, a = .09 / .042, b = .09 / .13;
    const sup = 1 / (.88 / (f + a) + .12 / (f + b)), inf = f + 1 / (.88 / a + .12 / b); expect(r.Rt).toBeCloseTo((sup + inf) / 2, 9); expect(r.err).toBeLessThan(.2);
  });
  it('el espesor sugerido cumple y 5 mm menos no', () => { const e = E([['yeso', 12.5], ['lana', 50, true], ['osb', 11]], 'madera', 12), n = espesorPara(e, 'muro', .45)!; const U = (x: number) => transmitancia(E([['yeso', 12.5], ['lana', x, true], ['osb', 11]], 'madera', 12), 'muro').U; expect(U(n)).toBeLessThanOrEqual(.45); expect(U(n - 5)).toBeGreaterThan(.45) });
});
describe('condensación', () => {
  it('saturación y punto de rocío', () => { expect(psat(20)).toBeCloseTo(2337, -1); expect(rocio(psat(12.3))).toBeCloseTo(12.3, 6); expect(rocio(psat(-4))).toBeCloseTo(-4, 6) });
  it('plancha de acero sola condensa; barrera adentro seca, afuera moja', () => {
    expect(condensa(E([['acero', 2]]), 'muro', 3.8, 94, 75).sup).toBe(true);
    const a = condensa(E([['yeso', 12.5], ['polie', .2], ['lana', 100], ['osb', 11], ['respira', .5]]), 'muro', 3.8, 94, 75), b = condensa(E([['yeso', 12.5], ['lana', 100], ['osb', 11], ['polie', .2]]), 'muro', 3.8, 94, 75);
    expect(a.inst || a.sup).toBe(false); expect(b.inst).toBe(true);
  });
});
describe('norma', () => {
  it('todas las comunas tienen provincia conocida y las tablas están completas', () => {
    expect(PROVINCIAS_SIN_DATO).toEqual([]); expect(LUGARES.length).toBe(410); expect(new Set(LUGARES.map(l => l.comuna + l.lim)).size).toBe(410);
    for (const z of Object.values(VENTANAS)) for (const f of Object.values(z)) { expect(f.length).toBe(12); f.forEach((x, i) => i && expect(x).toBeLessThanOrEqual(f[i - 1])) }
    for (const z of Object.values(ZONAS)) expect(z.techo).toBeLessThan(z.muro + .001);
  });
  it('lecturas puntuales', () => { expect(LUGARES.find(l => l.comuna == 'Villarrica')!.zona).toBe('F'); expect(maxVent('F', 'S', 2.8)).toBe(28); expect(maxVent('G', 'S', 5.8)).toBe(0); expect(maxVent('A', 'N', 7)).toBe(0); expect(clima('I', 'Palena')).toEqual([-5.6, 86]) });
});
describe('sol, aire y casas', () => {
  it('sol al mediodía hacia el norte y altura exacta', () => { const s = sol(-39.3, DIAS.invierno, 12); expect(s.alt).toBeCloseTo(90 - 39.3 - 23.45, 1); expect(Math.min(s.az, 360 - s.az)).toBeLessThan(.01); expect(sol(-39.3, 172, 9).az).toBeLessThan(90); expect(largoDia(-39.3, 172)).toBeLessThan(9.6); expect(largoDia(0, 100)).toBeCloseTo(12, 6) });
  it('en invierno el norte recibe más que el sur, y oriente igual que poniente', () => { const r = (a: number) => radiacion(-39.3, DIAS.invierno, a, 90).E; expect(r(0)).toBeGreaterThan(4 * r(180)); expect(r(90)).toBeCloseTo(r(270), 6); expect(radiacion(-39.3, 172, 180, 90).horas).toBe(0) });
  it('ventilación de la planilla MINVU y humedad', () => { const v = ventilacion(3, 1, 0); expect(v.entra).toBe(14); expect(v.sale * 3.6).toBeCloseTo(36); expect(humedad(200, 200, 3.8, 94).hr).toBeLessThan(humedad(200, 60, 3.8, 94).hr); expect(humedad(0, 50, 19, 60).hr).toBeCloseTo(60, 6) });
  it('casas importadas conservan áreas', () => {
    const d = casaDomo(DEF), a = casaA({ nombre: 'x', W: 6, H: 5.2, L: 8, hl: 2.4, La: 4, dist: 'dorm', vanos: [{ c: 'F', t: 'puerta', w: 1.8, h: 2.1 }], clar: [] }), m = manual(8, 6, 2.5, [3, 3, 2, 1]);
    expect(d.sup.reduce((s, x) => s + x.area, 0)).toBeGreaterThan(60); expect(a.sup[0].vid).toBeCloseTo(3.78); expect(a.sup[1].inc).toBeCloseTo(60, 0); expect(m.sup.reduce((s, x) => s + x.area, 0)).toBeCloseTo(70 + 48);
    const q = casaC({ nombre: 'c', tipoPil: 'concreto', mods: [{ t: '20', x: 0, y: 0, r: 0, n: 0, rec: [{ k: 'dorm' }] }, { t: '20', x: 2.438, y: 0, r: 0, n: 0, rec: [] }], vanos: [{ m: 1, c: 'D', t: 'ventana', w: 1, h: 1 }] });
    expect(q.sup.find(s => s.az == 270)!.vid).toBe(1); expect(q.sup.filter(s => s.t == 'muro').reduce((s, x) => s + x.area, 0)).toBeCloseTo(2.591 * 2 * (6.058 + 4.876), 1);
  });
});
