/** Varios terrenos. El actual está en `terreno`, `sitio` y `clima`, que es lo que lee toda la app; los demás esperan completos en `terrenos`. */
import { Copia, Paquete, escribe } from './respaldo';
import { cerrada, esc, lee } from './util';
import { escrito, ficha, guardada, marca, mio, siguenAl, tocada } from './versiones';
const obj = (x: unknown): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x), esId = (x: unknown): x is string => typeof x == 'string' && /^\w{1,12}$/.test(x), TRES = ['terreno', 'sitio', 'clima'];
/** Clave de una parte que es un terreno. El primero es siempre `t1`, igual en todos los equipos. */
export const ES_T = (p: string) => p.startsWith('t:');
interface Fila { id: string; n?: string; d?: Copia; t?: number }
const filas = (g: any): Fila[] => Array.isArray(g?.l) ? g.l.filter((x: any) => obj(x) && esId(x.id)) : [];
const limpia = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));
/** Separa los terrenos: cada uno queda como una parte `t:` con sus tres datos y su nombre. */
export function expande<Q extends Paquete>(q: Q): Q {
  const { terreno, sitio, clima, terrenos: g, ...d } = q.d as Copia, { terreno: a, sitio: b, clima: _, ...t } = q.t, act = esId(g?.act) ? g.act : 't1', l = filas(g), yo = l.find(x => x.id == act); d.terrenoAct = act;
  for (const x of l) if (x.id != act) { d['t:' + x.id] = limpia({ n: x.n, terreno: x.d?.terreno, sitio: x.d?.sitio, clima: x.d?.clima }); if (typeof x.t == 'number') t['t:' + x.id] = x.t }
  if (terreno || sitio || yo) { d['t:' + act] = limpia({ n: yo?.n, terreno, sitio, clima }); const h = [terreno && a, sitio && b].filter((_, i) => i ? sitio : terreno); if (h.every(x => typeof x == 'number')) t['t:' + act] = Math.max(0, ...h as number[]) }
  return { ...q, d, t };
}
/** Al revés: como se guarda. */
export function cierra(q: Paquete): { d: Copia; t: Record<string, number> } {
  const d: Copia = {}, t: Record<string, number> = {}, act = q.d.terrenoAct ?? 't1', l: Fila[] = []; for (const k in q.d) if (!ES_T(k) && k != 'terrenoAct') d[k] = q.d[k]; for (const k in q.t) if (!ES_T(k)) t[k] = q.t[k];
  for (const k of Object.keys(q.d).filter(ES_T)) { const id = k.slice(2), { n, ...x } = q.d[k], h = q.t[k]; if (id == act) { for (const c of TRES) if (x[c] !== undefined) { d[c] = x[c]; if (h !== undefined && c != 'clima') t[c] = h } l.push(limpia({ id, n }) as Fila) } else l.push(limpia({ id, n, d: x, t: h }) as Fila) }
  if (l.length > 1 || l[0]?.n || act != 't1') d.terrenos = { act, l }; return { d, t };
}
export interface Uno { id: string; n: string; act: boolean; /** lugar, superficie y cuánto tiene puesto */ f: string }
const nom = (d: Copia, k: string, i: number) => String(d[k].n || d[k].terreno?.lugar || `Terreno ${i + 1}`);
export function lista(): Uno[] { const { d } = expande({ d: Object.fromEntries([...TRES, 'terrenos'].map(k => [k, lee(k) ?? undefined])), m: {}, t: {}, vs: [] }), ks = Object.keys(d).filter(ES_T).sort((a, b) => a == 't:t1' ? -1 : b == 't:t1' ? 1 : a < b ? -1 : 1); return ks.map((k, i) => ({ id: k.slice(2), n: nom(d, k, i), act: k == 't:' + d.terrenoAct, f: ficha(k, d) })) }
export const parteT = () => { const a = lee('terrenos')?.act; return 't:' + (esId(a) ? a : 't1') };
const pon = (q: Paquete, antes: Copia) => { siguenAl(q.d, antes); const r = escrito(marca(q)); return escribe(r.d, r.borra) };
/** Pasa a otro terreno. Las casas que seguían al anterior toman el suelo, el viento y la nieve del nuevo. */
export function cambia(id: string): boolean { const q = mio(); return !!q.d['t:' + id] && pon({ ...q, d: { ...q.d, terrenoAct: id } }, q.d) }
/** Uno nuevo, vacío, que queda como actual. El que había conserva su nombre a la vista. */
export function agrega(n: string): boolean {
  const q = mio(), id = 't' + Date.now().toString(36), d = { ...q.d }, a = 't:' + d.terrenoAct; if (!d[a]) d[a] = {}; d['t:' + id] = limpia({ n: n.trim().slice(0, 40) }); d.terrenoAct = id; return pon({ ...q, d, t: { ...q.t, ['t:' + id]: Math.floor(Date.now() / 1000) } }, q.d);
}
export function nombra(id: string, n: string): boolean { const q = mio(), k = 't:' + id; return !!q.d[k] && pon({ ...q, d: { ...q.d, [k]: limpia({ ...q.d[k], n: n.trim().slice(0, 40) }) } }, q.d) }
/** Lo saca de la lista y lo deja en las versiones anteriores de Inicio. No saca el último. */
export function saca(id: string): boolean {
  const q = mio(), k = 't:' + id, otros = Object.keys(q.d).filter(x => ES_T(x) && x != k); if (!q.d[k] || !otros.length) return false; const d = { ...q.d }, m = { ...q.m }; delete d[k]; delete m[k]; if (d.terrenoAct == id) d.terrenoAct = otros[0].slice(2);
  return pon({ ...q, d, m, vs: tocada(k, q) ? guardada(q.vs, k, { ...q.d, [k]: { ...q.d[k], n: nom(q.d, k, 0) } }, 'Terreno que sacaste') : q.vs }, q.d);
}
/** Ventana con los terrenos: cambiar, nombrar, sacar y agregar. */
export function ventanaT() {
  const d = document.createElement('dialog'); d.className = 'mist'; d.setAttribute('aria-label', 'Mis terrenos'); d.onclose = () => d.remove();
  const mal = () => { d.querySelector('#mterr')!.textContent = 'No cabe en este navegador. No se cambió nada.' }, va = (ok: boolean) => { if (ok) { cerrada.si = true; history.replaceState(null, '', location.pathname); location.reload() } else mal() };
  const pinta = () => { const l = lista(); d.innerHTML = `<h2>Mis terrenos</h2>${l.map(x => `<div class="ter${x.act ? ' act' : ''}" data-id="${x.id}"><div><b>${esc(x.n)}</b><small>${esc(x.f)}</small></div>${x.act ? '<em>Actual</em>' : '<button type="button" class="boton fuerte" data-h="usa">Usar</button>'}<div class="botones"><button type="button" class="boton" data-h="nom">Cambiar nombre</button>${l.length > 1 ? '<button type="button" class="boton" data-h="saca">Sacar</button>' : ''}</div></div>`).join('')}<form id="mas-t"><label for="nom-t">Agregar otro terreno</label><div><input id="nom-t" maxlength="40" placeholder="Nombre, por ejemplo Parcela 12"><button class="boton fuerte">Agregar</button></div></form><p id="mterr" role="alert"></p><p class="nota">Cada uno guarda su deslinde, alturas, objetos, clima y casas puestas. Las calculadoras usan el actual.</p><button type="button" class="boton" data-h="cierra">Cerrar</button>`; d.querySelector('form')!.onsubmit = e => { e.preventDefault(); va(agrega(d.querySelector<HTMLInputElement>('#nom-t')!.value)) } };
  d.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-h]'), f = b?.closest<HTMLElement>('.ter'), id = f?.dataset.id ?? '', h = b?.dataset.h; if (!b) return;
    if (h == 'cierra') d.close(); else if (h == 'usa') va(cambia(id)); else if (h == 'saca') { if (b.dataset.ok) va(saca(id)); else { b.dataset.ok = '1'; b.textContent = 'Toca otra vez para sacar' } }
    else if (h == 'nom') { const n = f!.querySelector('b')!, i = document.createElement('input'); i.value = n.textContent!; i.maxLength = 40; i.setAttribute('aria-label', 'Nombre del terreno'); n.replaceWith(i); i.select(); b.dataset.h = 'nomok'; b.textContent = 'Guardar nombre' } else if (h == 'nomok') { if (nombra(id, f!.querySelector('input')!.value)) { pinta(); dispatchEvent(new Event('terrenos')) } else mal() }
  });
  pinta(); document.body.append(d); d.showModal();
}
