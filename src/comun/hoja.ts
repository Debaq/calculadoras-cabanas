import { esc, f } from './util';
/** Lienzo SVG en metros con textos de tamaño fijo en pantalla. Común a todas las casas. */
export const C = { t: '#25294a', g: '#8d92ab', tz: '#1b57c4', p: '#d6b06a', p2: '#8d6526', v: '#cfe3ee', m: '#eceef5', s: '#cbbf9f' };
type P2 = [number, number]; type Col = string | null | undefined;
export interface TxOp { c?: string; a?: string; r?: number; s?: number; b?: number; dy?: number }
export interface Colores { t: string; tz: string }
export type Hoja = ReturnType<typeof hoja>;
/** `col`: colores de la casa; `cap`: extremos redondos en las líneas, para dibujos de barras. */
export function hoja(x0: number, x1: number, y0: number, y1: number, pad: { l: number; r: number; t: number; b: number }, cw: number, cotas: boolean, col: Colores = C, cap = true) {
  const C = col;
  const px = 11, U = 100, w = (x1 - x0) * U, fs = px * w / (cw - px * (pad.l + pad.r)), u = fs / px, o: string[] = [], q = (n: number) => +(n * U).toFixed(1);
  const dash = (a?: number[]) => a ? ` stroke-dasharray="${a.map(z => +(z * u).toFixed(1)).join(' ')}"` : '', st = (c: Col, sw = 1, da?: number[]) => c === null ? '' : `stroke="${c || C.t}" stroke-width="${+(sw * u).toFixed(2)}"${dash(da)}`, no = (c: Col) => c === C.tz && !cotas;
  const g = {
    u, fs, em: fs / U, o, mt: (px: number) => px * u / U,
    ln(a: number, b: number, c: number, d: number, col?: Col, sw?: number, da?: number[]) { if (!no(col)) o.push(`<line x1="${q(a)}" y1="${q(b)}" x2="${q(c)}" y2="${q(d)}" ${cap ? 'stroke-linecap="round" ' : ''}${st(col, sw, da)}/>`) },
    rc(x: number, y: number, w: number, h: number, fill?: string, col?: Col, sw?: number, da?: number[]) { if (w < 0) { x += w; w = -w } if (h < 0) { y += h; h = -h } o.push(`<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${fill || 'none'}" ${st(col, sw, da)}/>`) },
    pl(p: P2[], fill?: string, col?: Col, sw?: number, da?: number[]) { o.push(`<polygon points="${p.map(a => q(a[0]) + ',' + q(a[1])).join(' ')}" fill="${fill || 'none'}" ${st(col, sw, da)} stroke-linejoin="round"/>`) },
    ci(x: number, y: number, r: number, fill?: string, col?: Col, sw?: number, da?: number[]) { o.push(`<circle cx="${q(x)}" cy="${q(y)}" r="${q(r)}" fill="${fill || 'none'}" ${st(col, sw, da)}/>`) },
    pa(d: string, fill?: string, col?: Col, sw?: number, da?: number[]) { if (!no(col)) o.push(`<path d="${d.replace(/-?\d+(\.\d+)?/g, n => String(q(+n)))}" fill="${fill || 'none'}" ${st(col, sw, da)}/>`) },
    tx(x: number, y: number, t: string, { c = C.t, a = 'middle', r = 0, s = 1, b = 0, dy = 0 }: TxOp = {}) { if (no(c)) return; const X = q(x), Y = +(y * U + dy * fs).toFixed(1); o.push(`<text x="${X}" y="${Y}" fill="${c}" font-size="${+(fs * s).toFixed(1)}" text-anchor="${a}" dominant-baseline="central"${b ? ' font-weight="700"' : ''}${r ? ` transform="rotate(${r} ${X} ${Y})"` : ''} stroke="#fff" stroke-width="${+(3 * u).toFixed(1)}" stroke-linejoin="round" paint-order="stroke">${esc(t)}</text>`) },
    dh(a: number, b: number, y: number, niv: number, t?: string) { const Y = y + niv * 2 * fs / U, s = Math.sign(niv), k = 4 * u / U; g.ln(a, y + s * k, a, Y + s * k, C.tz, .5); g.ln(b, y + s * k, b, Y + s * k, C.tz, .5); g.ln(a, Y, b, Y, C.tz, .9); for (const x of [a, b]) g.ln(x - k, Y + k, x + k, Y - k, C.tz, 1.5); g.tx((a + b) / 2, Y, t || f(Math.abs(b - a)), { c: C.tz, dy: -.72 }) },
    dv(a: number, b: number, x: number, niv: number, t?: string) { const X = x + niv * 2 * fs / U, s = Math.sign(niv), k = 4 * u / U; g.ln(x + s * k, a, X + s * k, a, C.tz, .5); g.ln(x + s * k, b, X + s * k, b, C.tz, .5); g.ln(X, a, X, b, C.tz, .9); for (const y of [a, b]) g.ln(X - k, y + k, X + k, y - k, C.tz, 1.5); g.tx(X - .72 * fs / U, (a + b) / 2, t || f(Math.abs(b - a)), { c: C.tz, r: -90 }) },
    fin() { const X = x0 * U - pad.l * fs, Y = y0 * U - pad.t * fs; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X.toFixed(1)} ${Y.toFixed(1)} ${(w + (pad.l + pad.r) * fs).toFixed(1)} ${((y1 - y0) * U + (pad.t + pad.b) * fs).toFixed(1)}" font-family="sans-serif-condensed, Arial Narrow, Roboto Condensed, Helvetica, Arial, sans-serif" role="img">${o.join('')}</svg>` }
  };
  return g;
}
/** Línea del terreno en el dibujo, con la profundidad que tenga en cada punto. */
export const lineaSuelo = (g: Hoja, a: number, b: number, z: (u: number) => number, t = C.t, c = C.g) => { g.ln(a, z(a), b, z(b), t, 1.4); for (let x = a; x < b; x += .35) g.ln(x, z(x) + .12, Math.min(b, x + .12), z(Math.min(b, x + .12)), c, .6) };
