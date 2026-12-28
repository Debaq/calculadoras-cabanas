/** Cómo es la casa guardada, para saber qué cuidar. */
import { lee } from '../comun/util';
import { CLAVE } from '../confort/casas';
import { calorDe, fuenteDe, quema } from '../calor/fuente';
import { instalDe } from '../instal/guardado';
import { DEF, OPC, Rasgos, SI } from './calculo';
export function rasgos(k: string): Rasgos {
  const o: Rasgos = { ...DEF }, S = lee(CLAVE[k])?.S ?? {}, I0 = lee('instal'), I = I0 && !I0.casa ? I0 : instalDe(k, I0), H = lee('huerta'), C = calorDe(k), fu = fuenteDe(k);
  o.techo = k == 'Y' ? 'lona' : k == 'D' ? ({ membrana: 'lona', poli: 'poli', teja: 'teja', tejuela: 'madera' } as Record<string, string>)[S.cub] ?? 'lona' : k == 'C' ? 'metal' : OPC.techo.some(x => x[0] == S.cub) ? S.cub : S.cub == 'asfalto' ? 'teja' : 'metal';
  o.ext = k == 'Y' || k == 'D' ? 'lona' : k == 'C' ? 'metal' : k == 'K' ? 'madera' : S.ext == 'piedra' ? 'piedra' : /^(fardo|adobe|tapial)$/.test(S.ext) ? 'tierra' : OPC.ext.some(x => x[0] == S.ext) ? S.ext : 'madera'; o.apoyo = k == 'B' ? 'arbol' : k == 'P' ? 'agua' : k == 'T' && S.apoyo == 'ruedas' ? 'ruedas' : S.tipoPil == 'madera' ? 'madera' : S.tipoPil || S.apoyo == 'losa' ? 'concreto' : 'madera';
  o.terraza = S.T > 0 || !!lee('escala')?.S; o.barro = S.int == 'barro' || S.rtab == 'barro'; if (I) { o.des = I.des == 'red' ? 'red' : I.des == 'seco' ? 'seco' : 'fosa'; o.gas = I.ac == 'calefon'; o.solar = I.src == 'solar'; o.pozo = I.ab == 'bomba' || I.ab == 'altura' }
  o.lluvia = H?.casa == k && H?.hace?.llu !== false; if (fu) { o.estufa = fu == 'pellet' || fu == 'paraf' ? fu : quema(fu) ? 'lena' : 'no'; if (fu == 'gas') o.gas = true } if (Array.isArray(C?.hace)) { o.bomba = C.hace.includes('bomba') || C.hace.includes('geo'); if (C.hace.some((x: string) => ['cohete', 'rusa', 'campana', 'cocina', 'masa'].includes(x))) o.estufa = 'lena' } return o;
}
export interface Est { casa: string; /** lo que la persona cambió a mano, por casa */ r: Record<string, Partial<Rasgos>>; hecho: Record<string, Record<string, string>> }
const obj = (x: any): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x);
export function sana(g: any): Est {
  const o: Est = { casa: '', r: {}, hecho: {} }; if (!obj(g)) return o; if (typeof g.casa == 'string' && /^\w$/.test(g.casa)) o.casa = g.casa;
  if (obj(g.r)) for (const c of Object.keys(g.r)) if (/^[A-Z]$/.test(c) && obj(g.r[c])) { const x: any = {}; for (const k in OPC) if (OPC[k as 'techo'].some(z => z[0] === g.r[c][k])) x[k] = g.r[c][k]; for (const [k] of SI) if (typeof g.r[c][k] == 'boolean') x[k] = g.r[c][k]; o.r[c] = x }
  if (obj(g.hecho)) for (const c of Object.keys(g.hecho)) if (/^[A-Z]$/.test(c) && obj(g.hecho[c])) o.hecho[c] = Object.fromEntries(Object.entries(g.hecho[c]).filter(([k, v]) => /^\w{1,8}$/.test(k) && typeof v == 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)).slice(0, 80)) as Record<string, string>; return o;
}
