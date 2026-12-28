/** Alturas del terreno desde las teselas Terrarium (AWS Terrain Tiles). En Chile vienen de datos de unos 30 m. */
import { Malla, P, aMapa, deGrad, ladea, horizonteLejano } from './calculo';
const URL_T = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
interface O { lat: number; lon: number }
const pix = (o: O, z: number, p: P): P => { const [lat, lon] = aMapa(o, p), n = 2 ** z * 256; return [(lon + 180) / 360 * n, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n] };
async function tesela(z: number, x: number, y: number) {
  const r = await fetch(`${URL_T}/${z}/${x}/${y}.png`); if (!r.ok) throw Error('alturas'); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, 256, 256).data; return (i: number, j: number) => { const k = (j * 256 + i) * 4; return d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768 };
}
/** Lector de alturas en un cuadrado de `r` metros a cada lado de `c`. */
async function lector(o: O, z: number, c: P, r: number) {
  const a = pix(o, z, [c[0] - r, c[1] + r]), b = pix(o, z, [c[0] + r, c[1] - r]), T = new Map<string, Awaited<ReturnType<typeof tesela>>>(), pide: Promise<void>[] = [];
  for (let x = Math.floor((a[0] - 1) / 256); x <= Math.floor((b[0] + 1) / 256); x++) for (let y = Math.floor((a[1] - 1) / 256); y <= Math.floor((b[1] + 1) / 256); y++) pide.push(tesela(z, x, y).then(t => { T.set(`${x}/${y}`, t) })); await Promise.all(pide);
  const v = (i: number, j: number) => T.get(`${Math.floor(i / 256)}/${Math.floor(j / 256)}`)?.(i & 255, j & 255) ?? 0;
  return (x: number, y: number) => { const [u, w] = pix(o, z, [x, y]), i = Math.floor(u - .5), j = Math.floor(w - .5), p = u - .5 - i, q = w - .5 - j; return v(i, j) * (1 - p) * (1 - q) + v(i + 1, j) * p * (1 - q) + v(i, j + 1) * (1 - p) * q + v(i + 1, j + 1) * p * q };
}
/** Pendiente en % y rumbo hacia donde baja en un punto suelto. */
export async function pendienteEn(o: O) { return deGrad(ladea(await lector(o, 14, [0, 0], 90), [0, 0])) }
export async function bajaAlturas(o: O, des: P[]): Promise<{ malla: Malla; lejos: number[] }> {
  const xs = des.map(p => p[0]), ys = des.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, r = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 120, n = Math.min(61, Math.ceil(2 * r / 6) + 1), paso = 2 * r / (n - 1);
  const [cerca, lejos] = await Promise.all([lector(o, 14, [cx, cy], r), lector(o, 11, [cx, cy], 7100)]), z: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) z.push(+cerca(cx - r + i * paso, cy - r + j * paso).toFixed(2));
  return { malla: { n, paso, x0: cx - r, y0: cy - r, z }, lejos: horizonteLejano((x, y) => lejos(cx + x, cy + y)) };
}
