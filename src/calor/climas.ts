/** Climas de partida: temperatura media y sol sobre suelo plano por mes, 2021 a 2025, Open-Meteo. Se usan mientras no se baje el del terreno. */
import type { Clima } from './calculo';
export const PUCON: Clima = { n: 'Pucón', lat: -39.28, ano: 2021, T: [17.8, 18.3, 15.4, 12.3, 9.1, 7.7, 6.6, 7.6, 8.9, 11.3, 13.9, 16.5], H: [7.64, 6.81, 4.72, 2.96, 2.09, 1.3, 1.75, 2.47, 3.55, 5.31, 6.42, 7.61] };
export const CLIMAS: Record<string, Clima> = {
  serena: { n: 'La Serena', lat: -29.9, ano: 2021, T: [18.7, 19, 18, 15.6, 13.9, 12.6, 11.8, 12.7, 13.6, 14.5, 16, 17.6], H: [8.16, 7.36, 6.26, 4.86, 3.64, 2.99, 3.32, 4.09, 5.66, 6.8, 7.76, 8.2] },
  valpo: { n: 'Valparaíso', lat: -33.05, ano: 2021, T: [16.9, 17.4, 16.7, 14.7, 13.1, 12.4, 11.4, 12, 12.3, 13.4, 14.6, 16.3], H: [7.84, 7.03, 5.87, 4.21, 2.99, 2.38, 2.74, 3.49, 4.96, 6.48, 7.45, 8.02] },
  santiago: { n: 'Santiago', lat: -33.45, ano: 2021, T: [21.8, 22, 20.4, 16.6, 13.1, 11.2, 10.9, 11.2, 12.8, 15.9, 18.2, 21], H: [8.45, 7.58, 6.23, 4.4, 3.02, 2.31, 2.81, 3.36, 4.66, 6.48, 7.76, 8.5] },
  conce: { n: 'Concepción', lat: -36.83, ano: 2021, T: [17.2, 17.6, 16, 13.2, 10.6, 9.9, 8.8, 9.7, 10.6, 12.3, 14.1, 16.4], H: [8.29, 7.32, 5.55, 3.58, 2.49, 1.76, 2.18, 3.01, 4.47, 6.26, 7.51, 8.45] },
  pucon: PUCON,
  castro: { n: 'Castro', lat: -42.48, ano: 2021, T: [14.6, 15, 12.9, 11, 9, 7.6, 7.3, 7.8, 8.5, 10.1, 12, 13.6], H: [6.39, 5.7, 3.93, 2.38, 1.57, 1.21, 1.3, 2.03, 3.05, 4.63, 5.44, 6.31] },
  coyhaique: { n: 'Coyhaique', lat: -45.57, ano: 2021, T: [13.6, 13.5, 10.4, 7.9, 4.7, 2.4, 2.3, 3.9, 5.3, 7.6, 10.2, 12.4], H: [6.31, 5.52, 3.52, 2.16, 1.36, .99, 1.1, 1.81, 2.83, 4.67, 5.59, 6.37] },
  arenas: { n: 'Punta Arenas', lat: -53.16, ano: 2021, T: [10.7, 10.4, 8.3, 6.6, 4.6, 2.7, 2.2, 3.3, 4.6, 6.5, 8.3, 9.5], H: [5.35, 4.18, 3.03, 1.72, .89, .57, .75, 1.4, 2.63, 4.07, 5.53, 5.92] }
};
/** El de latitud más parecida, dado vuelta medio año en el hemisferio norte. */
export function parecido(lat: number): Clima { const c = Object.values(CLIMAS).reduce((a, b) => Math.abs(b.lat + Math.abs(lat)) < Math.abs(a.lat + Math.abs(lat)) ? b : a), g = (a: number[]) => a.map((_, i) => a[(i + 6) % 12]); return lat > 0 ? { ...c, T: g(c.T), H: g(c.H) } : c }
