export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;
export const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll(s)] as unknown as T[];
// crear un formateador cuesta mucho más que usarlo: uno por cantidad de decimales
const NF: Intl.NumberFormat[] = [], NP = new Intl.NumberFormat('es', { useGrouping: 'always' } as Intl.NumberFormatOptions);
export const f = (n: number, d = 2) => (NF[d] ??= new Intl.NumberFormat('es', { minimumFractionDigits: d, maximumFractionDigits: d })).format(Number(n));
export const fp = (n: number) => NP.format(Math.round(n));
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const suma = <T>(a: T[], g: (x: T) => number) => a.reduce((s, x) => s + g(x), 0);
export const clon = <T>(o: T): T => JSON.parse(JSON.stringify(o));
/** Redondea a centímetros. */
export const red = (x: number) => Math.round(x * 100) / 100;
/** Lee un número escrito por el usuario (coma o punto) y lo deja dentro de los límites. */
export const num = (t: unknown, [a, b]: number[]) => { const n = parseFloat(String(t).replace(',', '.')); return isFinite(n) ? Math.min(b, Math.max(a, n)) : null };
export const lee = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } };
/** Cuándo cambió la persona cada dato, en segundos. 0: solo se abrió la página y quedó el ejemplo con que parte. Lo que no está es de antes de llevar esta cuenta. */
export const toques = (): Record<string, number> => { const g = lee('toques'); return g && typeof g == 'object' && !Array.isArray(g) ? g : {} };
/** Sin cuenta de cambios: lo que se escribe para la app y no es un dato de la persona. */
const APARTE = ['toques', 'marcas', 'versiones', 'vista', 'respaldo'];
/** `si` en verdadero: lo que se escribe ahora lo pidió la persona, aunque todavía no toque esta página (llegó por un enlace). */
export const pedido = { si: false };
/** La página se va a recargar con otros datos: lo que llegue tarde de internet o de un reloj ya no se escribe. */
export const cerrada = { si: false };
export const graba = (k: string, v: unknown) => {
  if (cerrada.si) return false;
  try {
    const t = JSON.stringify(v), a = localStorage.getItem(k); localStorage.setItem(k, t); if (a === t || APARTE.includes(k)) return true;
    const suyo = pedido.si || (navigator.userActivation?.hasBeenActive ?? true); if (suyo || a === null) try { localStorage.setItem('toques', JSON.stringify({ ...toques(), [k]: suyo ? Math.floor(Date.now() / 1000) : 0 })) } catch { /* el dato ya quedó */ } return true;
  } catch { return false }
};
export function toast(t: string) { const o = $('#toast'); o.textContent = t; o.classList.add('ver'); setTimeout(() => o.classList.remove('ver'), 2200) }
export function baja(nom: string, txt: string, tipo: string) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: tipo })); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000) }
