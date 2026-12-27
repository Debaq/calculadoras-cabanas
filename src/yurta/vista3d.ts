import { f } from '../comun/util';
import { Cara, Cota3, V3, pinta } from '../comun/tres';
import { caras } from '../comun/muebles';
import { carasTab } from '../comun/redonda';
import { TUBO, calorEn, tubos } from '../comun/calor3d';
import { muebles } from './muebles';
import { ESP, Estado, Modelo, VEN, VUELO, pol } from './modelo';
type RGB = [number, number, number];
export const camara = { yaw: -.5, pitch: .26 };
const MAD: RGB = [226, 190, 124], OSC: RGB = [186, 144, 82], CON: RGB = [178, 182, 194], REJA: RGB = [196, 142, 84], LONA: RGB = [238, 234, 222], N = 48;
/** `modo`: `terminada`, `estructura`, `dentro` o la etapa de la guía. */
export function escena(S: Estado, M: Modelo, modo: string | number): Cara[] {
  if (modo === 9) modo = 'dentro'; const out: Cara[] = [], num = typeof modo == 'number', et = num ? modo as number : 99, { R, r0, zt, zAro } = M, fin = modo == 'terminada', dentro = modo == 'dentro', tela = fin || num && et >= 7;
  const cara = (p: V3[], col: RGB, ni: number, hacia: V3, x: object = {}) => { const u = [0, 1, 2].map(i => p[1][i] - p[0][i]), v = [0, 1, 2].map(i => p[2][i] - p[0][i]); let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const k = Math.hypot(...n) || 1; n = [n[0] / k, n[1] / k, n[2] / k]; if (n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0) { p = [...p].reverse(); n = [-n[0], -n[1], -n[2]] } out.push({ p, col, n, ni, ...x }) };
  const caja = (x: number, y: number, d: number, z0: number, z1: number, col: RGB, ni: number) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (s: number, z: number): V3 => [x + a * d + b * d * s, y + b * d + a * d * s, z]; cara([q(-1, z0), q(1, z0), q(1, z1), q(-1, z1)], col, ni, [a, b, 0]) } };
  const banda = (ra: number, za: number, rb: number, zb: number, col: RGB, ni: number, x: object = {}, dentroF = false, sal: (a: number) => boolean = () => false) => { const s = dentroF ? -1 : 1; for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, m = (a + b) / 2; if (sal(m)) continue; cara([pol(ra, a, za), pol(ra, b, za), pol(rb, b, zb), pol(rb, a, zb)].filter((q, k, l) => !k || Math.hypot(q[0] - l[k - 1][0], q[1] - l[k - 1][1], q[2] - l[k - 1][2]) > 1e-6), col, ni, [s * Math.sin(m), -s * Math.cos(m), ra != rb ? s * .6 : 0], { fino: true, ...x }) } };
  const linea = (a: V3, b: V3, col: RGB, w: number, ni: number, x: object = {}) => out.push({ a, b, col, w, ni, ...x } as Cara);
  /* pilotes y plataforma */
  const d = Math.max(.07, M.Pz.d / 2), zM = -ESP - M.hj - M.hMa; M.pil.forEach(p => caja(p.x, p.y, d, -zt - M.lad.baja(p.x, p.y), zM, S.tipoPil == 'madera' ? [158, 124, 78] : CON, 0));
  M.palos.forEach(p => { if (p.et == 2 && et >= 2) linea(p.p0, p.p1, OSC, .14, .1); if (p.et == 3 && et == 3) linea(p.p0, p.p1, MAD, .05, .5) });
  if (et > 3) { banda(M.Rp, -ESP - M.hj, M.Rp, 0, OSC, .5); cara(Array.from({ length: N }, (_, i) => pol(M.Rp, i / N * 2 * Math.PI, 0)), dentro ? [222, 196, 150] : MAD, .6, [0, 0, 1]) }
  const pat = (a: number): [number, number] => [Math.sin(a), -Math.cos(a)], fu = (a: number) => ({ fuera: pat(a) });
  /* reja, cabios y corona */
  const ver = modo == 'estructura' || num && et >= 4 && !tela || dentro;
  if (ver && et >= 4) {
    const lib = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > M.aP, T = 6;
    for (let i = 0; i < M.n; i++) for (const s of [1, -1]) for (let k = 0; k < T; k++) { const a0 = (i + .5) * M.a1 + s * M.giro * k / T, a1 = (i + .5) * M.a1 + s * M.giro * (k + 1) / T; if (lib(a0) && lib(a1) && (!dentro || Math.cos(a0) < .2)) linea(pol(R, a0, S.hm * k / T), pol(R, a1, S.hm * (k + 1) / T), REJA, .03, 1.2, dentro ? {} : fu(a0)) }
    M.palos.filter(p => p.et == 4).forEach(p => { const a = Math.atan2(p.p0[0], -p.p0[1]); if (!dentro || Math.cos(a) < .2) linea(p.p0, p.p1, OSC, .07, 1.3, dentro ? {} : fu(a)) });
  }
  if (S.col && !tela && et >= 5) M.palos.filter(p => p.et == 5).forEach(p => linea(p.p0, p.p1, OSC, .1, 1.4));
  if (modo == 'estructura' || num && et >= 5 && !tela) { banda(r0, zAro - .06, r0, zAro + S.hAro / 1000 - .06, [206, 160, 98], 2.4); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; linea(pol(r0, a, zAro + S.hAro / 1000), pol(-r0, a, zAro + S.hAro / 1000), OSC, .035, 2.5) } }
  if (modo == 'estructura' || num && et == 6) { M.palos.filter(p => p.et == 6).forEach(p => linea(p.p0, p.p1, MAD, .06, 2.2)); for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; linea(pol(R, a, S.hm), pol(R, a + 2 * Math.PI / N, S.hm), [90, 98, 118], .02, 2.1) } }
  if (dentro) { banda(R, 0, R, S.hm, S.forr == 'estera' ? [214, 192, 128] : [240, 232, 216], .9, {}, true); { const s = calorEn('Y').losa; if (s) tubos({ x0: -R, x1: R, y0: -R, y1: R }, s, .01, R).forEach(t => linea(t.a, t.b, TUBO, .02, .62)) } caras(muebles(S, M)).forEach(q => cara(q.p, q.col, 1.6, q.n, { fino: true })); carasTab(M.dis).forEach(q => cara(q.p, q.col, 1.6, q.n, { fino: true, ...(q.enc ? { enc: q.enc } : {}) })) }
  /* lona */
  const aber = (a: number, w: number, z0: number, z1: number, col: RGB, ni: number, dr = .02, x: object = {}) => { const q = (s: number, z: number) => pol(R + dr, a + s * w / 2 / R, z); cara([q(-1, z0), q(0, z0), q(1, z0), q(1, z1), q(0, z1), q(-1, z1)], col, ni, pol(1, a, 0), { fino: true, ...x }) };
  if (tela) {
    banda(R + .01, -.05, R + .01, S.hm, S.cub == 'cuero' ? [168, 116, 72] : LONA, 2, {}); banda(R + VUELO * M.cos, S.hm - VUELO * M.sin, r0, zAro + .03, S.cub == 'cuero' ? [150, 100, 62] : [226, 220, 204], 3, {}); banda(r0 + .04, zAro + .03, r0 + .04, zAro + .16, [186, 150, 100], 3.1, {}); for (let i = 0; i < N; i++) cara([pol(r0 + .04, i / N * 2 * Math.PI, zAro + .16), pol(r0 + .04, (i + 1) / N * 2 * Math.PI, zAro + .16), [0, 0, zAro + .16 + r0 * .4]], [188, 214, 224], 3.2, [...pat((i + .5) / N * 2 * Math.PI), 1] as V3, { fino: true });
    aber(0, S.pw + .12, 0, S.ph + .06, [206, 170, 110], 2.2, .02); aber(0, S.pw, 0, S.ph, [150, 98, 56], 2.21, .03); if (!num || et >= 8) M.ven.forEach(a => { aber(a, VEN.w + .1, VEN.z - .05, VEN.z + VEN.h + .05, [244, 238, 226], 2.2, .02); aber(a, VEN.w, VEN.z, VEN.z + VEN.h, [128, 182, 208], 2.21, .03) });
  }
  return out;
}
export function dibuja(cv: HTMLCanvasElement, S: Estado, M: Modelo, caras: Cara[], conCotas: boolean) {
  const { yaw } = camara, { zt, H } = M, r = M.Rp, giro = (a: number, x: number, z: number): V3 => { const c = Math.cos(-yaw), s = Math.sin(-yaw); return [a * c - x * s, a * s + x * c, z] }, an = (r: number, z = -zt) => Array.from({ length: N }, (_, i) => pol(r, i / N * 2 * Math.PI, z));
  const baja = (l: V3[]) => l.map(([x, y, z]): V3 => [x, y, z - M.lad.baja(x, y)]), cot: Cota3[] = conCotas ? [{ a: giro(-S.D / 2, -r - .5, -zt), b: giro(S.D / 2, -r - .5, -zt), t: `Ø ${f(S.D)}`, ref: [[giro(-S.D / 2, 0, -zt), giro(-S.D / 2, -r - .5, -zt)], [giro(S.D / 2, 0, -zt), giro(S.D / 2, -r - .5, -zt)]] }, { a: giro(-r - .5, 0, 0), b: giro(-r - .5, 0, H), t: f(H), ref: [[giro(0, 0, H), giro(-r - .5, 0, H)]] }, { a: giro(r + .5, 0, 0), b: giro(r + .5, 0, S.hm), t: f(S.hm) }] : [];
  pinta(cv, caras, camara, { cen: [0, 0, (H - zt) / 2], D: Math.hypot(r, H) * 4, pts: [...baja(an(r + .2)), ...an(M.r0, H)], sombra: baja(an(r + .4)), piso: '#d3d6e2', cot, margen: conCotas ? [26, 12] : [10, 12], luz: [.74, .32], borde: 'rgba(37,41,74,.32)', bordeFino: 'rgba(37,41,74,.12)', grueso: .7, radio: M.R });
}
