/** Busca lugares por nombre: Photon, sobre OpenStreetMap. Si no responde, el buscador de pueblos de Open-Meteo. */
export interface Sitio { n: string; det: string; lat: number; lon: number; /** sur, oeste, norte, este */ caja: [number, number, number, number] | null; z: number }
const TIPO: Record<string, string> = { lake: 'Lago', water: 'Lago', river: 'Río', stream: 'Estero', volcano: 'Volcán', peak: 'Cerro', bay: 'Bahía', beach: 'Playa', waterfall: 'Salto', island: 'Isla', city: 'Ciudad', town: 'Pueblo', village: 'Pueblo', hamlet: 'Caserío', locality: 'Sector', isolated_dwelling: 'Sector', suburb: 'Barrio', neighbourhood: 'Barrio', bus_stop: 'Paradero', national_park: 'Parque', nature_reserve: 'Reserva' }, CAMINO = 'highway';
const num = (x: unknown): x is number => typeof x == 'number' && isFinite(x), txt = (x: unknown) => typeof x == 'string' ? x.slice(0, 80) : '', pide = async (u: string) => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('busca'); return r.json() };
/** «-39.3012, -71.9034», como las copia Google Maps. */
export function coordenadas(t: string): [number, number] | null { const m = t.trim().match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*°?\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*°?\s*\)?$/); if (!m) return null; const a = +m[1], b = +m[2]; return Math.abs(a) <= 66 && Math.abs(b) <= 180 ? [a, b] : null }
export function lee(g: any): Sitio[] {
  const o: Sitio[] = [], ya = new Set<string>(); for (const x of Array.isArray(g?.features) ? g.features : []) {
    const p = x?.properties ?? {}, [lon, lat] = x?.geometry?.coordinates ?? [], n = txt(p.name) || [txt(p.street), txt(p.housenumber)].filter(Boolean).join(' '); if (!n || !num(lat) || !num(lon)) continue; const e = p.extent, caja = Array.isArray(e) && e.length == 4 && e.every(num) ? [Math.min(e[1], e[3]), Math.min(e[0], e[2]), Math.max(e[1], e[3]), Math.max(e[0], e[2])] as Sitio['caja'] : null;
    const t = p.osm_key == CAMINO && p.osm_value != 'bus_stop' ? 'Camino' : TIPO[p.osm_value] ?? '', det = [t, ...new Set([p.district, p.city, p.county, p.state, p.country].map(txt).filter(y => y && y != n))].filter(Boolean).slice(0, 4).join(', '), k = n + det; if (ya.has(k)) continue; ya.add(k); o.push({ n, det, lat, lon, caja, z: t == 'Ciudad' || t == 'Pueblo' ? 14 : 16 });
  } return o.slice(0, 6);
}
/** El centro del mapa se envía redondeado a 0,1° para poner primero lo cercano. */
export async function busca(q: string, lat: number, lon: number): Promise<Sitio[]> {
  try { return lee(await pide(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lat=${lat.toFixed(1)}&lon=${lon.toFixed(1)}&zoom=9`)) }
  catch { const r = (await pide(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=es`)).results ?? []; return r.filter((x: any) => num(x.latitude) && num(x.longitude)).map((x: any) => ({ n: txt(x.name), det: [x.admin3, x.admin1, x.country].map(txt).filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude, caja: null, z: 14 })) }
}
