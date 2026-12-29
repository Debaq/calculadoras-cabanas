/** Un proyecto dentro del enlace: JSON comprimido en la parte que el navegador no manda a ningún servidor. */
const MAX = 3e5;
export const pasa = async (d: Uint8Array, t: { readable: ReadableStream; writable: WritableStream }, tope = Infinity) => {
  const w = t.writable.getWriter(), r = t.readable.getReader() as ReadableStreamDefaultReader<Uint8Array>; w.write(d).then(() => w.close()).catch(() => { }); const l: Uint8Array[] = []; let n = 0;
  for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > tope) { r.cancel().catch(() => { }); throw new Error('muy grande') } l.push(value) } const o = new Uint8Array(n); n = 0; for (const x of l) { o.set(x, n); n += x.length } return o;
};
export async function empaca(app: string, S: unknown): Promise<string> { const d = await pasa(new TextEncoder().encode(JSON.stringify({ app, S })), new CompressionStream('deflate-raw')); let s = ''; d.forEach(b => { s += String.fromCharCode(b) }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
/** Lo que trae un enlace, sin revisar; nada si no sirve. */
export async function abreEnlace(t: string): Promise<{ app: string; S: Record<string, unknown> } | null> {
  try { if (!/^[\w-]{10,20000}$/.test(t)) return null; const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), g = JSON.parse(new TextDecoder().decode(await pasa(Uint8Array.from(s, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'), MAX))); return typeof g?.app == 'string' && g.S && typeof g.S == 'object' && !Array.isArray(g.S) ? g : null } catch { return null }
}
