/** Todo lo que las calculadoras de casas comparten en pantalla: materiales y costos, cortes, planos, guía, versiones, copias, terreno e impresión.
 *  Cada casa entrega su cálculo, sus dibujos y su formulario. */
import { $, $$, baja, clon, esc, f, fp, graba, lee, num, toast } from './util';
import { Compra, Tira } from './cortes';
import { Grupo, adopta, mezcla, ponPrecio, precio, relee, todos } from './precios';
import type { Lateral } from './lateral';
import { CARGAS, Cargas, copiaCargas, distinto, ponTerreno, terreno } from './terreno';
import { SUELOS } from './suelo';
import { olvidaCalor, textoCalor } from './calor3d';
import { comparte, recibe } from './compartir';
import { BDEF, Costos, EXTRAS, costos } from './presupuesto';
import { cant } from './cantidad';
import { Datos as DatosU, Union, deGuia, uniones } from '../uniones/fichas';
import { botonesUnion, escuchaUniones, fichaUnion } from '../uniones/ver';
import { Camara, Cara, girable } from './tres';

export interface Base extends Cargas { nombre: string; cotas: boolean; cotasPl: boolean }
export interface Aviso { n: 'error' | 'aviso'; t: string }
export interface Lamina { t: string; d: (cw: number) => string; nota?: string; pie?: string }
/** `n`: etapa que se dibuja en 3D; `zz`: piezas; `ii`: materiales (el tercer dato marca los que son de toda la obra). */
export interface Etapa { n: number; t: string; p: string[]; ojo?: string | null; zz: [string, string, boolean?][]; ii: [string, string, boolean?][] }
export interface Pieza { s: string; nom: string; l: number; n: number }
export interface Cortes<P extends Pieza = Pieza> { compra: Record<string, Compra<any>>; orden: string[]; piezas: P[]; nom: (s: string) => string; intro?: string; col?: string; nota?: (p: P) => string; clave?: (p: P) => string; tinte?: (nom: string) => string; rotulo?: (nom: string) => string }
export interface Presupuesto { mat: number; falta: number; tot: number; total: number; area: number; l: [string, number][] }
export interface Version<E, M> { n: string; S: E; m: M; q: Presupuesto }
export type Mejor = 'min' | 'max' | undefined;
export type Fila<E, M> = [string, (x: Version<E, M>) => any, (v: any) => string, Mejor?];
interface Proy<E> { id: string; n: string; f: string; S: E; cmp: boolean }

export interface Casa<E extends Base, M> {
  /** clave en localStorage */ clave: string; /** marca de las copias de seguridad */ app: string; /** nombres de archivo */ archivos: { copia: string; csv: string };
  S(): E; pon(s: E): void; M(): M; calcula(): void;
  inicial(): E; completa(x: Partial<E>): E; /** limpia un proyecto que viene de un archivo */ sana(x: any): E;
  modelo(s: E): M; materiales(s: E, m: M): Grupo[]; area(m: M): number;
  armaForm(): void; muestra(): void; /** al cambiar de proyecto */ alCambiar?(): void;
  laminas(): Lamina[]; cortes(): Cortes | null; guia(mat: Grupo[]): Etapa[]; etapaPiezas?: string;
  camara: Camara; pitchMax: number; escena(modo: string | number): Cara[]; pinta(cv: HTMLCanvasElement, caras: Cara[], cotas: boolean): void; capa(): string; ponCapa(c: string): void;
  titulo(): string; ficha(s: E): string; filas: Fila<E, M>[];
  corrige(s: E): { S: E; cambios: string[]; avisos: number }; sinArreglo: string; modelos(id: string): { S: E; tit: string } | null;
}
const UNI: Record<string, string> = { un: 'unidad', rollos: 'rollo', paquetes: 'paquete', sacos: 'saco', L: 'litro', planchas: 'plancha' };
export { cant };
const boton = (e: Event) => (e.target as Element).closest<HTMLElement>('button');
/** Cantidad de cada material para una etapa de la guía. */
export const deLista = (mat: Grupo[], ids: string[], total: string[] = []): Etapa['ii'] => [...new Set(ids)].flatMap(id => { const x = mat.flatMap(g => g.i).find(x => x.id == id); return x ? [[x.nom, cant(x), total.includes(id)] as [string, string, boolean]] : [] });
export const opciones = (a: any[][], sel: unknown) => a.map(([v, t]) => `<option value="${v}" ${v == sel ? 'selected' : ''}>${t}</option>`).join('');
/** Un campo del formulario: [clave, etiqueta, mínimo | opciones | 'texto', máximo, paso, con deslizador]. Las opciones pueden llevar grupo. */
export function campoHTML([k, et, a, b, p, r]: any[], v: unknown) {
  if (a == 'texto') return `<div class="campo ancho"><label for="i-${k}">${et}</label><input id="i-${k}" data-k="${k}" value="${esc(v)}" autocomplete="off"></div>`;
  if (typeof a != 'number') { const op: any[][] = typeof a == 'function' ? a() : a; return `<div class="campo ancho"><label for="i-${k}">${et}</label><select id="i-${k}" data-k="${k}">${[...new Set(op.map(x => x[2]))].map(gr => { const h = opciones(op.filter(x => x[2] == gr), v); return gr ? `<optgroup label="${gr}">${h}</optgroup>` : h }).join('')}</select></div>` }
  return `<div class="campo"><label for="i-${k}">${et}</label><input id="i-${k}" type="number" inputmode="decimal" data-k="${k}" min="${a}" max="${b}" step="any" value="${v}">${r ? `<input type="range" aria-label="${et}" data-k="${k}" min="${a}" max="${b}" step="${p}" value="${v}">` : ''}</div>`;
}
/** Formulario por secciones plegables; conserva las que el usuario dejó abiertas. */
export function formulario<G extends { t: string; abierto?: boolean }>(secs: G[], cuerpo: (g: G) => string) {
  const ab = $$<HTMLDetailsElement>('#form > details').map(d => d.open);
  $('#form').innerHTML = secs.map((g, i) => `<details ${(ab.length ? ab[i] : g.abierto) ? 'open' : ''}><summary>${g.t}<small data-res="${i}"></small></summary><div class="cuerpo">${cuerpo(g)}</div></details>`).join('');
}
export const muestraCampo = (id: string, si: boolean) => { const e = $('#i-' + id)?.closest<HTMLElement>('.campo'); if (e) e.hidden = !si };
export const avisosHTML = (av: Aviso[]) => [...av].sort((a, b) => +(b.n == 'error') - +(a.n == 'error')).map(a => `<li class="${a.n}"><b>${a.n == 'error' ? 'Corregir: ' : 'Revisar: '}</b>${a.t}</li>`).join('');
export const linea = (t: string, v: string, cl = '') => `<div class="linea ${cl}"><span>${t}</span><span>${v}</span></div>`;
/** Panel «Viento y sismo», igual en todas las casas. */
export function lateralHTML(L: Lateral) {
  const m = L.rev.filter(r => r.u > 1).length; $('#latres').textContent = m ? `${m} por ajustar` : 'Dentro de los límites orientativos';
  $('#lateral').innerHTML = L.lin.map(([t, v]) => linea(t, v)).join('') + L.rev.map(r => barra(r.nom, `${f(r.u * 100, 0)} %`, r.u, r.det)).join('') + '<p class="nota">Sismo según NCh433 con el coeficiente máximo, que corresponde a casas bajas y rígidas. No revisa cada unión ni la torsión de plantas irregulares. La estructura definitiva la calcula un profesional.</p>';
}
export const barra = (t: string, v: string, u: number, det = '') => `<div class="uso ${u > 1 ? 'pasa' : ''}"><div class="cab"><span>${t}</span><span class="val">${v}</span></div><div class="riel"><i style="width:${Math.min(100, u * 100)}%"></i></div>${det ? `<div class="nota">${det}</div>` : ''}</div>`;
/** Botones para marcar los largos que se consiguen de una medida. */
export function largosHTML(k: string, t: string, v: number[], base: number[], ancho = false) {
  return `<div class="dfila"${ancho ? ' style="grid-template-columns:1fr"' : ''}><b>${t}</b><div class="chips">${[...new Set([...base, ...v])].sort((a, b) => a - b).map(l => `<button type="button" class="chip" data-dk="${k}" data-l="${l}" aria-pressed="${v.includes(l)}" aria-label="${t} de ${l} m">${l.toLocaleString('es')}</button>`).join('')}<input type="number" inputmode="decimal" step="any" min="1" max="15" placeholder="otro" data-otro="${k}" aria-label="Otro largo de ${t}, en metros"></div></div>`;
}
/** Marca o desmarca un largo disponible. */
export const cambiaLargo = (disp: Record<string, number[]>, k: string, l: number) => { const a = disp[k] || []; disp[k] = a.includes(l) ? a.filter(x => x != l) : [...a, l].sort((x, y) => x - y) };
export const agregaLargo = (disp: Record<string, number[]>, k: string, txt: string) => { const n = num(txt, [1, 15]); if (n === null) return false; const l = Math.round(n * 100) / 100, a = disp[k] || []; if (!a.includes(l)) disp[k] = [...a, l].sort((x, y) => x - y); return true };


/** Abre un plano a pantalla completa, más grande que la pantalla, para recorrerlo con el dedo. */
function amplia(dib: Element) {
  const d = document.createElement('dialog'), cerrar = () => d.close(); d.className = 'visor'; d.setAttribute('aria-label', 'Plano ampliado'); d.innerHTML = `<div class="mandos"><button class="boton" data-v="-1" aria-label="Alejar">−</button><button class="boton" data-v="1" aria-label="Acercar">+</button><button class="boton fuerte" data-v="0">Cerrar</button></div><div class="hoja">${dib.innerHTML}</div>`; document.body.append(d);
  const h = d.querySelector<HTMLElement>('.hoja')!, g = h.querySelector('svg')!, vb = g.viewBox.baseVal; let k = 1; g.removeAttribute('style');
  const pon = (n: number) => { const cx = (h.scrollLeft + h.clientWidth / 2) / h.scrollWidth, cy = (h.scrollTop + h.clientHeight / 2) / h.scrollHeight; k = Math.min(6, Math.max(1, n)); g.style.width = `${Math.min(h.clientWidth, h.clientHeight * vb.width / vb.height) * k}px`; h.scrollLeft = cx * h.scrollWidth - h.clientWidth / 2; h.scrollTop = cy * h.scrollHeight - h.clientHeight / 2 };
  d.onclick = e => { const v = (e.target as Element).closest<HTMLElement>('[data-v]')?.dataset.v; if (v == '0') cerrar(); else if (v) pon(v == '1' ? k * 1.4 : k / 1.4) }; d.onclose = () => d.remove(); d.showModal(); pon(1); pon(innerWidth < 1000 ? 2 : 1.4);
}
export function calculadora<E extends Base, M>(o: Casa<E, M>) {
  let P: Record<string, number> = {}, B: Costos = { ...BDEF }, Pr: Proy<E>[] = [], Mat: Grupo[] = [], G: Etapa[] = [], etapa = 1, caras: Cara[] = [], carasG: Cara[] = [], previo: E | null = null, imprimiendo = false, pend = false, matViejo = true, espera = 0;
  const guardar = () => graba(o.clave, { S: o.S(), P, B }), guardaProy = () => graba(o.clave + '-proy', Pr), din = (v: number) => `${esc(B.mon)} ${fp(v)}`.trim(), visible = () => $$('.der .panel').find(p => p.classList.contains('activo'))?.id;

  /* ---- 3D ---- */
  const pinta3D = () => o.pinta($<HTMLCanvasElement>('#lienzo'), caras, o.S().cotas), pintaGuia = () => o.pinta($<HTMLCanvasElement>('#lienzo2'), carasG, false);
  const vista = () => { olvidaCalor(); caras = o.escena(o.capa()); const t = String(o.capa()).startsWith('dentro') ? textoCalor() : ''; let e = document.getElementById('calor3'); if (t && !e) { e = document.createElement('p'); e.id = 'calor3'; e.className = 'nota'; $('#lienzo').after(e) } if (e) { e.textContent = t; e.hidden = !t } pinta3D() };

  /* ---- materiales y costos ---- */
  /** La lista se calcula solo si algo cambió desde la última vez. */
  const mat = () => { if (matViejo) { Mat = o.materiales(o.S(), o.M()); adopta(Mat, P); matViejo = false } return Mat };
  function listaMat() {
    mat();
    $('#lista').innerHTML = Mat.map((g, i) => `<div class="grupo"><h3>${g.t}<span data-sub="${i}"></span></h3>${g.i.map(x => `<div class="item"><div>${x.nom}${x.det ? `<div class="det">${x.det}</div>` : ''}</div><div class="cant">${cant(x)}</div>${x.own ? '' : `<div class="precio"><label for="p-${x.id}">Precio por ${UNI[x.u] || x.u}</label><input id="p-${x.id}" type="number" inputmode="decimal" min="0" step="any" data-precio="${x.id}" placeholder="$ por ${UNI[x.u] || x.u}" value="${precio(x, P) || ''}"><output data-imp="${x.id}"></output></div>`}</div>`).join('')}</div>`).join('');
    totales();
  }
  const guardaVersion = (n: string) => { Pr.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n, f: new Date().toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }), S: clon(o.S()), cmp: Pr.filter(p => p.cmp).length < 2 }); return guardaProy() };
  function presupuesto(mat: Grupo[], m: M): Presupuesto {
    const it = mat.flatMap(g => g.i).filter(x => !x.own), area = o.area(m), { mat: t, mo, imp, tax, total } = costos(mat, area, B, x => precio(x, P));
    return { mat: t, falta: it.filter(x => !precio(x, P)).length, tot: it.length, total, area, l: ([['Materiales', t], ...EXTRAS.map(([k, n]) => [n, k == 'mo' ? mo : B[k]]), [`Imprevistos (${B.imp} %)`, imp], [`Impuestos (${B.tax} %)`, tax]] as [string, number][]).filter((x, i) => !i || x[1]) };
  }
  function otrosHTML() {
    const c = (k: keyof Costos, t: string) => `<div class="moneda"><label for="b-${k}">${t}</label><input id="b-${k}" type="number" inputmode="decimal" min="0" step="any" data-b="${k}" value="${B[k] || ''}"></div>`;
    $('#otros').innerHTML = `<div class="moneda"><label for="b-mon">Símbolo de moneda</label><input id="b-mon" data-b="mon" maxlength="5" value="${esc(B.mon)}"></div>
  <div class="moneda"><label for="b-mt">Mano de obra se calcula</label><select id="b-mt" data-b="mt">${opciones([['m2', 'Por m² interior'], ['pct', '% de materiales'], ['fijo', 'Monto total']], B.mt)}</select></div>` + EXTRAS.map(([k, t]) => c(k, t)).join('') + c('imp', 'Imprevistos (%)') + c('tax', 'Impuestos (%), si los precios no los incluyen');
  }
  function totales() {
    Mat.forEach((g, i) => { let s = 0; g.i.forEach(x => { if (x.own) return; const v = x.c * precio(x, P), e = $(`[data-imp="${CSS.escape(x.id)}"]`); s += v; if (e) e.textContent = v ? din(v) : '' }); $(`[data-sub="${i}"]`).textContent = s ? din(s) : '' });
    const q = presupuesto(Mat, o.M());
    $('#presup').innerHTML = q.l.map(([t, v]) => linea(t, din(v))).join('') + linea('Total', din(q.total), 'fuerte') + linea('Costo por m² interior', din(q.total / q.area)) + (q.falta ? `<p class="nota">Faltan ${q.falta} de ${q.tot} precios, así que el total real será mayor.</p>` : '');
    $('#faltan').textContent = q.falta ? `Total parcial, faltan ${q.falta} precios` : 'Total'; $('#total').textContent = din(q.total);
  }

  /* ---- plan de cortes ---- */
  function cortesHTML() {
    const c = o.cortes(); if (!c) { $('#cortesbody').innerHTML = ''; return } const LM = Math.max(...Object.values(c.compra).flatMap(x => x.bs.map(b => b.cap)));
    $('#cortesbody').innerHTML = (c.intro ?? '') + c.orden.filter(s => c.compra[s]).map(s => {
      const q = c.compra[s], pat = new Map<string, { b: Tira<any>; n: number }>(), ag = new Map<string, Pieza>(), tuyas = q.bs.filter(b => b.own).length, nom = c.nom(s);
      q.bs.forEach(b => { const k = (b.own ? 'o' : '') + b.cap + '|' + b.ps.map(p => p.l.toFixed(3)).join('|'), x = pat.get(k); x ? x.n++ : pat.set(k, { b, n: 1 }) });
      c.piezas.filter(p => p.s == s).forEach(p => { const k = c.clave?.(p) ?? p.nom + p.l, x = ag.get(k); x ? x.n += p.n : ag.set(k, { ...p }) });
      return `<div class="grupo"><h3>${nom[0].toUpperCase() + nom.slice(1)}<span>${q.bs.length - tuyas} a comprar${tuyas ? `, ${tuyas} tuyas` : ''}</span></h3><p class="nota">Aprovechamiento ${f(q.util / q.tot * 100, 0)} %, sobrante ${f(q.tot - q.util, 1)} m</p>
    <div class="desliza"><table><thead><tr><th class="n">Cant.</th><th class="n">Largo</th><th>${c.col ?? 'Pieza y corte'}</th></tr></thead><tbody>${[...ag.values()].sort((a, b) => b.l - a.l).map(p => { const n = c.nota?.(p); return `<tr><td class="n">${p.n}</td><td class="n">${f(p.l, 3)}</td><td>${p.nom}${n ? `<div class="nota">${n}</div>` : ''}</td></tr>` }).join('')}</tbody></table></div>
    <h3>Cómo cortar</h3>${[...pat.values()].sort((a, b) => b.n - a.n).map(({ b, n }) => `<div class="patron"><div class="cab"><b>${n} × ${f(b.cap, 1)} m${b.own ? ' de las tuyas' : ''}</b><span class="nota">sobra ${f(Math.max(0, b.cap - b.uso))}</span></div><div class="tabla" style="width:${b.cap / LM * 100}%">${b.ps.map(p => `<i style="width:${p.l / b.cap * 100}%${c.tinte?.(p.nom) ?? ''}" title="${p.nom} ${f(p.l, 3)} m">${p.l / LM > .1 ? (c.rotulo?.(p.nom) ?? '') + f(p.l) : ''}</i>`).join('')}</div></div>`).join('')}</div>`;
    }).join('');
  }

  /* ---- planos ---- */
  function dibujaPlanos() {
    if (!$('#planos').offsetParent && !imprimiendo) return; const cw = imprimiendo ? 600 : Math.min(640, Math.max(280, $('#planos').clientWidth - 40)), L = o.laminas();
    $('#laminas').innerHTML = L.map((l, i) => `<article class="lamina"><div class="dib">${l.d(cw)}</div><div class="cajetin"><div><b>${l.t}</b><span>${esc(o.S().nombre)}${l.nota ? '. ' + l.nota : ''}</span></div><div class="num"><span>Lámina</span><b>${i + 1}/${L.length}</b></div></div><div class="pie">${l.pie ?? ''}<button class="boton" data-svg="${esc(l.t)}">Descargar SVG</button></div></article>`).join('');
  }

  /* ---- guía de armado ---- */
  let U: Union[] = [];
  const datosU = (): DatosU => { const M = o.M() as any; return { mat: Mat, pz: M.piezas ?? [], clavosT: M.clavosT, fij: M.fij } };
  function etapaHTML(e: Etapa, i: number) {
    const L = (a: Etapa['ii']) => `<ul>${a.map(([t, c, tot]) => `<li><span>${t}${tot ? ' <span class="nota">(total de la obra)</span>' : ''}</span><b>${c}</b></li>`).join('')}</ul>`, du = deGuia(U, e.t, G.map(x => x.t));
    return `<div class="etapa"><h2>${i + 1}. ${e.t}</h2><ol>${e.p.map(x => `<li>${x}</li>`).join('')}</ol>${e.ojo ? `<div class="ojo">${e.ojo}</div>` : ''}${e.zz.length ? `<h3>${o.etapaPiezas ?? 'Piezas'}</h3>${L(e.zz)}` : ''}${e.ii.length ? `<h3>Materiales</h3>${L(e.ii)}` : ''}${du.length ? `<div class="solo"><h3>Uniones</h3>${botonesUnion(du)}</div>` : ''}</div>`;
  }
  function guiaHTML() {
    G = o.guia(mat()); U = uniones(datosU()); etapa = Math.max(1, Math.min(etapa, G.length));
    $('#pasos').innerHTML = G.map((e, i) => `<button data-et="${i + 1}" class="${i + 1 < etapa ? 'hecho' : ''}" ${i + 1 == etapa ? 'aria-current="step"' : ''} aria-label="Etapa ${i + 1}: ${e.t}">${i + 1}</button>`).join('');
    $('#etapa').innerHTML = etapaHTML(G[etapa - 1], etapa - 1); $<HTMLButtonElement>('#ant').disabled = etapa == 1; $<HTMLButtonElement>('#sig').disabled = etapa == G.length;
    if (imprimiendo) $('#guiaimp').innerHTML = G.map(etapaHTML).join('') + (U.length ? `<h2>Uniones</h2>${U.map(u => fichaUnion(u, datosU(), 340)).join('')}` : '');
    if ($('#armado').offsetParent) { carasG = o.escena(G[etapa - 1].n); pintaGuia() }
  }

  /* ---- versiones guardadas ---- */
  const borrar: Record<string, boolean> = {};
  function proyHTML() {
    $('#listaproy').innerHTML = Pr.length ? `<div class="grupo">${Pr.map(p => `<div class="proy"><input type="checkbox" data-cmp="${p.id}" ${p.cmp ? 'checked' : ''} aria-label="Comparar ${esc(p.n)}"><div><b>${esc(p.n)}</b><div class="nota">${o.ficha(p.S)}. ${esc(p.f)}</div></div><div class="botones"><button class="boton" data-abre="${p.id}">Abrir</button><button class="boton" data-borra="${p.id}">${borrar[p.id] ? 'Toca otra vez para borrar' : 'Borrar'}</button></div></div>`).join('')}</div>` : '<p>Todavía no hay versiones guardadas.</p>';
    const el = Pr.filter(p => p.cmp), z = $('#comparacion'); if (!el.length) { z.innerHTML = ''; return }
    const c: Version<E, M>[] = [{ n: 'Actual', S: o.S() }, ...el].map(p => { const m = o.modelo(p.S); return { n: p.n, S: p.S, m, q: presupuesto(o.materiales(p.S, m), m) } }), hay = c.some(x => x.q.total > 0), id = (x: unknown) => String(x);
    const fila = ([t, g, fm, mejor]: Fila<E, M>) => { const v = c.map(g), b = mejor ? Math[mejor](...v) : null, dif = new Set(v.map(x => typeof x == 'number' ? x.toFixed(2) : x)).size > 1; return `<tr><td>${t}</td>${v.map(x => `<td class="${dif && b !== null && Math.abs(x - b) < .005 ? 'mejor' : ''}">${fm(x)}</td>`).join('')}</tr>` };
    const costo: Fila<E, M>[] = hay ? [['Costo total', x => x.q.total, din, 'min'], ['Costo por m²', x => x.q.total / x.q.area, din, 'min'], ['Precios que faltan', x => x.q.falta, id]] : [];
    z.innerHTML = `<h3>Comparación</h3><div class="grupo desliza"><table class="compara"><thead><tr><th></th>${c.map(x => `<th>${esc(x.n)}</th>`).join('')}</tr></thead><tbody>${[...o.filas, ...costo, ['Avisos', x => (x.m as { av: unknown[] }).av.length, id, 'min'] as Fila<E, M>].map(fila).join('')}</tbody></table></div><p class="nota">${hay ? 'Los costos usan los mismos precios para todas las versiones. Solo se pueden comparar bien cuando no faltan precios.' : 'Escribe precios en Materiales para comparar también los costos.'}</p>`;
  }

  /* ---- terreno compartido ---- */
  function terrenoHTML() {
    const t = terreno(), S = o.S(), d = t ? distinto(S, t) : [], v = (x: Cargas, k: typeof CARGAS[number]) => k == 'suelo' ? SUELOS[x.suelo].n : k == 'qSuelo' ? x.qSuelo ? `${f(x.qSuelo, 0)} kPa` : 'la del tipo' : k == 'zsis' ? x.zsis : k == 'tsis' ? `tipo ${x.tsis}` : `${f(x[k])} kPa`, NT = { zsis: 'Zona sísmica', tsis: 'Suelo ante sismos', suelo: 'Suelo', qSuelo: 'Resistencia', viento: 'Viento', nieve: 'Nieve' };
    $('#terrenores').textContent = !t ? 'Sin guardar' : d.length ? 'Distinto al de este proyecto' : 'Igual al de este proyecto';
    $('#terreno').innerHTML = (t ? `<p>${t.lugar ? `<b>${esc(t.lugar)}</b>. ` : ''}${d.length ? 'Cambia respecto de este proyecto:' : 'Este proyecto usa los datos de tu terreno.'}</p>${d.map(k => linea(NT[k], `${v(S, k)} → ${v(t, k)}`)).join('')}` : '<p>Guarda aquí suelo, viento, nieve y sismo para usarlos en todas las calculadoras.</p>') + `<div class="botones">${d.length ? '<button type="button" class="boton fuerte" data-terreno="usa">Usar los de mi terreno</button>' : ''}${!t || d.length ? '<button type="button" class="boton" data-terreno="guarda">Guardar los de este proyecto</button>' : ''}</div><p class="nota">La comuna y estos datos también se editan en la <a href="./#terreno">portada</a>.</p>`;
  }

  /* ---- vista simple: modelo, tamaño y resultado; lo demás queda en una lista ---- */
  let corta = false; const M0 = $('#medidas'), grupos = () => [...$$<HTMLDetailsElement>('#form > details').slice(1), ...$$<HTMLDetailsElement>('#medidas>details')].filter(d => !d.hidden && !d.querySelector('#modelos'));
  function restoHTML() {
    $('#resto').innerHTML = !corta ? '' : `<h3>Lo demás ya está resuelto</h3><p class="nota">Son valores de partida. Toca una línea para cambiarla.</p>${grupos().map((d, i) => `<button type="button" data-det="${i}"><b>${esc(d.querySelector('summary')!.firstChild!.textContent!.trim())}</b><span>${esc(d.querySelector('small')?.textContent ?? '')}</span></button>`).join('')}`;
  }
  function modoVista(c: boolean, guarda = true) { corta = c; M0.classList.toggle('corta', c); $$('#vista button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.vista == 'simple') == c))); if (guarda) graba('vista', c ? 'simple' : 'todo'); restoHTML() }
  function armaVista(nuevo: boolean) {
    const a = document.createElement('div'), r = document.createElement('div'); a.id = 'vista'; a.className = 'seg'; a.innerHTML = '<button type="button" data-vista="simple">Lo principal</button><button type="button" data-vista="todo">Todos los detalles</button>'; r.id = 'resto'; $('#form').before(a); $('#form').after(r); const v = lee('vista'); modoVista(v == 'simple' || v != 'todo' && nuevo, false);
    a.onclick = e => { const b = boton(e); if (b) modoVista(b.dataset.vista == 'simple') };
    r.onclick = e => { const b = boton(e); if (!b) return; const d = grupos()[+b.dataset.det!]; modoVista(false); d.open = true; d.scrollIntoView({ block: 'start' }); d.querySelector('summary')!.focus({ preventScroll: true }) };
  }

  /* ---- ciclo ---- */
  const marcaCotas = () => $$('[data-cotas]').forEach(b => b.setAttribute('aria-pressed', String(!!o.S()[b.dataset.cotas as 'cotas' | 'cotasPl'])));
  const armaForm = () => { o.armaForm(); $<HTMLInputElement>('#nombre').value = o.S().nombre; marcaCotas() };
  // cada panel se arma solo cuando se ve; los demás quedan pendientes hasta que se abran
  const PANEL: Record<string, () => void> = { planos: dibujaPlanos, vlista: listaMat, vcortes: cortesHTML, armado: guiaHTML, proyectos: proyHTML }, viejos = new Set<string>();
  const pintaPanel = () => { const v = visible(), k = v == 'materiales' ? $('#vcortes').hidden ? 'vlista' : 'vcortes' : v; if (k && viejos.delete(k)) PANEL[k]?.() };
  /** Con `escribiendo`, el panel de al lado (PC) espera una pausa. */
  function render(escribiendo = false) { o.calcula(); matViejo = true; o.muestra(); vista(); terrenoHTML(); restoHTML(); guardar(); for (const k in PANEL) viejos.add(k); clearTimeout(espera); if (escribiendo) espera = window.setTimeout(pintaPanel, 90); else pintaPanel() }
  const actualiza = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; render(true) }) };
  const limpia = () => { $('#cambios').innerHTML = '' };
  const muestraCambios = (tit: string, li: string[] = []) => { $('#cambios').innerHTML = `<b>${tit}</b>${li.length ? `<ul>${li.map(x => `<li>${x}</li>`).join('')}</ul>` : '<br>'}<button class="boton" data-deshacer>Deshacer</button>` };
  const recuerda = () => { previo = clon(o.S()) };
  function aplica(n: E, tit: string, li: string[] = []) { recuerda(); o.pon(n); o.alCambiar?.(); armaForm(); render(); muestraCambios(tit, li) }

  /* ---- eventos ---- */
  function eventos() {
    girable($<HTMLCanvasElement>('#lienzo'), o.camara, o.pitchMax, pinta3D); girable($<HTMLCanvasElement>('#lienzo2'), o.camara, o.pitchMax, pintaGuia);
    $('#nombre').addEventListener('input', e => { o.S().nombre = (e.target as HTMLInputElement).value; actualiza() });
    $('#lista').addEventListener('input', e => { const t = e.target as HTMLInputElement, x = Mat.flatMap(g => g.i).find(x => x.id == t.dataset.precio); if (!x) return; ponPrecio(x, parseFloat(t.value), P); totales(); guardar() });
    $('#otros').addEventListener('input', e => { const t = e.target as HTMLInputElement, k = t.dataset.b as keyof Costos; if (!k) return; Object.assign(B, { [k]: k == 'mon' || k == 'mt' ? t.value : Math.max(0, parseFloat(t.value) || 0) }); totales(); guardar() });
    $$('nav button').forEach(b => b.onclick = () => { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x == b))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == b.dataset.t)); window.scrollTo(0, 0); $('.der').scrollTop = 0; const t = b.dataset.t; if (t == 'medidas') pinta3D(); else if (t == 'armado' && G.length && !viejos.has(t)) { carasG = o.escena(G[etapa - 1].n); pintaGuia() } else if (t == 'proyectos') viejos.add(t); pintaPanel() });
    $('#medidas').addEventListener('click', e => {
      const b = boton(e); if (!b) return; const d = b.dataset;
      if ('sintengo' in d) return aplica({ ...clon(o.S()), stock: [], otros: [] }, 'Listo: la compra vuelve a contar todo.');
      if (d.mo) { const m = o.modelos(d.mo); if (m) aplica(m.S, m.tit) }
      else if (d.terreno == 'usa') aplica(copiaCargas(clon(o.S()), terreno()), 'Datos de tu terreno aplicados.')
      else if (d.terreno == 'guarda') { const S = o.S(); ponTerreno({ suelo: S.suelo, qSuelo: S.qSuelo, viento: S.viento, nieve: S.nieve, zsis: S.zsis, tsis: S.tsis }); terrenoHTML(); toast('Terreno guardado') }
      else if ('corrige' in d) { const c = o.corrige(o.S()); if (!c.cambios.length) { $('#cambios').innerHTML = `<b>No hay más ajustes automáticos posibles.</b> ${o.sinArreglo}`; return } aplica(c.S, c.avisos ? `Ajustes hechos. ${c.avisos == 1 ? 'Queda 1 aviso que depende' : `Quedan ${c.avisos} avisos que dependen`} de ti:` : 'Ajustes hechos. Ya no quedan avisos:', c.cambios); $('#cambios').scrollIntoView({ block: 'center' }) }
      else if ('deshacer' in d && previo) { o.pon(previo); previo = null; o.alCambiar?.(); armaForm(); render(); limpia() }
    });
    $('#capas3d').onclick = e => { const b = boton(e); if (!b) return; o.ponCapa(b.dataset.c!); $$('#capas3d button').forEach(x => x.setAttribute('aria-pressed', String(x == b))); vista() };
    $$('[data-cotas]').forEach(b => b.onclick = () => { const k = b.dataset.cotas as 'cotas' | 'cotasPl', S = o.S(); S[k] = !S[k]; marcaCotas(); guardar(); k == 'cotas' ? pinta3D() : dibujaPlanos() });
    $('#segmat').onclick = e => { const b = boton(e); if (!b) return; $$('#segmat button').forEach(x => { x.setAttribute('aria-pressed', String(x == b)); $('#' + x.dataset.m).hidden = x != b }); pintaPanel() };
    escuchaUniones($('#etapa'), () => ({ U, D: datosU() }));
    const ir = (n: number) => { etapa = n; guiaHTML() };
    $('#pasos').onclick = e => { const b = boton(e); if (b) ir(+b.dataset.et!) }; $('#ant').onclick = () => ir(etapa - 1); $('#sig').onclick = () => { ir(etapa + 1); window.scrollTo(0, 0); $('.der').scrollTop = 0 };
    $('#laminas').addEventListener('click', e => { const dib = (e.target as Element).closest('.dib'); if (dib) { amplia(dib); return } const b = (e.target as Element).closest<HTMLElement>('[data-svg]'); if (b) baja(b.dataset.svg!.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '-') + '.svg', b.closest('.lamina')!.querySelector('svg')!.outerHTML, 'image/svg+xml') });
    $('#copiar').onclick = async () => {
      const t = `${o.titulo()}\n` + Mat.map(g => `\n${g.t.toUpperCase()}\n` + g.i.map(x => `- ${cant(x)} ${x.nom}`).join('\n')).join('\n'); let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { ok = document.execCommand('copy') } catch { /* no disponible */ } a.remove() }
      toast(ok ? 'Lista copiada' : 'Este navegador no permite copiar');
    };
    $('#csv').onclick = () => { const q = (v: string) => `"${v.replace(/"/g, '""')}"`, n = (v: number) => String(+v.toFixed(2)).replace('.', ','), r = presupuesto(Mat, o.M()); baja(o.archivos.csv, '\ufeff' + ['Grupo;Material;Cantidad;Unidad;Precio unitario;Importe;Detalle', ...Mat.flatMap(g => g.i.map(x => { const p = x.own ? 0 : precio(x, P); return [q(g.t), q(x.nom), n(x.c), x.u, p ? n(p) : '', p ? n(p * x.c) : '', q(x.det)].join(';') })), '', ...[...r.l, ['Total', r.total] as [string, number]].map(([t, v]) => [q('Presupuesto'), q(t), '', '', '', n(v), ''].join(';'))].join('\r\n'), 'text/csv') };
    $$('[data-imprimir]').forEach(b => b.onclick = () => window.print()); addEventListener('beforeprint', () => { imprimiendo = true; dibujaPlanos(); listaMat(); cortesHTML(); guiaHTML() }); addEventListener('afterprint', () => { imprimiendo = false; viejos.add('planos'); pintaPanel() });

    $('#guardaproy').onclick = () => { const i = $<HTMLInputElement>('#nomproy'), ok = guardaVersion(i.value.trim() || `${o.S().nombre} ${Pr.length + 1}`); i.value = ''; proyHTML(); toast(ok ? 'Versión guardada' : 'Guardada solo hasta cerrar esta página') };
    $('#compartir').onclick = () => comparte(o.app, o.S());
    $('#listaproy').addEventListener('click', e => {
      const d = (e.target as HTMLElement).dataset;
      if (d.abre) { const p = Pr.find(p => p.id == d.abre)!; aplica(o.completa(clon(p.S)), `Abriste «${esc(p.n)}».`); $('nav [data-t=medidas]').click(); proyHTML() }
      else if (d.borra) { const id = d.borra; if (borrar[id]) { Pr = Pr.filter(p => p.id != id); guardaProy() } else { borrar[id] = true; setTimeout(() => { delete borrar[id]; if (visible() == 'proyectos') proyHTML() }, 4000) } proyHTML() }
    });
    $('#listaproy').addEventListener('change', e => { const t = e.target as HTMLInputElement, p = Pr.find(p => p.id == t.dataset.cmp); if (p) { p.cmp = t.checked; guardaProy(); proyHTML() } });
    $('#respaldo').onclick = () => baja(o.archivos.copia, JSON.stringify({ app: o.app, S: o.S(), P, B, Pr, precios: todos() }), 'application/json'); $('#cargar').onclick = () => $('#archivo').click();
    // un respaldo es un archivo externo: cada casa solo acepta claves conocidas, con su tipo y dentro de sus límites
    $('#archivo').onchange = async e => {
      const i = e.target as HTMLInputElement, a = i.files?.[0]; i.value = ''; if (!a) return;
      try {
        const d = JSON.parse(await a.text()); if (d.app == 'cabanas-todo') { toast('Es un respaldo completo: cárgalo en la portada'); return } if (d.app != o.app || !d.S) throw 0; const S = o.sana({ zsis: terreno()?.zsis ?? '3', arr: 'no', ...d.S });
        for (const p of Array.isArray(d.Pr) ? d.Pr : []) { const id = String(p.id).replace(/\W/g, '').slice(0, 20) || Math.random().toString(36).slice(2); if (p.S && !Pr.some(q => q.id == id)) Pr.push({ id, n: String(p.n).slice(0, 60), f: String(p.f).slice(0, 30), cmp: !!p.cmp, S: o.sana({ zsis: terreno()?.zsis ?? '3', arr: 'no', ...p.S }) }) }
        const viejos: Record<string, number> = {}; for (const k in d.P ?? {}) if (/^[\w.×x-]+$/.test(k) && d.P[k] > 0) P[k] = viejos[k] = +d.P[k];
        for (const k in BDEF) { const v = d.B?.[k]; if (typeof v == typeof BDEF[k as keyof Costos]) Object.assign(B, { [k]: typeof v == 'string' ? v.slice(0, 5) : v }) }
        mezcla(d.precios); guardaProy(); aplica(S, 'Copia cargada.'); if (!d.precios) adopta(mat(), viejos, true); listaMat(); otrosHTML(); proyHTML(); toast('Copia cargada');
      } catch { toast('Ese archivo no es una copia de esta calculadora') }
    };
    let seguro = 0; $('#reiniciar').onclick = e => { const b = e.target as HTMLElement, t = 'Volver a los valores iniciales'; if (Date.now() - seguro > 4000) { seguro = Date.now(); b.textContent = 'Toca otra vez para borrar tus medidas'; setTimeout(() => b.textContent = t, 4000); return } seguro = 0; b.textContent = t; aplica(copiaCargas(o.inicial(), terreno()), 'Valores iniciales cargados.') };
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { pinta3D(); dibujaPlanos(); if (visible() == 'armado') pintaGuia(); if (visible() != 'planos') viejos.add('planos') }, 120) });
    // precios o terreno cambiados en otra pestaña
    addEventListener('storage', e => { if (e.key == 'precios') { relee(); listaMat() } else if (e.key == 'terreno') terrenoHTML() });
  }
  /** Lo guardado antes de existir viento y sismo: toma la zona del terreno y ningún tensor. */
  const viejo = (S: Partial<E>) => o.completa({ zsis: terreno()?.zsis ?? '3', tsis: terreno()?.tsis ?? 'E', arr: 'no', ...S });
  function arranca() {
    const g = lee(o.clave); o.pon(g?.S ? viejo(g.S) : copiaCargas(o.inicial(), terreno())); if (g) { P = g.P || {}; B = { ...BDEF, ...g.B } }
    const p = lee(o.clave + '-proy'); Pr = Array.isArray(p) ? p.map(x => ({ ...x, S: viejo(x.S) })) : [];
    armaVista(!g?.S); eventos(); o.calcula(); otrosHTML(); armaForm(); if (matchMedia('(min-width:1000px)').matches) $('nav [data-t=planos]').click(); render();
    const hay = !!g?.S, llega = () => recibe<E>(o.app, S => o.sana({ zsis: terreno()?.zsis ?? '3', arr: 'no', ...S } as unknown as E), S => `${esc(S.nombre)}. ${o.ficha(S)}`, hay, S => { if (hay) { guardaVersion(`${o.S().nombre}, antes del enlace`) } aplica(S, `Abriste «${esc(S.nombre)}».`); $('nav [data-t=medidas]').click(); proyHTML() }); llega(); addEventListener('hashchange', llega);
  }
  return { guardaVersion, /** ya hay una versión guardada igual */ tiene: (S: E) => Pr.some(p => { const { nombre: _, ...a } = o.completa(p.S) as any, { nombre: __, ...b } = S as any; return JSON.stringify(a) == JSON.stringify(b) }), arranca, render, actualiza, limpia, aplica, armaForm, muestraCambios, recuerda, presupuesto, din, dibujaPlanos };
}
