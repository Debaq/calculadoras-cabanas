import { expect, it } from 'vitest';
import { caja, dentroDe, esquinas } from '../src/comun/muebles';
import * as R from '../src/recta/modelo';
import * as Y from '../src/yurta/modelo';
import { muebles as mR } from '../src/recta/muebles';
import { muebles as mY } from '../src/yurta/muebles';
import { CASAS9 } from '../src/elige/casas';
const corta = (a: any, b: any) => a.x0 < b.x1 - .001 && b.x0 < a.x1 - .001 && a.y0 < b.y1 - .001 && b.y0 < a.y1 - .001;
it.each((['R', 'T', 'B', 'P', 'K'] as const).flatMap(k => CASAS9[k].mods.map((m: any) => [k + ' ' + m.id, m.s] as const)))('%s: muebles adentro, sin chocar ni tapar puertas', (t, s) => {
  const S = R.completa(s as any), M = R.modelo(S), l = mR(S, M), w = M.W / 2 - M.em; if (M.aPiso > 6) expect(l.some(m => m.t == 'meson'), t).toBe(true); expect(l.some(m => m.t == 'cama'), t).toBe(true); if (S.dist != 'libre') expect(l.some(m => m.t == 'inodoro'), t).toBe(true);
  l.forEach((m, i) => { const c = caja(m); expect(dentroDe(c, { x0: -w, x1: w, y0: M.em, y1: M.L - M.em }), t + m.t).toBe(true); l.slice(i + 1).forEach(n => { if (m.z == n.z) expect(corta(c, caja(n)), `${t} ${m.t} y ${n.t}`).toBe(false) }); if (!m.z) M.tab.forEach(b => expect(corta(c, { x0: b.x0 - .04, x1: b.x1 + .04, y0: b.y0 - .04, y1: b.y1 + .04 }), `${t} ${m.t} y tabique`).toBe(false)); S.vanos.filter(v => v.t == 'puerta' && v.c == 'F').forEach(v => { if (!m.z) expect(corta(c, { x0: v.x - v.w / 2 - M.W / 2, x1: v.x + v.w / 2 - M.W / 2, y0: 0, y1: M.em + .8 }), `${t} ${m.t} y puerta`).toBe(false) }) });
});
it.each(Y.MODELOS.map(m => [m.id, m.s] as const))('yurta %s: muebles bajo la lona', (t, s) => { const S = Y.completa(s), M = Y.modelo(S), l = mY(S, M); expect(l.map(m => m.t)).toContain('cama'); expect(l.map(m => m.t)).toContain('meson'); l.forEach(m => esquinas(m).forEach(p => expect(Math.abs(p[0]) < S.pw / 2 && p[1] < -M.R + .85, t + m.t).toBe(false))); l.forEach((m, i) => { const q = esquinas(m); q.forEach(p => { expect(Math.hypot(...p), t + m.t).toBeLessThanOrEqual(M.R) }); l.slice(i + 1).forEach(n => { const r = esquinas(n); for (const [a, b] of [[q, r], [r, q]]) for (const p of a) { let den = true; for (let k = 0; k < 4; k++) { const u = b[k], v = b[(k + 1) % 4], c = [(b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2], g = (x: number[]) => (v[0] - u[0]) * (x[1] - u[1]) - (v[1] - u[1]) * (x[0] - u[0]); if (g(p) * g(c) <= 1e-6) den = false } expect(den, `${t} ${m.t} y ${n.t}`).toBe(false) } }) }) });
