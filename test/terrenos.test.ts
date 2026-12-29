import { beforeEach, expect, it, vi } from 'vitest';
import { abre, texto } from '../src/comun/respaldo';
import { agrega, cambia, cierra, expande, lista, nombra, saca } from '../src/comun/terrenos';
import { compara, mezcla, mio, vuelta } from '../src/comun/versiones';
let M: Map<string, string>; const disco = () => { M = new Map(); vi.stubGlobal('localStorage', { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => { M.set(k, v) }, removeItem: (k: string) => { M.delete(k) } }) }; beforeEach(disco);
const pon = (k: string, v: unknown) => M.set(k, JSON.stringify(v)), lee = (k: string) => JSON.parse(M.get(k) ?? 'null'), sit = (n: number) => ({ des: [[0, 0], [n, 0], [n, 10], [0, 10]] }), ter = (lugar: string, viento = .7) => ({ lugar, viento, nieve: .5, suelo: 'nose', qSuelo: 0, zsis: '1', tsis: 'E' });
const uno = () => { pon('terreno', ter('Pucón')); pon('sitio', sit(20)); pon('clima', { ano: 2021 }); pon('cabana', { S: { nombre: 'Mía', viento: .7 } }) };
it('uno solo se guarda como siempre', () => { uno(); expect(lista()).toEqual([{ id: 't1', n: 'Pucón', act: true, f: 'Pucón, 200 m²' }]); const q = mio(), r = cierra(q); expect(r.d.terrenos).toBeUndefined(); expect(r.d.sitio).toEqual(sit(20)) });
it('agregar, cambiar y volver no pierde nada, y la casa sigue al actual', () => {
  uno(); expect(agrega('Parcela 12')).toBe(true); expect([lee('terreno'), lee('sitio'), lee('clima')]).toEqual([null, null, null]); expect(lista().map(x => [x.n, x.act])).toEqual([['Pucón', false], ['Parcela 12', true]]); expect(lee('cabana').S.viento).toBe(.7);
  pon('terreno', ter('Castro', 1.2)); pon('sitio', sit(50)); pon('cabana', { S: { nombre: 'Mía', viento: 1.2 } }); expect(cambia('t1')).toBe(true); expect([lee('terreno').lugar, lee('sitio'), lee('clima'), lee('cabana').S.viento]).toEqual(['Pucón', sit(20), { ano: 2021 }, .7]); expect(cambia(lista()[1].id)).toBe(true); expect([lee('sitio'), lee('clima'), lee('cabana').S.viento]).toEqual([sit(50), null, 1.2]); expect(cambia('nada')).toBe(false);
});
it('nombrar y sacar; lo sacado se recupera y el último no se saca', () => { uno(); expect(saca('t1')).toBe(false); expect(nombra('t1', 'El lago')).toBe(true); expect(lista()[0].n).toBe('El lago'); agrega('Otro'); const o = lista()[1].id; expect(saca('t1')).toBe(true); expect(lista().map(x => x.id)).toEqual([o]); const v = mio().vs[0]; expect(v.d['t:t1'].sitio).toEqual(sit(20)); const r = vuelta(mio(), v.id)!; expect(r.d.terrenos.l.length).toBe(2); expect(r.d.terrenos.l.find((x: any) => x.id == 't1').d.sitio).toEqual(sit(20)) });
it('agregar sin tener ninguno', () => { expect(lista()).toEqual([]); expect(agrega('')).toBe(true); expect(lista().length).toBe(2) });
it('entre equipos se compara cada terreno con el suyo, aunque el actual sea otro', () => {
  const manda = () => { const q = mio(), x = cierra(q), r = abre(texto('2026-12-28', x.d, { m: q.m, t: x.t })); if (typeof r == 'string') throw Error(r); return expande(r) }, guarda = (r: { d: any; borra: string[] }) => { for (const k of r.borra) M.delete(k); for (const k in r.d) pon(k, r.d[k]) };
  uno(); agrega('Parcela 12'); pon('sitio', sit(50)); const p1 = manda(), pc = M; disco(); guarda(mezcla(mio(), p1)); expect(lista().map(x => [x.n, x.act])).toEqual([['Pucón', false], ['Parcela 12', true]]); expect(compara(mio(), p1)).toEqual([]);
  cambia('t1'); pon('sitio', sit(30)); const cel = M; M = pc; pon('sitio', sit(60)); const p2 = manda(); M = cel; const o = lista()[1].id; expect(compara(mio(), p2)).toEqual([{ p: 't:' + o, e: 'viene' }, { p: 't:t1', e: 'mia' }]); guarda(mezcla(mio(), p2)); expect(lee('sitio')).toEqual(sit(30)); expect(lista().map(x => x.act)).toEqual([true, false]); expect(lee('terrenos').l.find((x: any) => x.id == o).d.sitio).toEqual(sit(60));
});
