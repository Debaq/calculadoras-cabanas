/** Comuna de un punto del mapa y su zona térmica, que en algunas comunas cambia con la altura o la longitud. */
import { LUGARES, Lugar } from '../confort/norma';
/** Nombre completo, como se guarda. */
export const claveL = (l: Lugar) => `${l.comuna}${l.lim ? ` (${l.lim})` : ''}`;
const OTRO: Record<string, string> = { coyhaique: 'coihaique', aysen: 'aisen', 'puerto aysen': 'aisen', 'la calera': 'calera', paihuano: 'paiguano', trehuaco: 'treguaco', marchigue: 'marchihue', 'puerto natales': 'natales', 'hanga roa': 'isla de pascua', 'rapa nui': 'isla de pascua', 'llay llay': 'llaillay', 'san vicente de tagua tagua': 'san vicente', 'til til': 'tiltil', 'puerto saavedra': 'saavedra', 'puerto cisnes': 'cisnes', 'san francisco de mostazal': 'mostazal', 'villa ohiggins': 'ohiggins' };
const llano = (t: string) => { const x = t.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/^comuna de /, '').replace(/[-\s]+/g, ' ').trim(); return OTRO[x] ?? x };
const vale = (s: string, a: number, b: number) => s == '<' ? a < b : s == '≤' ? a <= b : s == '>' ? a > b : a >= b;
/** Si un punto cumple el límite escrito en la tabla: «< 1.100 m», «≤ 70° 44' < 3.000 m», «1.100 ≤ altitud < 3.000 m». */
export function cumple(lim: string, alt: number, lon: number): boolean {
  let t = lim; const g = /([<>≤≥])\s*(\d+)°(?:\s*(\d+)')?/.exec(t); if (g) { if (!vale(g[1], Math.abs(lon), +g[2] + +(g[3] ?? 0) / 60)) return false; t = t.replace(g[0], '') }
  const d = /([\d.]+)\s*(?:m\s*)?≤\s*altitud/.exec(t); if (d) { if (alt < +d[1].replace('.', '')) return false; t = t.replace(d[0], '') } const h = /([<>≤≥])\s*(\d+\.\d{3})/.exec(t); return !h || vale(h[1], alt, +h[2].replace('.', ''));
}
/** La primera comuna que calza con alguno de los nombres. Sin altura se supone la parte baja. */
export function comunaDe(nombres: string[], alt: number | null, lon: number): Lugar | null { for (const n of nombres.map(llano)) { const l = LUGARES.filter(x => llano(x.comuna) == n); if (l.length) return l.find(x => cumple(x.lim, alt ?? 0, lon)) ?? l[0] } return null }
/** La que se escribe a mano. Con una comuna de varias zonas y el punto marcado, elige la que toca. */
export const escrita = (t: string, alt: number | null, lon: number | null): Lugar | null => LUGARES.find(x => claveL(x) == t) ?? (lon === null ? LUGARES.find(x => llano(x.comuna) == llano(t) && !x.lim) ?? LUGARES.find(x => llano(x.comuna) == llano(t)) ?? null : comunaDe([t], alt, lon));
const pide = async (u: string) => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('comuna'); return r.json() }, textos = (a: unknown[]) => a.filter((x): x is string => typeof x == 'string' && !!x).map(x => x.slice(0, 80));
/** Nombres del lugar donde cae el punto, redondeado a 1 km. Nominatim usa el límite comunal; Photon, lo más cercano. */
export async function quien(lat: number, lon: number): Promise<string[]> {
  const a = lat.toFixed(2), b = lon.toFixed(2); try { const r = await pide(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${a}&lon=${b}&zoom=10&accept-language=es`), d = r.address ?? {}; const l = textos([r.name, d.municipality, d.city, d.town, d.village, d.county]); if (l.length) return l } catch { /* se prueba el otro */ }
  const p = (await pide(`https://photon.komoot.io/reverse?lat=${a}&lon=${b}&radius=5`)).features?.[0]?.properties ?? {}; return textos([p.city, p.district, p.name]);
}
