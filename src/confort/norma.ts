/**
 * Reglamentación térmica chilena, uso residencial.
 * Tablas 1, 3, 6, 7 y 9: DS N°15 MINVU, art. 4.1.10 OGUC, Diario Oficial 27-05-2024.
 * Temperatura y humedad exterior de cálculo: Res. Ex. N°1802 MINVU, 26-11-2025, Anexo 1. Rsi y Rse: Anexo 2.
 * Zona por comuna: tabla de zonificación térmica de calificacionenergetica.cl.
 */
import datos from './comunas.json';
export type Zona = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';
export interface Exig { techo: number; muro: number; piso: number; puerta: number | null; sobre: number; perm: number; T: number; HR: number }
const E = (techo: number, muro: number, piso: number, puerta: number | null, sobre: number, perm: number, T: number, HR: number): Exig => ({ techo, muro, piso, puerta, sobre, perm, T, HR });
export const ZONAS: Record<Zona, Exig> = {
  A: E(.84, 2.1, 3.6, null, 0, 0, 10.3, 73), B: E(.47, .8, .7, 1.7, 45, 1, 6.9, 85), C: E(.47, .8, .87, 1.7, 45, 1, 3.9, 95),
  D: E(.38, .8, .6, 1.7, 45, 2, 2.2, 92), E: E(.33, .6, .6, 1.7, 45, 2, 3.5, 95), F: E(.28, .45, .5, 1.7, 91, 2, 3.8, 94),
  G: E(.28, .4, .39, 1.7, 91, 3, 3.5, 98), H: E(.25, .3, .32, 1.7, 91, 3, 1.8, 90), I: E(.25, .35, .32, 1.7, 91, 3, -1.6, 93)
};
/** Comunas con condición climática propia dentro de su zona («particularidades climáticas»). */
const PROPIAS: Record<string, [number, number]> = { Calama: [.4, 27], 'María Elena': [.4, 27], 'San Pedro de Atacama': [.4, 27], 'Sierra Gorda': [.4, 27], Futaleufú: [-5.6, 86], Palena: [-5.6, 86] };
export const clima = (z: Zona, comuna: string): [number, number] => PROPIAS[comuna] ?? [ZONAS[z].T, ZONAS[z].HR];
export type Orient = 'N' | 'OP' | 'S';
export const UVENT = [.6, .8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.6, 4, 4.4, 5.8];
export const VENTANAS: Record<Zona, Record<Orient, number[]>> = {
  A: { N: [100, 100, 100, 100, 100, 98, 97, 95, 94, 91, 88, 50], OP: [100, 100, 99, 96, 94, 91, 87, 84, 80, 75, 69, 30], S: [94, 93, 91, 89, 85, 82, 78, 74, 69, 63, 57, 25] },
  B: { N: [100, 99, 98, 97, 96, 94, 92, 90, 88, 85, 82, 30], OP: [92, 91, 89, 87, 84, 81, 78, 75, 71, 66, 60, 20], S: [86, 84, 81, 78, 75, 71, 68, 64, 59, 54, 47, 10] },
  C: { N: [96, 95, 94, 93, 91, 90, 88, 85, 83, 79, 75, 40], OP: [82, 81, 79, 77, 75, 72, 69, 66, 62, 58, 52, 35], S: [75, 73, 70, 67, 64, 61, 58, 54, 49, 44, 38, 15] },
  D: { N: [94, 93, 91, 89, 87, 85, 83, 80, 77, 73, 69, 25], OP: [73, 72, 70, 68, 65, 63, 60, 57, 53, 49, 44, 15], S: [62, 61, 59, 57, 54, 51, 48, 44, 40, 35, 29, 10] },
  E: { N: [90, 89, 87, 85, 83, 80, 78, 75, 71, 67, 61, 10], OP: [63, 62, 60, 58, 56, 54, 51, 48, 45, 41, 35, 8], S: [51, 50, 48, 46, 44, 41, 38, 35, 31, 26, 20, 5] },
  F: { N: [88, 86, 83, 80, 78, 76, 73, 69, 65, 60, 54, 0], OP: [54, 53, 51, 49, 47, 45, 42, 40, 36, 32, 27, 0], S: [41, 40, 38, 36, 34, 31, 28, 25, 21, 17, 12, 0] },
  G: { N: [84, 82, 79, 76, 74, 71, 67, 64, 59, 54, 46, 0], OP: [43, 42, 41, 40, 38, 36, 34, 31, 28, 24, 20, 0], S: [31, 30, 28, 26, 24, 21, 19, 16, 13, 8, 0, 0] },
  H: { N: [77, 76, 74, 72, 69, 66, 62, 58, 53, 47, 38, 0], OP: [34, 33, 32, 31, 29, 27, 25, 23, 20, 16, 12, 0], S: [30, 29, 27, 25, 23, 20, 18, 15, 12, 7, 0, 0] },
  I: { N: [75, 73, 70, 67, 64, 61, 57, 52, 46, 39, 30, 0], OP: [43, 42, 41, 40, 38, 36, 34, 31, 28, 24, 20, 0], S: [28, 27, 25, 23, 21, 18, 16, 13, 10, 5, 0, 0] }
};
export const maxVent = (z: Zona, o: Orient, U: number) => { const i = UVENT.findIndex(u => U <= u + 1e-9); return i < 0 ? 0 : VENTANAS[z][o][i] };
/** Provincia: [infiltración máxima a 50 Pa en renovaciones por hora (0 = sin exigencia), latitud aproximada]. */
const PROV: Record<string, [number, number]> = {
  Arica: [0, -18.5], Iquique: [0, -20.2], Tocopilla: [0, -22.1], Chañaral: [0, -26.3], 'Isla de Pascua': [0, -27.1],
  Parinacota: [4, -18.2], Tamarugal: [4, -20.3], 'El Loa': [4, -22.5], Coihaique: [4, -45.6], Aisén: [4, -45.4], 'General Carrera': [4, -46.5], 'Capitan Prat': [4, -47.3], 'Ultima Esperanza': [4, -51.7], Magallanes: [4, -53.2], 'Tierra del Fuego': [4, -53.3], 'Antártica Chilena': [4, -54.9],
  Copiapó: [5, -27.4], Limari: [5, -30.6], 'Los Andes': [5, -32.8], Valparaíso: [5, -33], Santiago: [5, -33.5], Cordillera: [5, -33.6], Maipo: [5, -33.7], Melipilla: [5, -33.7], Talagante: [5, -33.7], Cachapoal: [5, -34.2], 'Cardenal Caro': [5, -34.4], Colchagua: [5, -34.6], Talca: [5, -35.4], Concepción: [5, -36.8], Arauco: [5, -37.6], Malleco: [5, -38.2], Cautín: [5, -38.8], Valdivia: [5, -39.8], Ranco: [5, -40.2], Osorno: [5, -40.6], Llanquihue: [5, -41.4], Palena: [5, -43], Chiloe: [5, -42.5],
  Antofagasta: [8, -23.6], Huasco: [8, -28.6], Elqui: [8, -29.9], Choapa: [8, -31.6], Petorca: [8, -32.4], Quillota: [8, -32.9], 'San Felipe': [8, -32.7], 'San Antonio': [8, -33.6], 'Marga Marga': [8, -33], Chacabuco: [8, -33.2], Curico: [8, -35], Linares: [8, -35.8], Cauquenes: [8, -36], Diguillín: [8, -36.7], Punilla: [8, -36.4], Itata: [8, -36.4], 'Bío- Bío': [8, -37.5]
};
export interface Lugar { prov: string; comuna: string; zona: Zona; lim: string; ach: number; lat: number }
export const LUGARES: Lugar[] = (datos as string[][]).map(([prov, comuna, zona, lim]) => ({ prov, comuna, zona: zona as Zona, lim: lim.replace(/ MSNM/, '').replace(/(^|\s)([<>≥≤]) (\d)\.000/g, '$1$2 $3.000 m').replace(/1\.100(?! ≤)$/, '1.100 m').replace(/< 3\.000$/, '< 3.000 m'), ach: PROV[prov]?.[0] ?? 5, lat: PROV[prov]?.[1] ?? -33.5 }));
export const PROVINCIAS_SIN_DATO = [...new Set(LUGARES.filter(l => !PROV[l.prov]).map(l => l.prov))];
