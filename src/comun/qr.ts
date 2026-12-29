/** Código QR en modo de bytes, corrección baja, versiones 1 a 40 (ISO/IEC 18004). Sin DOM. */
const ECC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], BLO = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
const crudos = (v: number) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36 } return r };
const caben = (v: number) => Math.floor(crudos(v) / 8) - ECC[v - 1] * BLO[v - 1];
const mul = (x: number, y: number) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x } return z };
function resto(d: number[], n: number) {
  const g = Array(n).fill(0); g[n - 1] = 1; let r = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = mul(g[j], r); if (j + 1 < n) g[j] ^= g[j + 1] } r = mul(r, 2) }
  const o: number[] = Array(n).fill(0); for (const b of d) { const k = b ^ o.shift()!; o.push(0); g.forEach((c, i) => { o[i] ^= mul(c, k) }) } return o;
}
const MASC: ((x: number, y: number) => boolean)[] = [(x, y) => (x + y) % 2 == 0, (_, y) => y % 2 == 0, x => x % 3 == 0, (x, y) => (x + y) % 3 == 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 == 0, (x, y) => x * y % 2 + x * y % 3 == 0, (x, y) => (x * y % 2 + x * y % 3) % 2 == 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 == 0];
/** Matriz de módulos, o nada si no cabe. `v`: tamaño mínimo, de 1 a 40. */
export function qr(t: string | Uint8Array, v = 1): boolean[][] | null {
  const by = [...(typeof t == 'string' ? new TextEncoder().encode(t) : t)]; while (v <= 40 && 4 + (v < 10 ? 8 : 16) + by.length * 8 > caben(v) * 8) v++; if (v > 40) return null;
  const bits: number[] = [], pon = (x: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1) }, cap = caben(v) * 8; pon(4, 4); pon(by.length, v < 10 ? 8 : 16); by.forEach(b => pon(b, 8)); pon(0, Math.min(4, cap - bits.length)); pon(0, (8 - bits.length % 8) % 8); for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) pon(p, 8);
  const dat: number[] = []; for (let i = 0; i < bits.length; i += 8) dat.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  const nb = BLO[v - 1], e = ECC[v - 1], tot = Math.floor(crudos(v) / 8), cortos = nb - tot % nb, lc = Math.floor(tot / nb), bl: number[][] = []; for (let i = 0, k = 0; i < nb; i++) { const d = dat.slice(k, k + lc - e + (i < cortos ? 0 : 1)); k += d.length; const r = resto(d, e); if (i < cortos) d.push(-1); bl.push([...d, ...r]) }
  const cod: number[] = []; for (let i = 0; i < bl[0].length; i++) bl.forEach(b => { if (b[i] >= 0) cod.push(b[i]) });
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array<boolean>(n).fill(false)), fijo = Array.from({ length: n }, () => Array<boolean>(n).fill(false)), set = (x: number, y: number, k: boolean) => { m[y][x] = k; fijo[y][x] = true };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 == 0); set(i, 6, i % 2 == 0) }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d != 2 && d != 4) }
  const na = v == 1 ? 0 : Math.floor(v / 7) + 2, paso = v == 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, al = na ? [6, ...Array.from({ length: na - 1 }, (_, i) => n - 7 - (na - 2 - i) * paso)] : [];
  al.forEach((x, i) => al.forEach((y, j) => { if (!(i == 0 && j == 0 || i == 0 && j == na - 1 || i == na - 1 && j == 0)) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) != 1) }));
  const formato = (k: number) => { const d = 1 << 3 | k; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (d << 10 | r) ^ 0x5412, q = (i: number) => (b >>> i & 1) == 1; for (let i = 0; i <= 5; i++) set(8, i, q(i)); set(8, 7, q(6)); set(8, 8, q(7)); set(7, 8, q(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, q(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, q(i)); set(8, n - 8, true) };
  formato(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = v << 12 | r; for (let i = 0; i < 18; i++) { const k = (b >>> i & 1) == 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, k); set(c, a, k) } }
  let i = 0; for (let d = n - 1; d >= 1; d -= 2) { if (d == 6) d = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = d - j, y = (d + 1 & 2) == 0 ? n - 1 - k : k; if (!fijo[y][x] && i < cod.length * 8) { m[y][x] = (cod[i >>> 3] >>> (7 - (i & 7)) & 1) == 1; i++ } } }
  const cambia = (k: number) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fijo[y][x] && MASC[k](x, y)) m[y][x] = !m[y][x] };
  // la máscara con menos zonas parejas se lee mejor
  const pena = () => { let p = 0, neg = 0; for (const g of [(a: number, b: number) => m[a][b], (a: number, b: number) => m[b][a]]) for (let a = 0; a < n; a++) { let r = 1; for (let b = 1; b <= n; b++) if (b < n && g(a, b) == g(a, b - 1)) r++; else { if (r >= 5) p += r - 2; r = 1 } } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) neg++; if (x && y && m[y][x] == m[y - 1][x] && m[y][x] == m[y][x - 1] && m[y][x] == m[y - 1][x - 1]) p += 3 } return p + Math.floor(Math.abs(neg * 20 / n / n - 10)) * 10 };
  let mej = 0, min = Infinity; for (let k = 0; k < 8; k++) { cambia(k); formato(k); const p = pena(); if (p < min) { min = p; mej = k } cambia(k) } cambia(mej); formato(mej); return m;
}
export const qrSVG = (t: string) => { const m = qr(t); if (!m) return ''; const n = m.length + 8; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Código QR del enlace"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${m.map((f, y) => f.map((k, x) => k ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>` };
