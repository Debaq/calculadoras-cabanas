import { expect, it } from 'vitest';
import { MODELOS, Estado, OGUC, completa, corrige, materiales, modelo } from '../src/escala/modelo';
const S = (x: Partial<Estado>) => completa(x);
it.each(MODELOS)('modelo $id', m => {
  const s = S(m.s), M = modelo(s); if ((globalThis as any).process.env.VER) console.log(m.id, M.nC, M.c.toFixed(3), M.blondel.toFixed(3), 'garg', M.garg.toFixed(3), M.rev.map(r => r.id + ' ' + (r.u * 100).toFixed(0)).join(' '), '|', M.lat.rev.map(r => r.nom.slice(0, 14) + ' ' + (r.u * 100).toFixed(0)).join(' '), '| kg', M.res.casa | 0, 'suelo', M.res.u?.toFixed(2), 'pernos', M.nPer, M.sPer);
  expect(M.av.map(a => a.t)).toEqual([]); const mt = materiales(s, M).flatMap(g => g.i); expect(new Set(mt.map(i => i.id)).size).toBe(mt.length); mt.forEach(i => { expect(Number.isFinite(i.c)).toBe(true); expect(i.nom + i.det).not.toMatch(/NaN|undefined|Infinity/) });
  expect(Object.values(M.compra).reduce((a, c) => a + c.util, 0)).toBeCloseTo(M.piezas.reduce((a, p) => a + p.l * p.n, 0), 1);
});
it('los tramos suman el desnivel y cada uno empieza donde termina el otro', () => {
  for (const forma of ['recta', 'descanso', 'L']) for (const que of ['esc', 'ambas']) for (const esc of ['F', 'I', 'D']) for (const h of [.5, 1.2, 2.7]) { const s = S({ que, forma, esc, h, lado: 'suelta', nFil: 2, xE: 1.5 }), M = modelo(s); expect(M.tramosE.reduce((a, t) => a + t.n, 0)).toBe(M.nC); expect(M.nC * M.c).toBeCloseTo(h, 9); expect(M.c).toBeLessThanOrEqual(s.cMax + 1e-9); const t = M.tramosE[0]; expect(t.o[2] + t.n * M.c).toBeCloseTo(h, 9); if (M.desc) { expect(M.tramosE[1].n * M.c).toBeCloseTo(M.desc.z, 9); expect(t.o[2]).toBeCloseTo(M.desc.z, 9) } }
});
it('barrido: corregir deja la escalera dentro de la OGUC y la terraza sin piezas cortas', () => {
  for (const que of ['esc', 'int', 'ter', 'ambas']) for (const h of [.5, 1, 2.2, 3]) for (const W of [2.4, 6]) for (const F of [2, 4]) for (const lado of ['casa', 'suelta']) for (const tipoPil of ['madera', 'dado', 'concreto']) for (const cMax of [.15, .22]) { const c = corrige(S({ que, h, W, F, lado, tipoPil, cMax, bar: 'no', huella: .22, xE: 9 })), M = modelo(c), t = `${que} h${h} ${W}x${F} ${lado} ${tipoPil} ${cMax}`; expect(M.av.map(a => a.t), t).toEqual([]); if (M.esc) { expect(M.c).toBeLessThanOrEqual(OGUC.cMax + 1e-9); expect(M.g).toBeGreaterThanOrEqual(OGUC.huella - 1e-9) } }
}, 60000);
it('en pendiente cada poste llega al suelo y la escalera también', () => {
  for (const bajaA of ['F', 'P', 'I', 'D']) for (const esc of ['F', 'I', 'D']) for (const forma of ['recta', 'descanso', 'L']) for (const desn of [.4, 1]) { const s = S({ desn, bajaA, esc, forma, W: 5, F: 4, h: 1, xE: 2 }), M = modelo(s), t = `${bajaA}${esc}${forma}${desn}`, b = M.ldr.baja; if (M.av.some(a => /nunca la alcanza/.test(a.t))) continue;
    M.pil.filter(p => M.xs.includes(p.x) && M.fil.includes(p.y)).forEach(p => expect(p.h - b(p.x, p.y), t).toBeCloseTo(M.zM, 9)); const pie = M.tramosE[M.tramosE.length - 1].o; expect(pie[2], t).toBeCloseTo(-b(pie[0], pie[1]), 9); expect(M.nC * M.c, t).toBeCloseTo(1 - pie[2], 9); expect(M.c, t).toBeLessThanOrEqual(s.cMax + 1e-9); expect(M.tramosE[0].o[2] + M.tramosE[0].n * M.c, t).toBeCloseTo(1, 9); if (M.desc) expect(M.tramosE[1].o[2] + M.tramosE[1].n * M.c, t).toBeCloseTo(M.desc.z, 9) }
});
it('en pendiente la baranda se pide por el lado más alto y corregir la resuelve', () => {
  expect(modelo(S({ h: .7, desn: .5, bar: 'no', que: 'ter' })).av.some(a => /baranda es obligatoria/.test(a.t))).toBe(true); expect(modelo(S({ h: .7, bar: 'no', que: 'ter' })).av.some(a => /baranda/.test(a.t))).toBe(false);
  for (const bajaA of ['F', 'P', 'I', 'D']) for (const desn of [.3, .8]) for (const que of ['ter', 'ambas']) for (const h of [.5, 1.2]) { const M = modelo(corrige(S({ desn, bajaA, que, h, W: 5, F: 4, bar: 'no', tipoPil: 'dado' }))); expect(M.av.map(a => a.t).filter(a => !/Sobre 33 %/.test(a) && !(bajaA == 'P' && /^(Huella|Dos contra)/.test(a))), `${bajaA}${desn}${que}${h}`).toEqual([]) }
});
