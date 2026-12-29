/** Un texto largo comprimido y repartido en cuadros que caben cada uno en un QR, y cómo se vuelve a armar. Sin DOM.
 *  Cada cuadro: «CB», versión, suma del total (4 bytes), cuántos son (2), cuál es (2) y su pedazo. */
import { pasa } from './enlace';
import { MAX } from './respaldo';
const CABEZA = 11, V = 1, PEDAZO = 400, TOPE = 300;
export const hayCuadros = () => 'CompressionStream' in globalThis && 'DecompressionStream' in globalThis;
function suma(b: Uint8Array) { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0) } return ~c >>> 0 }
/** Los cuadros, o nada si son demasiados para la cámara. */
export async function reparte(t: string): Promise<Uint8Array[] | null> {
  const d = await pasa(new TextEncoder().encode(t), new CompressionStream('deflate-raw')), n = Math.ceil(d.length / PEDAZO), id = suma(d), l = Math.ceil(d.length / n); if (n > TOPE) return null;
  return Array.from({ length: n }, (_, i) => { const p = d.subarray(i * l, (i + 1) * l), c = new Uint8Array(CABEZA + p.length), v = new DataView(c.buffer); c.set([67, 66, V]); v.setUint32(3, id); v.setUint16(7, n); v.setUint16(9, i); c.set(p, CABEZA); return c });
}
/** Junta los cuadros en el orden en que se vean. */
export class Junta {
  total = 0; private id = -1; private p = new Map<number, Uint8Array>();
  get van() { return this.p.size } get lista() { return this.total > 0 && this.van == this.total }
  ve(c: Uint8Array): 'nuevo' | 'repetido' | 'ajeno' | 'version' {
    if (c.length <= CABEZA || c[0] != 67 || c[1] != 66) return 'ajeno'; if (c[2] != V) return 'version'; const v = new DataView(c.buffer, c.byteOffset), id = v.getUint32(3), n = v.getUint16(7), i = v.getUint16(9); if (!n || n > TOPE || i >= n) return 'ajeno';
    if (id != this.id || n != this.total) { this.id = id; this.total = n; this.p.clear() } if (this.p.has(i)) return 'repetido'; this.p.set(i, c.slice(CABEZA)); return 'nuevo';
  }
  /** El texto, o nada si algo se leyó mal: ahí se parte de cero. */
  async texto(): Promise<string | null> {
    const l = Array.from({ length: this.total }, (_, i) => this.p.get(i)!), d = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let n = 0; for (const x of l) { d.set(x, n); n += x.length }
    if (suma(d) == this.id) try { return new TextDecoder().decode(await pasa(d, new DecompressionStream('deflate-raw'), MAX)) } catch { /* dañado */ } this.total = 0; this.p.clear(); return null;
  }
}
