/** Lluvia, evapotranspiración, temperatura y heladas de los últimos cinco años completos. Open-Meteo, reanálisis ERA5. */
import type { Clima } from './calculo';
import { mesDe } from './calculo';
export const pide = async (u: string) => { const r = await fetch(u, { signal: AbortSignal.timeout(45000) }); if (!r.ok) throw Error('clima'); return r.json() };
export async function busca(n: string): Promise<{ lat: number; lon: number } | null> { const r = await pide(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=5&language=es`), x = r.results?.find((q: any) => q.country_code == 'CL') ?? r.results?.[0]; return x ? { lat: x.latitude, lon: x.longitude } : null }
/** El punto se redondea a dos decimales, cerca de 1 km. */
export async function bajaClima(lat: number, lon: number, n: string): Promise<Clima> {
  const y = new Date().getFullYear(), d = (await pide(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start_date=${y - 5}-01-01&end_date=${y - 1}-12-31&daily=precipitation_sum,et0_fao_evapotranspiration,temperature_2m_min,temperature_2m_mean&timezone=auto`)).daily, dec = (a: (number | null)[]) => a.map(x => Math.max(0, Math.round((x ?? 0) * 10))), hel = Array(12).fill(0); if (!d?.precipitation_sum?.length) throw Error('clima');
  const st = Array(12).fill(0), nt = Array(12).fill(0); ((d.temperature_2m_mean ?? []) as (number | null)[]).forEach((x, i) => { if (x !== null) { const m = mesDe(y - 5, i); st[m] += x; nt[m]++ } });
  (d.temperature_2m_min as (number | null)[]).forEach((x, i) => { if (x !== null && x < 0) hel[mesDe(y - 5, i)] += .2 }); return { n, lat, ano: y - 5, ll: dec(d.precipitation_sum), et: dec(d.et0_fao_evapotranspiration), hel, ...(nt.every(x => x) ? { tm: st.map((x, i) => Math.round(x / nt[i] * 10) / 10) } : {}) };
}
