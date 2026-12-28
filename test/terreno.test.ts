import { beforeEach, expect, it, vi } from 'vitest';
import { altoArb, cuesta, describe, hayLugar, ponTerreno, terreno } from '../src/comun/terreno';
import { comunaDe, cumple, escrita } from '../src/comun/comuna';
import { deGrad, ladea } from '../src/lugar/calculo';
import { arma, clima, elClima } from '../src/comun/clima';
import { parecido } from '../src/calor/climas';
import { termica } from '../src/confort/termica';
import { manual } from '../src/confort/casas';
import { sano as sanoCa } from '../src/calor/datos';
import { sano as sanoHu } from '../src/huerta/datos';
import { LUGARES } from '../src/confort/norma';
let M: Map<string, string>; beforeEach(() => { M = new Map(); vi.stubGlobal('localStorage', { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => { M.set(k, v) }, removeItem: (k: string) => { M.delete(k) } }) });
const pon = (k: string, v: unknown) => M.set(k, JSON.stringify(v)), S = (k: string) => JSON.parse(M.get(k)!).S;
const n = 1826, dia = { temperature_2m_mean: Array(n).fill(10), temperature_2m_min: Array(n).fill(-1), shortwave_radiation_sum: Array(n).fill(12), precipitation_sum: Array(n).fill(4), et0_fao_evapotranspiration: Array(n).fill(2) }, C = { n: 'Castro', lat: -42.48, lon: -73.76, ...arma(dia, 2021) };
it('las casas siguen al terreno, salvo lo puesto a mano', () => {
  pon('cabana', { S: { nieve: .5, viento: .7, suelo: 'nose', zsis: '3' }, P: { x: 1 } }); pon('domo', { S: { nieve: 2, viento: .7 } }); expect(ponTerreno({ nieve: 1.5 })).toBe(1); expect(S('cabana')).toEqual({ nieve: 1.5, viento: .7, suelo: 'nose', zsis: '3' }); expect(JSON.parse(M.get('cabana')!).P).toEqual({ x: 1 }); expect(S('domo').nieve).toBe(2);
  expect(ponTerreno({ viento: 1 })).toBe(2); expect(ponTerreno({ lat: -42, lugar: 'Castro' })).toBe(0); expect(terreno()).toMatchObject({ nieve: 1.5, viento: 1, lugar: 'Castro', arboles: 'no', agua: false });
});
it('sin lugar, con comuna o con punto; lo dañado no entra', () => { expect(hayLugar()).toBe(false); pon('terreno', { nieve: 1 }); expect(hayLugar()).toBe(false); pon('terreno', { lon: -72 }); expect(hayLugar()).toBe(true); pon('elige', { ter: 'agua', acc: 'pie' }); expect(terreno()).toMatchObject({ agua: true, acc: 'pie' }); pon('terreno', { lon: 'x', ter: 'constructor', suelo: 'toString', alt: 1e9 }); expect(terreno()).toMatchObject({ lon: null, alt: null, pend: null, agua: false, suelo: 'nose' }) });
it('comuna por nombre, altura y longitud', () => {
  expect(comunaDe(['Castro'], 40, -73.8)!.zona).toBe('G'); expect(comunaDe(['x', 'Coyhaique'], 300, -72)!.comuna).toBe('Coihaique'); expect(comunaDe(['Mendoza'], 700, -68)).toBeNull(); expect(comunaDe(['Arica'], 50, -70.3)!.zona).toBe('A'); expect(comunaDe(['Arica'], 2000, -69.9)!.zona).toBe('B'); expect(comunaDe(['arica'], 3500, -69.6)!.zona).toBe('H'); expect(comunaDe(['La Serena'], 30, -71.25)!.zona).toBe('C'); expect(comunaDe(['La Serena'], 500, -70.9)!.zona).toBe('B');
  expect(cumple("≤ 70° 44' < 3.000 m", 500, -70.5)).toBe(true); expect(cumple("≤ 70° 44' < 3.000 m", 500, -70.8)).toBe(false); expect(cumple("≤ 70° 44' < 3.000 m", 3200, -70.5)).toBe(false); expect(escrita('  pucon', null, null)!.comuna).toBe('Pucón'); expect(escrita('zzz', null, null)).toBeNull();
});
// Camiña parte en 1.100 m en la tabla oficial
it('en cada comuna con franjas, cualquier punto cae en una', () => { const no: string[] = []; for (const c of new Set(LUGARES.filter(l => l.lim).map(l => l.comuna))) { const l = LUGARES.filter(x => x.comuna == c); if (l.length < 2 || c == 'Camiña') continue; for (const a of [10, 1050, 1500, 2500, 3500]) for (const o of [-70.1, -70.9, -71.5, -73.5]) if (!l.some(x => cumple(x.lim, a, o))) no.push(`${c} ${a} ${o}`) } expect(no).toEqual([]) });
it('un clima para todas las páginas', () => {
  expect(C.T).toEqual(Array(12).fill(10)); expect(C.H[0]).toBeCloseTo(3.33, 2); expect(C.hel[0]).toBeCloseTo(31, 0); expect(() => arma({ ...dia, temperature_2m_mean: [] }, 2021)).toThrow();
  const viejo = { n: 'Pucón', lat: -39.28, ano: 2020, T: Array(12).fill(5), H: Array(12).fill(1) }; pon('calor', { clima: viejo }); expect(sanoCa({ clima: viejo }).clima!.n).toBe('Pucón'); pon('terreno', { lugar: 'Castro', zona: 'G', lat: -42.48, lon: -73.76, nieve: 1 }); expect(clima()).toBeNull(); expect(elClima(viejo)).toBeNull(); expect(sanoCa({ clima: viejo }).clima).toBeNull();
  pon('clima', C); expect(sanoCa(null).clima).toMatchObject({ n: 'Castro', ano: 2021 }); expect(sanoHu({ hace: {}, nieve: 3, lugar: 'Otra' })).toMatchObject({ lugar: 'Castro', nieve: 1, zona: 'castro', clima: { n: 'Castro' } }); pon('clima', { ...C, ll: [1] }); expect(clima()).toBeNull();
});
it('el lugar de Mi terreno manda sobre el de Clima y confort', () => { const K = manual(8, 6, 2.5, [3, 3, 2, 1]); pon('confort', { casa: 'D', zona: 'F', lugar: 'Villarrica', lat: -39.3 }); expect(termica('M', K)).toMatchObject({ lugar: 'Villarrica', lat: -39.3 }); pon('terreno', { lugar: 'Punta Arenas', zona: 'I', lat: -53.2 }); expect(termica('M', K)).toMatchObject({ lugar: 'Punta Arenas', lat: -53.2, Te: -1.6 }) });
it('la huerta parte sin nada elegido', () => { expect(Object.values(sanoHu(null).hace).some(Boolean)).toBe(false); expect(sanoHu({ hace: { gal: true } }).hace.gal).toBe(true) });
it('sin clima bajado se usa el de latitud más parecida', () => { expect(parecido(-53).n).toBe('Punta Arenas'); expect(parecido(-39.3).n).toBe('Pucón'); const e = parecido(42.5); expect(e.n).toBe('Castro'); expect(e.T[0]).toBeLessThan(e.T[6]) });

it('lo elegido en la lista antigua se conserva', () => {
  pon('terreno', { lugar: 'Pucón', ter: 'cerro' }); expect(terreno()).toMatchObject({ pend: 15, pd: '', arboles: 'no', agua: false }); pon('terreno', { lugar: 'Pucón', ter: 'bosque' }); expect(terreno()).toMatchObject({ pend: null, arboles: 'todo', alto: 0 });
  pon('sitio', { arb: 12 }); pon('terreno', { lugar: 'Pucón', ter: 'plano' }); expect(terreno()).toMatchObject({ arboles: 'borde', alto: 12 }); ponTerreno({ arboles: 'no' }); expect(terreno()!.arboles).toBe('no'); expect(altoArb()).toBe(0); expect(JSON.parse(M.get('terreno')!).ter).toBeUndefined();
});
it('pendiente, árboles y agua se dan juntos', () => {
  const g = ladea((x, y) => 50 + .1 * x - .2 * y, [7, 9]); expect(g[0]).toBeCloseTo(.1, 9); expect(g[1]).toBeCloseTo(-.2, 9);
  expect(deGrad([0, .1])).toEqual([10, 180]); expect(deGrad([-.2, 0])).toEqual([20, 90]); expect(cuesta(null)).toBe('Pendiente sin medir'); expect(cuesta(1, 90)).toBe('Casi plano, 1 %'); expect(cuesta(12, 350)).toBe('Pendiente suave, 12 %, baja al norte');
  expect(describe({ pend: 20, baja: 90, arboles: 'todo', agua: true })).toBe('En pendiente, 20 %, baja al este. Con árboles grandes. Orilla o zona que se inunda'); pon('terreno', { arboles: 'constructor', pend: 'x', baja: 9, otras: 5, agua: 'si', pd: 'toString' }); expect(terreno()).toMatchObject({ arboles: 'no', pend: null, baja: null, otras: '5', agua: false, pd: '' });
});
