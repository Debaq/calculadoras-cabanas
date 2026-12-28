/** Internet simulada para los recorridos: mapa, comuna, buscador y clima. Devuelve lo que se pidió. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), H = { 'access-control-allow-origin': '*' }, N = 1826;
export const LUG = { Castro: [-42.48, -73.76, 40], Pucón: [-39.28, -71.95, 230], Valdivia: [-39.81, -73.25, 10], 'Punta Arenas': [-53.16, -70.91, 20] };
export async function simula(p) {
  const ped = [], cerca = (la, lo) => Object.keys(LUG).reduce((a, b) => Math.hypot(LUG[b][0] - la, LUG[b][1] - lo) < Math.hypot(LUG[a][0] - la, LUG[a][1] - lo) ? b : a); await p.route(/arcgisonline|openstreetmap|amazonaws|open-meteo|photon/, r => {
    const u = new URL(r.request().url()), q = k => u.searchParams.get(k), j = json => r.fulfill({ json, headers: H }); if (/tile\.|arcgis|amazonaws/.test(u.host)) return r.fulfill({ body: PNG, contentType: 'image/png', headers: H }); ped.push(u.href);
    if (/nominatim/.test(u.host)) return j({ name: cerca(+q('lat'), +q('lon')), address: {} }); if (/photon/.test(u.host)) { const n = Object.keys(LUG).find(x => x.toLowerCase() == q('q')?.toLowerCase()); return j({ features: n ? [{ properties: { name: n, osm_value: 'town', state: 'Chile' }, geometry: { coordinates: [LUG[n][1], LUG[n][0]] } }] : [] }) }
    if (/geocoding/.test(u.host)) { const x = LUG[q('name')]; return j({ results: x ? [{ latitude: x[0], longitude: x[1], country_code: 'CL' }] : [] }) }
    const la = +q('latitude'), frio = la < -50 ? 5 : la < -41 ? 10 : 12; j({ elevation: LUG[cerca(la, +q('longitude'))][2], daily: { temperature_2m_mean: Array(N).fill(frio), temperature_2m_min: Array(N).fill(3), shortwave_radiation_sum: Array(N).fill(12), precipitation_sum: Array.from({ length: N }, (_, i) => i % 3 ? 0 : 12), et0_fao_evapotranspiration: Array(N).fill(2.5) } });
  }); return ped;
}
/** Pone el lugar como lo haría una persona: lo busca en Mi terreno y espera su clima. */
export async function ponLugar(p, U, n) { await p.goto(`${U}/lugar.html`); await p.fill('#lugar', n); await p.press('#lugar', 'Enter'); await p.click('.halla'); await p.waitForFunction(n => document.querySelector('#dlugar').innerText.includes(n) && /Lluvia al año/.test(document.querySelector('#dlugar').innerText), n) }
