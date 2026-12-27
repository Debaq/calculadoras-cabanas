/** Pantalla para calculadoras con un formulario de campos y sin aberturas editables: yurta, escaleras y terrazas. */
import { $, $$, clon, f, fp, num } from './util';
import { G } from './suelo';
import { Otro, Palo0, notaTengo, sanaOtros, sanaStock } from './tengo';
import { Casa, Etapa, agregaLargo, avisosHTML, barra, calculadora, cambiaLargo, campoHTML, formulario, largosHTML, lateralHTML, linea } from './app';
import type { Base } from './app';
import type { Lateral } from './lateral';

export type Op = [string | number, string, string?][];
export type Campo = [string, string, number | (() => Op), number?, number?, boolean?];
export interface Sec { t: string; abierto?: boolean; disp?: boolean; res: () => string; c?: () => Campo[] }
export const op = (o: Record<string, { n: string } | string>): (() => Op) => () => Object.entries(o).map(([k, v]) => [k, typeof v == 'string' ? v : v.n]);
export const pc = (u: number) => `${f(u * 100, 0)} %`;
interface Comun { av: { n: 'error' | 'aviso'; t: string }[]; rev: { nom: string; u: number; det: string }[]; lat: Lateral; piezas: { s: string; nom: string; n: number; l: number; corte: string; tr?: number[] }[]; compra: any; items: [string, number][]; res: { casa: number; fund: number; uso: number; nieve: number; N: number; s: number; q: number; u: number | null; as: number }; npil: number; volMad: number }
type Hereda = 'materiales' | 'area' | 'laminas' | 'camara' | 'pitchMax' | 'escena' | 'filas' | 'sinArreglo' | 'archivos' | 'clave' | 'app' | 'completa';
export interface Datos<E extends Base, M extends Comun> extends Pick<Casa<E, M>, Exclude<Hereda, 'laminas' | 'escena'>> {
  DEF: E; modelos: { id: string; n: string; d: string; s: Partial<E> }[]; modelo(s: E, rapido?: boolean): M; corrige(s: E): E;
  form: Sec[]; /** medidas con lista de largos */ largos: [string, string][]; numericas: string[]; enteras: string[]; rehace: string[]; /** campos que no cambian al elegir un modelo */ datos: string[];
  icono(d: E): string; resumen(): [string, string][]; laminas(s: E, m: M): ReturnType<Casa<E, M>['laminas']>; guia(mat: Parameters<Casa<E, M>['guia']>[0]): Etapa[]; escena(s: E, m: M, modo: string | number): ReturnType<Casa<E, M>['escena']>; dibuja(cv: HTMLCanvasElement, s: E, m: M, caras: ReturnType<Casa<E, M>['escena']>, cotas: boolean): void;
  nombre(s: E): string; ficha(s: E): string; nota: string; pone(s: E, m: M): void; extraPeso?(m: M): string;
}
export function sencilla<E extends Base, M extends Comun>(o: Datos<E, M>) {
  let S: E, M: M, capa: string = 'terminada'; const cam = () => o.form.flatMap(g => g.c?.() ?? []), LIM = (k: string) => cam().find(c => c[0] == k), as = (s: E) => s as unknown as Record<string, unknown>, disp = () => as(S).disp as Record<string, number[]>;
  const calc = () => { M = o.modelo(S); o.pone(S, M) }, usa = (s: E, m: M) => { S = s; M = m; o.pone(s, m) }, inicial = () => o.completa(clon(o.modelos[0].s));
  const conT = (s: E) => Array.isArray(as(s).stock);
  const armaForm = () => { M ??= o.modelo(S); o.pone(S, M); formulario(o.form, g => g.disp ? `<p class="nota">Marca los largos que puedes conseguir, en metros.</p>${o.largos.map(([k, t]) => largosHTML(k, t, disp()[k] ?? [], [2.4, 3.2, 4, 4.8, 6])).join('')}${conT(S) ? notaTengo(as(S) as any) : ''}` : g.c!().map(c => campoHTML(c, as(S)[c[0]])).join('')) };
  function muestra() {
    const m = M, r = m.res; $('#resumen').innerHTML = o.resumen().map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join(''); $('#avisos').innerHTML = avisosHTML(m.av); $('#zcorrige').hidden = !m.av.length;
    o.form.forEach((g, i) => { const e = $(`[data-res="${i}"]`); if (e) e.textContent = g.res() }); const mx = Math.max(0, ...m.rev.map(r => r.u)); $('#revres').textContent = mx > 1 ? 'Hay piezas que quedan cortas' : `Uso máximo ${pc(mx)}`;
    $('#revision').innerHTML = m.rev.map(r => barra(r.nom, pc(r.u), r.u, r.det)).join('') + `<p class="nota">${o.nota}</p>`; lateralHTML(m.lat);
    $('#pesores').textContent = `${f(r.casa / 1000, 1)} t${r.u === null || !m.npil ? '' : `, suelo al ${pc(r.u)}`}`;
    $('#peso').innerHTML = m.items.map(([t, v]) => linea(t, `${fp(v)} kg`)).join('') + linea('Total', `${fp(r.casa)} kg`, 'fuerte') + (m.npil ? linea('Fundación', `${fp(r.fund)} kg`) + linea('Personas y muebles', `${fp(r.uso)} kg`) + (r.nieve ? linea('Nieve', `${fp(r.nieve)} kg`) : '') + `<h3>Suelo</h3>${r.u === null ? '<p>Falta la resistencia del suelo.</p>' : barra('Presión sobre el suelo', pc(r.u), r.u, `${f(r.s, 0)} de ${f(r.q, 0)} kPa admisibles`)}` + linea('Carga del apoyo más exigido', `${fp(r.N / G)} kg`) + linea('Hundimiento estimado', `${f(r.as, 0)} mm`) : '') + (o.extraPeso?.(m) ?? '');
    const claves = [...new Set(o.modelos.flatMap(x => Object.keys(x.s)))].filter(k => k != 'nombre' && !o.datos.includes(k)); $('#modelos').innerHTML = o.modelos.map(x => { const d = o.completa(x.s), ig = claves.every(k => JSON.stringify(as(d)[k]) == JSON.stringify(as(S)[k])); return `<button data-mo="${x.id}" aria-pressed="${ig}"><svg viewBox="-32 -38 64 40" aria-hidden="true">${o.icono(d)}</svg>${x.n}<small>${x.d}</small></button>` }).join('');
  }
  /** Un respaldo es un archivo externo: solo se aceptan claves conocidas, con su tipo y dentro de los límites. */
  function sana(x: Partial<E>): E {
    const s0 = S, m0 = M, n = inicial(), src = as(x as E), nu = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
    try {
      usa(n, o.modelo(n, true)); const dn = as(n).disp as Record<string, number[]>, dx = src.disp as Record<string, unknown> | undefined; for (const k in dn) { const l = dx?.[k]; if (Array.isArray(l)) dn[k] = l.filter(v => typeof v == 'number' && v >= 1 && v <= 15).slice(0, 12) }
      for (let i = 0; i < 3; i++) { usa(n, o.modelo(n, true)); cam().forEach(c => { const k = c[0]; if (typeof c[2] == 'number') as(n)[k] = nu(src[k], c[2], c[3]!, as(n)[k] as number); else if (c[2]().some(q => q[0] === src[k])) as(n)[k] = src[k] }) }
      if (conT(n)) { as(n).stock = sanaStock(src.stock, s => s in dn) satisfies Palo0[]; as(n).otros = sanaOtros(src.otros) satisfies Otro[] } n.nombre = String(x.nombre ?? n.nombre).slice(0, 60); return n;
    } finally { if (s0) usa(s0, m0); else S = s0 }
  }
  const difiere = (n: E) => cam().filter(c => as(n)[c[0]] !== as(S)[c[0]]).map(c => { const x = (v: unknown) => typeof c[2] == 'function' ? c[2]().find(q => q[0] == v)?.[1] ?? v : typeof v == 'number' ? v.toLocaleString('es') : v; return `${c[1].replace(/ \(.*/, '')}: ${x(as(S)[c[0]])} → ${x(as(n)[c[0]])}` });
  const app = calculadora<E, M>({
    clave: o.clave, app: o.app, archivos: o.archivos, S: () => S, pon: s => { S = s; if (M) calc() }, M: () => M, calcula: calc, inicial, completa: x => ({ ...sana(x), cotas: x.cotas !== false, cotasPl: x.cotasPl !== false }), sana, modelo: s => o.modelo(s), materiales: o.materiales, area: o.area, armaForm, muestra, laminas: () => o.laminas(S, M), guia: o.guia,
    cortes: () => ({ compra: M.compra, orden: o.largos.map(x => x[0]), piezas: M.piezas, nom: k => o.largos.find(x => x[0] == k)![1], clave: p => p.nom + p.l, nota: p => { const q = p as M['piezas'][0]; return [q.corte == 'Recto' ? '' : q.corte, q.tr ? `En tramos de ${q.tr.map(x => f(x)).join(' + ')} m` : ''].filter(Boolean).join('. ') } }),
    camara: o.camara, pitchMax: o.pitchMax, escena: m => o.escena(S, M, m), pinta: (cv, c, k) => o.dibuja(cv, S, M, c, k), capa: () => capa, ponCapa: c => { capa = c },
    titulo: () => `${S.nombre}: ${o.nombre(S)}`, ficha: o.ficha, filas: o.filas, corrige(s) { const n = o.corrige(s); return { S: n, cambios: difiere(n), avisos: o.modelo(n).av.length } }, sinArreglo: o.sinArreglo,
    modelos(id) { const m = o.modelos.find(x => x.id == id)!, s = o.completa({ ...Object.fromEntries(['nombre', 'cotas', 'cotasPl', 'disp', 'stock', 'otros', 'suelo', 'qSuelo', 'viento', 'nieve', 'zsis', 'tsis', 'merma', 'conc', ...o.datos].filter(k => k in o.DEF).map(k => [k, clon(as(S)[k])])), ...clon(m.s), nombre: S.nombre } as Partial<E>); return { S: o.corrige(s), tit: `Modelo ${m.n} cargado.` } }
  });
  const F = $('#form');
  F.addEventListener('input', e => {
    const t = e.target as HTMLInputElement, k = t.dataset.k; if (!k) return;
    if (t.tagName == 'SELECT') { as(S)[k] = o.numericas.includes(k) ? +t.value : t.value; if (o.rehace.includes(k)) { calc(); app.armaForm() } }
    else { const L = LIM(k)!, a = as(S)[k], n = num(t.value, [L[2] as number, L[3]!]); if (n === null) return; as(S)[k] = o.enteras.includes(k) ? Math.round(n) : n; if (o.rehace.includes(k) && !a != !n) { calc(); app.armaForm(); $<HTMLInputElement>(`#form input[type=${t.type}][data-k=${k}]`)?.focus() } else $$<HTMLInputElement>(`#form [data-k="${k}"]`).forEach(q => { if (q != t) q.value = String(as(S)[k]) }) }
    app.limpia(); app.actualiza();
  });
  F.addEventListener('change', e => { const t = e.target as HTMLInputElement, d = t.dataset; if (d.otro) { if (agregaLargo(disp(), d.otro, t.value)) { app.armaForm(); app.actualiza() } } else if (d.k && t.type == 'number') t.value = String(as(S)[d.k]) });
  F.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('button'); if (b?.dataset.dk) { cambiaLargo(disp(), b.dataset.dk, +b.dataset.l!); app.armaForm(); app.actualiza() } });
  app.arranca(); return app;
}
/** Piezas de una etapa de la guía, agrupadas por nombre y largo. */
export const agrupa = (piezas: { nom: string; l: number; n: number }[], re: RegExp): [string, string][] => { const g = new Map<string, number>(); piezas.filter(p => re.test(p.nom)).forEach(p => { const k = `${p.nom}, ${f(p.l, 3)} m`; g.set(k, (g.get(k) ?? 0) + p.n) }); return [...g].map(([k, n]) => [k, String(n)]) };
