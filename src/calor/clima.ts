/** Temperatura media y sol sobre suelo plano, por mes, de los últimos cinco años completos. Open-Meteo, reanálisis ERA5. */
import { pide } from '../huerta/clima';
import { mesDe } from '../huerta/calculo';
import type { Clima } from './calculo';
/** El punto se redondea a dos decimales, cerca de 1 km. */
export async function bajaSol(lat: number, lon: number, n: string): Promise<Clima> {
  const y = new Date().getFullYear(), d = (await pide(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start_date=${y - 5}-01-01&end_date=${y - 1}-12-31&daily=temperature_2m_mean,shortwave_radiation_sum&timezone=auto`)).daily;
  const mes = (a: (number | null)[] | undefined, k: number) => { const s = Array(12).fill(0), c = Array(12).fill(0); a?.forEach((x, i) => { if (typeof x == 'number') { const m = mesDe(y - 5, i); s[m] += x / k; c[m]++ } }); if (c.some(x => !x)) throw Error('clima'); return s.map((x, i) => Math.round(x / c[i] * 100) / 100) };
  return { n, lat, ano: y - 5, T: mes(d?.temperature_2m_mean, 1), H: mes(d?.shortwave_radiation_sum, 3.6) };
}
