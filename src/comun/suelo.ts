/** Fundación y suelo, común a todas las casas. */
export const CONC = 2400, G = .00981; // kg/m³, kN por kg
/** q: presión admisible en kPa (grava, arena y arcilla según tabla 1806.2 del IBC); E: rigidez en MPa, valores bajos de los rangos usuales. */
export const SUELOS: Record<string, { n: string; q: number; E: number }> = {
  nose: { n: 'No lo sé (valor prudente)', q: 50, E: 8 }, grava: { n: 'Grava o grava arenosa', q: 144, E: 60 },
  arena: { n: 'Arena, o arena con limo o arcilla', q: 96, E: 15 }, arcilla: { n: 'Arcilla o limo firme', q: 72, E: 15 },
  roca: { n: 'Roca sana', q: 190, E: 1000 }, blando: { n: 'Blando, orgánico o relleno', q: 0, E: 3 }
};
export interface Pilote { B: number; vEnt: number; d: number; t: number; hondo: number; largo: number; post?: number; area: number; vConc: number; vPre?: number; kg: number; kgPieza: number }
export interface DatosPilote { tipoPil: string; base: number; dPil: number; hPil: number; ePil: number; /** diámetro del poste de madera */ dMad?: number }
/** Medidas, volumen y peso de un apoyo: madera en concreto, concreto vaciado, prefabricado o dado superficial. */
export function pilote(S: DatosPilote): Pilote {
  const B = S.tipoPil == 'dado' ? Math.min(.6, S.base) : S.base, h = S.hPil, e = S.ePil, q = Math.PI / 4;
  if (S.tipoPil == 'madera') { const dm = S.dMad ?? .15, d2 = dm == .15 ? .0225 : dm * dm, vc = Math.max(0, q * e * (B * B - d2)); return { B, vEnt: q * e * B * B, d: dm, t: 0, hondo: e, largo: h + e, area: q * B * B, vConc: vc, kgPieza: q * d2 * (h + e) * 600, kg: q * d2 * (h + e) * 600 + vc * CONC } }
  if (S.tipoPil == 'dado') { const v = .4 / 3 * (B * B + .04 + .2 * B), post = Math.max(0, h - .25); return { B, vEnt: .15 * B * B * .8, d: .2, t: .4, hondo: .15, largo: .4, post, area: B * B, vConc: 0, vPre: v, kgPieza: v * CONC, kg: v * CONC + post * .0081 * 600 } }
  const d = S.dPil, t = Math.max(.2, Math.ceil((B - d) / 2 * 20 - 1e-6) / 20), largo = h + Math.max(0, e - t), pre = S.tipoPil == 'prefab', sec = pre ? d * d : q * d * d, v = sec * largo;
  return { B, vEnt: B * B * t + sec * Math.max(0, e - t), d, t, hondo: e, largo, area: B * B, vConc: B * B * t + (pre ? 0 : v), vPre: pre ? v : 0, kgPieza: v * CONC, kg: (v + B * B * t) * CONC };
}
/** Resistencia admisible: la del estudio de suelo si existe, si no la del tipo. Cero = no se puede suponer. */
export const admisible = (S: { suelo: string; qSuelo: number }) => S.qSuelo > 0 ? S.qSuelo : SUELOS[S.suelo].q;
/** Hundimiento inmediato en mm bajo una base de ancho B con presión s. */
export const hundimiento = (s: number, B: number, suelo: string) => s * B * .91 * .82 / SUELOS[suelo].E;
