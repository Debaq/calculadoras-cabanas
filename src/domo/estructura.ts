import { Malla, V3, punto, resta } from './geometria';
/** Reticulado 3D con nudos articulados y base fija. Fuerzas en kN, largos en m. */
export function resuelve(m: Malla, casos: Float64Array[]): { N: Float64Array; reac: V3[] }[] {
  const gl = new Int32Array(m.nodos.length).fill(-1); let n = 0; m.nodos.forEach((q, i) => { if (!q.base) { gl[i] = n; n += 3 } });
  const K = new Float64Array(n * n), dir = m.barras.map(b => resta(m.nodos[b.b].p, m.nodos[b.a].p).map(x => x / b.l) as V3);
  // todas las barras tienen la misma sección: EA se simplifica y no cambia las fuerzas
  m.barras.forEach((b, k) => {
    const d = dir[k], s = 1 / b.l, A = gl[b.a], B = gl[b.b];
    for (let i = 0; i < 3; i++)for (let j = 0; j < 3; j++) {
      const x = s * d[i] * d[j];
      if (A >= 0) K[(A + i) * n + A + j] += x; if (B >= 0) K[(B + i) * n + B + j] += x;
      if (A >= 0 && B >= 0) { K[(A + i) * n + B + j] -= x; K[(B + i) * n + A + j] -= x }
    }
  });
  for (let j = 0; j < n; j++) { // Cholesky
    let s = K[j * n + j]; for (let k = 0; k < j; k++)s -= K[j * n + k] ** 2;
    if (s < 1e-10) throw new Error('Estructura inestable'); const p = K[j * n + j] = Math.sqrt(s);
    for (let i = j + 1; i < n; i++) { let t = K[i * n + j]; for (let k = 0; k < j; k++)t -= K[i * n + k] * K[j * n + k]; K[i * n + j] = t / p }
  }
  return casos.map(F => {
    const u = new Float64Array(n); m.nodos.forEach((_, i) => { if (gl[i] >= 0) for (let x = 0; x < 3; x++)u[gl[i] + x] = F[3 * i + x] });
    for (let i = 0; i < n; i++) { let s = u[i]; for (let k = 0; k < i; k++)s -= K[i * n + k] * u[k]; u[i] = s / K[i * n + i] }
    for (let i = n - 1; i >= 0; i--) { let s = u[i]; for (let k = i + 1; k < n; k++)s -= K[k * n + i] * u[k]; u[i] = s / K[i * n + i] }
    const N = new Float64Array(m.barras.length), reac = m.nodos.map((_, i) => [-F[3 * i], -F[3 * i + 1], -F[3 * i + 2]] as V3);
    m.barras.forEach((b, k) => {
      const at = (i: number): V3 => gl[i] < 0 ? [0, 0, 0] : [u[gl[i]], u[gl[i] + 1], u[gl[i] + 2]];
      N[k] = punto(resta(at(b.b), at(b.a)), dir[k]) / b.l; // tracción positiva
      for (let x = 0; x < 3; x++) { reac[b.a][x] -= N[k] * dir[k][x]; reac[b.b][x] += N[k] * dir[k][x] }
    });
    return { N, reac };
  });
}

export interface Seccion { tubo: boolean; d: number; e: number; b: number; h: number; Fy: number; E: number; fb: number; fc: number; arriostra: boolean }
/** Uso de una barra: compresión con pandeo o tracción, más flexión local por la cubierta. L en m, N en kN, M en kN·m. */
export function usoBarra(s: Seccion, L: number, N: number, M: number): number {
  if (s.tubo) {
    const di = s.d - 2 * s.e, A = Math.PI / 4 * (s.d ** 2 - di ** 2), I = Math.PI / 64 * (s.d ** 4 - di ** 4), r = Math.sqrt(I / A), W = I / (s.d / 2);
    const Fe = Math.PI ** 2 * s.E / (L * 1000 / r) ** 2, Fcr = s.Fy / Fe <= 2.25 ? .658 ** (s.Fy / Fe) * s.Fy : .877 * Fe;
    const n = Math.abs(N) * 1000 / ((N < 0 ? Fcr : s.Fy) * A / 1.67), mo = M * 1e6 / (s.Fy * W / 1.67);
    return n >= .2 ? n + 8 / 9 * mo : n / 2 + mo;
  }
  const A = s.b * s.h, fb = M * 1e6 / (s.b * s.h ** 2 / 6), fa = Math.abs(N) * 1000 / A;
  if (N >= 0) return fa / (.6 * s.fb) + fb / s.fb;
  const Em = .37 * s.E, FcE = (d: number) => .822 * Em / (L * 1000 / d) ** 2, Fe = FcE(s.arriostra ? s.h : Math.min(s.b, s.h)), q = (1 + Fe / s.fc) / 1.6, Cp = q - Math.sqrt(q * q - Fe / s.fc / .8), ampl = 1 - fa / FcE(s.h);
  if (ampl <= 0) return Math.max(1.01, fa / FcE(s.h), fa / (s.fc * Cp));
  return Math.max(fa / (s.fc * Cp), (fa / (s.fc * Cp)) ** 2 + fb / (s.fb * ampl));
}
