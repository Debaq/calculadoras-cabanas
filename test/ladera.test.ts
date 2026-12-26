import { describe, expect, test } from 'vitest';
import * as A from '../src/casa-a/modelo.js'; import * as C from '../src/container/modelo.js'; import * as D from '../src/domo/modelo'; import * as R from '../src/recta/modelo'; import * as Y from '../src/yurta/modelo';
import * as EA from '../src/casa-a/estado.js'; import * as EC from '../src/container/estado.js';
import * as PA from '../src/casa-a/planos.js'; import * as PC from '../src/container/planos.js'; import * as PD from '../src/domo/planos'; import * as PR from '../src/recta/planos'; import * as PY from '../src/yurta/planos';
import * as VA from '../src/casa-a/vista3d.js'; import * as VC from '../src/container/vista3d.js'; import * as VD from '../src/domo/vista3d'; import * as VR from '../src/recta/vista3d'; import * as VY from '../src/yurta/vista3d';
import { ladera } from '../src/comun/ladera';

const CASAS: { n: string; X: any; mods: any[]; lam: (S: any, M: any) => any[]; esc: (S: any, M: any) => any[] }[] = [
  { n: 'casa en A', X: A, mods: A.MODELOS, lam: (S, M) => { EA.ponS(S); EA.ponM(M); return PA.laminas() as any[] }, esc: (S, M) => { EA.ponS(S); EA.ponM(M); return VA.arma3D('cubierta') } },
  { n: 'container', X: C, mods: (C as any).MODELOS, lam: (S, M) => { EC.ponS(S); EC.ponM(M); return PC.laminas() as any[] }, esc: (S, M) => { EC.ponS(S); EC.ponM(M); return VC.arma3D('fuera') } },
  { n: 'domo', X: D, mods: D.MODELOS.filter(m => (m.s as any).fund != 'losa'), lam: PD.laminas, esc: (S, M) => VD.escena(S, M, 'terminada') },
  { n: 'yurta', X: Y, mods: Y.MODELOS, lam: PY.laminas, esc: (S, M) => VY.escena(S, M, 'terminada') },
  { n: 'árbol', X: R, mods: (R.MODELOS as any).arbol, lam: PR.laminas, esc: (S, M) => VR.escena(S, M, 'terminada') }];
const fondo = (cs: any[]) => Math.min(...cs.flatMap(c => (c.p ?? [c.a, c.b]).map((v: number[]) => v[2])));
const con = (X: any, m: any, o: object) => { const S = X.completa({ ...X.DEF, ...m.s, ...o }); return { S, M: X.modelo(S) } };

test('el terreno baja parejo y cada apoyo llega al suelo', () => {
  const c = { x0: -2, x1: 2, y0: 0, y1: 8 }, p = [{ x: -2, y: 0 }, { x: 2, y: 8 }];
  const la = ladera({ desn: 1.6, bajaA: 'P', hPil: .4 }, c, p);
  expect(la.p.map(q => +q.h.toFixed(3))).toEqual([.4, 2]); expect(la.inclin).toBeCloseTo(.2); expect(la.hProm).toBeCloseTo(1.2);
  expect(ladera({ desn: 1, bajaA: 'D', hPil: .4 }, c, p).baja(2, 3)).toBeCloseTo(1); expect(ladera({ desn: 1, bajaA: 'I', hPil: .4 }, c, p).baja(2, 3)).toBeCloseTo(0);
  expect(la.perfil('F')(0)).toBeCloseTo(0); expect(la.perfil('P')(0)).toBeCloseTo(1.6); expect(la.perfil('I')(-8)).toBeCloseTo(1.6);
  expect(ladera({ desn: 0, bajaA: 'P', hPil: .4 }, c, p).hMax).toBe(.4);
});

describe.each(CASAS)('$n en pendiente', ({ X, mods, lam, esc }) => {
  test('pilotes, dibujos y materiales siguen la ladera', () => {
    for (const m of mods) for (const [bajaA, tipoPil] of [['P', 'concreto'], ['F', 'madera'], ['I', 'prefab'], ['D', 'dado']]) {
      const base = { ...(X == D ? { fund: 'plat' } : {}), tipoPil }, a = con(X, m, base), b = con(X, m, { ...base, desn: 1.2, bajaA }), tag = `${m.id} ${bajaA} ${tipoPil}`;
      if (!b.M.lad.p.length) continue; // colgada solo de árboles
      expect(b.M.lad.hMax, tag).toBeGreaterThan(b.S.hPil); expect(b.M.lad.hMin, tag).toBeGreaterThanOrEqual(b.S.hPil - .001);
      const L = lam(b.S, b.M).map(l => l.d(420)).join(''); expect(L, tag).not.toMatch(/NaN|undefined|Infinity/);
      expect(fondo(esc(a.S, a.M)) - fondo(esc(b.S, b.M)), tag).toBeGreaterThan(.1);
      const txt = JSON.stringify(X.materiales(b.S, b.M)); expect(txt, tag).not.toMatch(/NaN|null/);
      const u = (M: any) => Math.max(...M.lat.rev.filter((r: any) => /^Apoyos/.test(r.nom)).map((r: any) => r.u)); expect(u(b.M), tag).toBeGreaterThanOrEqual(u(a.M) * .92);
    }
  });
  test('el corrector deja la casa cumpliendo', () => {
    for (const m of mods) for (const bajaA of ['P', 'D']) for (const arr of ['si', 'no']) { const r = X.corrige(con(X, m, { ...(X == D ? { fund: 'plat' } : {}), desn: 1, bajaA, arr }).S), S = r.S ?? r, M = X.modelo(S); expect(M.lat.rev.filter((x: any) => x.u > 1.001).map((x: any) => `${m.id} ${bajaA} ${arr} ${x.nom} ${x.u.toFixed(2)}`)).toEqual([]); expect(S.desn).toBe(1) }
  });
  test('avisa cuando la ladera es muy inclinada', () => { const { M } = con(X, mods[0], { ...(X == D ? { fund: 'plat' } : {}), desn: 4, bajaA: 'D' }); expect(JSON.stringify(M.av)).toContain('Sobre 33 %') });
});
