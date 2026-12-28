/** Lee la huerta guardada y la casa a la que pertenece. Lo usan la página de la huerta y Organizar la obra. */
import { clon, lee, suma } from '../comun/util';
import { terreno } from '../comun/terreno';
import { elClima } from '../comun/clima';
import { CLAVE, Casa as CasaG, guardadas, manual } from '../confort/casas';
import { lenaDe } from '../calor/datos';
import { CUL, Casa, Clima, DEF, Est, LIM, MOD, Mod, TECHO, calcula } from './calculo';
import { ZONA, porLat } from './siembra';
export const G = guardadas();
const nu = (v: unknown, [a, b]: number[], d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const esClima = (c: any): c is Clima => !!c && Array.isArray(c.ll) && c.ll.length >= 365 && c.ll.length < 4000 && Array.isArray(c.et) && c.et.length == c.ll.length && [...c.ll, ...c.et].every((x: unknown) => typeof x == 'number' && isFinite(x)) && Array.isArray(c.hel) && c.hel.length == 12 && c.hel.every((x: unknown) => typeof x == 'number') && c.ano > 1900 && c.ano < 2200 && typeof c.lat == 'number';
const tmSano = (a: unknown) => Array.isArray(a) && a.length == 12 && a.every(x => typeof x == 'number' && Math.abs(x) < 60) ? a as number[] : undefined;
/** Lo guardado, con el lugar, el clima, la nieve y el viento de Mi terreno. La primera vez no hay nada elegido. */
export function sano(g: any): Est {
  const o = sano0(g), T = terreno(); if (T) { o.nieve = T.nieve; o.viento = T.viento; o.lugar = T.lugar || o.lugar; if (T.lat < 0) o.zona = Object.keys(ZONA).find(k => ZONA[k].tm == porLat(T.lat).tm) ?? o.zona } o.clima = elClima(o.clima); if (!g || typeof g != 'object') for (const k in o.hace) o.hace[k as Mod] = false; return o;
}
function sano0(g: any): Est {
  const o = clon(DEF), I = lee('instal'); o.casa = Object.keys(G)[0] ?? 'M'; if (I?.pers > 0) o.pers = Math.min(20, Math.round(I.pers)); if (!g || typeof g != 'object') return o;
  for (const k in LIM) (o as any)[k] = nu(g[k], LIM[k], (o as any)[k]); o.pers = Math.round(o.pers); o.gal = Math.round(o.gal); o.frut = Math.round(o.frut); if (g.casa == 'M' || G[g.casa]) o.casa = g.casa; if (Array.isArray(g.man) && g.man.length == 3) o.man = g.man.map((x: unknown, i: number) => nu(x, [1.5, 40], DEF.man[i])); if (typeof g.lugar == 'string') o.lugar = g.lugar.slice(0, 80); if (Object.hasOwn(ZONA, g.zona)) o.zona = g.zona; if (g.techo in TECHO) o.techo = g.techo; if (g.cub == 'alv') o.cub = 'alv'; if (g.par == 'quila') o.par = 'quila';
  if (Array.isArray(g.cul)) o.cul = g.cul.filter((x: unknown) => typeof x == 'string' && x in CUL); for (const k in MOD) if (typeof g.hace?.[k] == 'boolean') o.hace[k as Mod] = g.hace[k]; if (esClima(g.clima)) o.clima = { ...g.clima, tm: tmSano(g.clima.tm), n: String(g.clima.n ?? '').slice(0, 80) }; return o;
}
/** Techo que junta agua, visto desde arriba, y leña al año según Calefacción. */
export function casaDe(S: Est): Casa {
  const K: CasaG = S.casa == 'M' ? manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]) : G[S.casa], s = S.casa == 'M' ? null : lee(CLAVE[S.casa])?.S, cub = s?.cub, a = suma(K.sup.filter(x => x.inc < 85), x => x.area * Math.cos(x.inc * Math.PI / 180));
  const lena = lenaDe(S.casa, K) ?? 8;
  return { n: K.n, aTecho: Math.round(a), techo: cub == 'paja' ? 'paja' : cub == 'teja' || cub == 'madera' || cub == 'asfalto' ? 'teja' : 'liso', lena };
}
/** Huerta guardada y resuelta, o nada si nunca se abrió. */
export function guardada() { const g = lee('huerta'); if (!g) return null; const S = sano(g); return { S, R: calcula(S, casaDe(S)) } }
