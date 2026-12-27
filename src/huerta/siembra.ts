/** Meses de siembra y cosecha según la temperatura media y las heladas de cada mes. Sin DOM. */
export interface Lugar { lat: number; /** temperatura media por mes, °C */ tm: number[]; /** días con helada por mes */ hel: number[] }
/** Media y heladas por mes de 2021 a 2025, Open-Meteo (ERA5). Para quien no baja el clima de su lugar. */
export const ZONA: Record<string, Lugar & { n: string }> = {
  arica: { n: 'Costa del norte (Arica)', lat: -18.48, tm: [22.6, 23.8, 22.8, 20.4, 18, 16.5, 15.6, 15.7, 16.3, 17.4, 19.3, 21.2], hel: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  copiapo: { n: 'Valles de Atacama (Copiapó)', lat: -27.37, tm: [20.3, 21.1, 20.2, 17.7, 16.5, 15.4, 14.7, 15.5, 16.7, 16.9, 17.9, 19.5], hel: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  serena: { n: 'Norte Chico (La Serena)', lat: -29.9, tm: [18.7, 19, 18, 15.6, 13.9, 12.6, 11.8, 12.7, 13.6, 14.5, 16, 17.6], hel: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  santiago: { n: 'Zona central (Santiago)', lat: -33.45, tm: [21.8, 22, 20.4, 16.6, 13.1, 11.2, 10.9, 11.2, 12.8, 15.9, 18.2, 21], hel: [0, 0, 0, 0, 0, 0, .2, .6, 0, 0, 0, 0] },
  talca: { n: 'Maule y Ñuble (Talca)', lat: -35.43, tm: [22.7, 22.2, 19.6, 14.8, 10.3, 9.1, 8.1, 9.6, 11.2, 14.6, 17.8, 21.3], hel: [0, 0, 0, 0, .4, 1.6, 1.2, .2, 0, 0, 0, 0] },
  angeles: { n: 'Biobío (Los Ángeles)', lat: -37.47, tm: [20.3, 20.3, 17.1, 13.2, 9.4, 8.4, 7.5, 8.6, 10, 12.3, 15.5, 18.8], hel: [0, 0, 0, 0, .6, 2.4, 2.4, 1.8, .2, 0, 0, 0] },
  temuco: { n: 'Araucanía, valle (Temuco)', lat: -38.74, tm: [16.6, 17.3, 14.6, 12, 9.1, 8.3, 7.4, 8.2, 9.2, 10.8, 13.3, 15.7], hel: [0, 0, 0, 0, 1.6, 2.6, 4.2, 2.2, 0, 0, 0, 0] },
  pucon: { n: 'Araucanía, precordillera (Pucón)', lat: -39.28, tm: [17.8, 18.3, 15.4, 12.3, 9.1, 7.7, 6.6, 7.6, 8.9, 11.3, 13.9, 16.5], hel: [0, 0, 0, 0, 1.8, 1.8, 3.2, 2.8, 1.2, .4, 0, 0] },
  osorno: { n: 'Los Ríos y Los Lagos (Osorno)', lat: -40.57, tm: [16.7, 16.9, 13.9, 11.6, 8.7, 7.4, 7, 7.6, 8.7, 10.5, 12.9, 15], hel: [0, 0, 0, 0, 1.4, 4.4, 3.6, 1.8, .8, 0, 0, 0] },
  castro: { n: 'Chiloé (Castro)', lat: -42.48, tm: [14.6, 15, 12.9, 11, 9, 7.6, 7.3, 7.8, 8.5, 10.1, 12, 13.6], hel: [0, 0, 0, 0, 0, .8, 1, .4, .2, 0, 0, 0] },
  coyhaique: { n: 'Aysén (Coyhaique)', lat: -45.57, tm: [13.6, 13.5, 10.4, 7.9, 4.7, 2.4, 2.3, 3.9, 5.3, 7.6, 10.2, 12.4], hel: [0, .2, .4, 2.6, 9.6, 14, 16.8, 12.2, 6.8, 6, .8, 0] },
  arenas: { n: 'Magallanes (Punta Arenas)', lat: -53.16, tm: [10.7, 10.4, 8.3, 6.6, 4.6, 2.7, 2.2, 3.3, 4.6, 6.5, 8.3, 9.5], hel: [0, 0, 0, 1.6, 4, 8.6, 14, 8.8, 6.2, .8, 0, 0] }
};
/** `G`: calor que pide de la siembra o el trasplante a la primera cosecha (grados-día sobre `b`). `t`: temperatura media en que se siembra o trasplanta. `max`: media que aguanta creciendo. `hel`: días de helada al mes que aguanta. `al`: meses de almácigo. `p`: meses que se sigue cosechando. */
export interface Siembra { G: number; b: number; t: [number, number]; max: number; hel: number; al?: number; p: number; /** pide frío: solo se planta mientras el año se enfría */ baja?: boolean }
const FRIO = 4.4, CALOR = 10;
export const SIE: Record<string, Siembra> = {
  papa: { G: 1000, b: FRIO, t: [8.8, 17], max: 22.5, hel: 1, p: 2 }, lechuga: { G: 500, b: FRIO, t: [7.5, 22], max: 23, hel: 3, p: 0 }, acelga: { G: 650, b: FRIO, t: [8, 22.5], max: 24, hel: 5, p: 3 }, zanahoria: { G: 1000, b: FRIO, t: [8.5, 22.5], max: 24, hel: 5, p: 2 },
  cebolla: { G: 1350, b: FRIO, t: [8.5, 16], max: 23, hel: 3, al: 2, p: 1 }, ajo: { G: 1150, b: FRIO, t: [4.5, 14], max: 22, hel: 20, p: 1, baja: true }, haba: { G: 1000, b: FRIO, t: [7, 15.7], max: 20, hel: 20, p: 1 }, arveja: { G: 700, b: FRIO, t: [7, 16.5], max: 20, hel: 5, p: 1 },
  poroto: { G: 380, b: CALOR, t: [13, 21], max: 24, hel: .3, p: 1 }, repollo: { G: 950, b: FRIO, t: [8, 22.5], max: 24, hel: 8, al: 1, p: 1 }, betarraga: { G: 900, b: FRIO, t: [8.5, 22.5], max: 24, hel: 3, p: 2 }, zapallo: { G: 750, b: CALOR, t: [12.2, 18], max: 25, hel: .3, p: 2 }, zapallito: { G: 330, b: CALOR, t: [12.2, 21], max: 25, hel: .3, p: 2 },
  frutilla: { G: 950, b: FRIO, t: [4.5, 14], max: 23, hel: 20, p: 3, baja: true }, tomate: { G: 600, b: CALOR, t: [12.2, 21], max: 27, hel: .3, al: 2, p: 2 }, pimenton: { G: 800, b: CALOR, t: [14.5, 21], max: 27, hel: .3, al: 2, p: 2 }, pepino: { G: 450, b: CALOR, t: [15, 21], max: 27, hel: .3, al: 1, p: 1 }
};
/** Bajo plástico sin calefacción: °C que gana la media y parte de las heladas que entra. Supuestos. */
export const PLASTICO = { mas: 4, hel: .25 };
/** Zona de la lista más parecida en latitud, dada vuelta medio año en el hemisferio norte. */
export function porLat(lat: number): Lugar { const z = Object.values(ZONA).reduce((a, b) => Math.abs(b.lat + Math.abs(lat)) < Math.abs(a.lat + Math.abs(lat)) ? b : a), g = (a: number[]) => lat > 0 ? a.map((_, i) => a[(i + 6) % 12]) : a; return { lat, tm: g(z.tm), hel: g(z.hel) } }
export interface Meses { s: boolean[]; c: boolean[] }
export function meses(id: string, L: Lugar, inv = false): Meses {
  const x = SIE[id], T = L.tm.map(t => t + (inv ? PLASTICO.mas : 0)), H = L.hel.map(h => h * (inv ? PLASTICO.hel : 1)), s = Array(12).fill(false), c = Array(12).fill(false), vive = (m: number) => H[m] <= x.hel && T[m] <= x.max;
  for (let m = 0; m < 12; m++) {
    if (T[m] < x.t[0] || T[m] > x.t[1] || !vive(m) || x.baja && T[(m + 1) % 12] > T[m] + .2) continue;
    let g = 0, k = 0; for (; k < (x.baja ? 11 : 8); k++) { const i = (m + k) % 12; if (!vive(i)) break; g += (k ? 30.4 : 15.2) * Math.max(0, T[i] - x.b); if (g >= x.G) break }
    if (g < x.G) continue; s[(m - (x.al ?? 0) + 12) % 12] = true; for (let j = 0; j <= x.p; j++) { const i = (m + k + j) % 12; if (j && (T[i] < x.b || H[i] > x.hel)) break; c[i] = true }
  }
  return { s, c };
}
export interface Cuando extends Meses { id: string; n: string; inv: boolean; /** se siembra en almácigo */ al: boolean; /** no madura afuera, pero sí bajo plástico */ plas: boolean }
export const cuando = (cul: { id: string; n: string; inv?: boolean }[], L: Lugar): Cuando[] => cul.map(x => { const r = meses(x.id, L, x.inv), hay = r.s.includes(true); return { ...r, id: x.id, n: x.n, inv: !!x.inv, al: !!SIE[x.id].al, plas: !hay && !x.inv && meses(x.id, L, true).s.includes(true) } });
/** Meses en que puede helar: desde una helada cada tres años. */
export const heladas = (L: Lugar) => L.hel.map(h => h >= .3);
