/** Clima del terreno: temperatura, sol, lluvia y heladas de los últimos cinco años completos. Se baja una vez, desde Mi terreno. Open-Meteo, reanálisis ERA5. */
import { graba, lee } from './util';
import { terreno } from './terreno';
/** Sirve a la vez de clima de Calefacción (`T`, `H`) y de la huerta (`ll`, `et`, `hel`, `tm`). */
export interface ClimaT { n: string; lat: number; lon: number; ano: number; T: number[]; /** kWh/m² al día sobre suelo plano */ H: number[]; /** lluvia y evapotranspiración diarias, en décimas de mm */ ll: number[]; et: number[]; /** días con helada por mes */ hel: number[]; tm: number[] }
const pide = async (u: string) => { const r = await fetch(u, { signal: AbortSignal.timeout(45000) }); if (!r.ok) throw Error('clima'); return r.json() };
/** Punto de una comuna escrita a mano. */
export async function busca(n: string): Promise<{ lat: number; lon: number } | null> { const r = await pide(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=5&language=es`), x = r.results?.find((q: any) => q.country_code == 'CL') ?? r.results?.[0]; return x ? { lat: x.latitude, lon: x.longitude } : null }
const mesDe = (y: number, i: number) => new Date(Date.UTC(y, 0, 1 + i)).getUTCMonth();
/** Ordena la respuesta diaria. Si a un mes le falta temperatura o sol, no sirve. */
export function arma(d: any, y: number): Omit<ClimaT, 'n' | 'lat' | 'lon'> {
  type A = (number | null)[] | undefined; const mes = (a: A, k: number) => { const s = Array(12).fill(0), c = Array(12).fill(0); a?.forEach((x, i) => { if (typeof x == 'number') { const m = mesDe(y, i); s[m] += x / k; c[m]++ } }); if (c.some(x => !x)) throw Error('clima'); return s.map((x, i) => Math.round(x / c[i] * 100) / 100) }, dec = (a: A) => (a ?? []).map(x => Math.max(0, Math.round((x ?? 0) * 10)));
  const ll = dec(d?.precipitation_sum), et = dec(d?.et0_fao_evapotranspiration), hel = Array(12).fill(0); if (ll.length < 365 || et.length != ll.length) throw Error('clima'); (d.temperature_2m_min as A)?.forEach((x, i) => { if (typeof x == 'number' && x < 0) hel[mesDe(y, i)] += .2 });
  const T = mes(d.temperature_2m_mean, 1); return { ano: y, T, H: mes(d.shortwave_radiation_sum, 3.6), ll, et, hel: hel.map(x => Math.round(x * 10) / 10), tm: T.map(x => Math.round(x * 10) / 10) };
}
/** El punto se redondea a dos decimales, cerca de 1 km. Devuelve también la altura sobre el mar. */
export async function baja(lat: number, lon: number): Promise<{ c: ClimaT; alt: number | null }> {
  const y = new Date().getFullYear() - 5, r = await pide(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start_date=${y}-01-01&end_date=${y + 4}-12-31&daily=temperature_2m_mean,temperature_2m_min,shortwave_radiation_sum,precipitation_sum,et0_fao_evapotranspiration&timezone=auto`);
  return { c: { n: '', lat, lon, ...arma(r.daily, y) }, alt: typeof r.elevation == 'number' ? Math.round(r.elevation) : null };
}
/** Termina de bajar el clima si se dejó Mi terreno antes de que llegara. Dice si hubo algo que bajar. */
export async function completa(): Promise<boolean> { const t = terreno(); if (!t || t.lon === null || clima()) return false; try { const r = await baja(t.lat, t.lon), a = terreno(); if (!a || a.lat != t.lat || a.lon != t.lon || clima()) return false; return guardaClima({ ...r.c, n: a.lugar || 'Tu terreno' }) } catch { return false } }
export const guardaClima = (c: ClimaT) => graba('clima', c);
const doce = (a: unknown, x: number, y: number) => Array.isArray(a) && a.length == 12 && a.every(v => typeof v == 'number' && v >= x && v <= y), dias = (a: unknown) => Array.isArray(a) && a.length >= 365 && a.length < 4000 && a.every(x => typeof x == 'number' && isFinite(x));
/** El clima bajado para el terreno, o nada. */
export function clima(): ClimaT | null { const c = lee('clima'); return c && doce(c.T, -60, 50) && doce(c.tm, -60, 50) && doce(c.H, 0, 14) && doce(c.hel, 0, 31) && dias(c.ll) && dias(c.et) && c.ll.length == c.et.length && typeof c.lat == 'number' && c.ano > 1900 && c.ano < 2200 ? { ...c, n: String(c.n || terreno()?.lugar || 'Tu terreno').slice(0, 80) } : null }
/** Clima que usa una página: el del terreno. Lo bajado antes en esa página vale solo si nunca se marcó un punto. */
export const elClima = <T>(viejo: T | null): ClimaT | T | null => clima() ?? (terreno()?.lon == null ? viejo : null);
