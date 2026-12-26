export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;
export const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll(s)] as unknown as T[];
export const f = (n: number, d = 2) => Number(n).toLocaleString('es', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fp = (n: number) => Math.round(n).toLocaleString('es', { useGrouping: 'always' } as Intl.NumberFormatOptions);
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const suma = <T>(a: T[], g: (x: T) => number) => a.reduce((s, x) => s + g(x), 0);
export const clon = <T>(o: T): T => JSON.parse(JSON.stringify(o));
/** Redondea a centímetros. */
export const red = (x: number) => Math.round(x * 100) / 100;
/** Lee un número escrito por el usuario (coma o punto) y lo deja dentro de los límites. */
export const num = (t: unknown, [a, b]: number[]) => { const n = parseFloat(String(t).replace(',', '.')); return isFinite(n) ? Math.min(b, Math.max(a, n)) : null };
export const lee = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } };
export const graba = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } };
export function toast(t: string) { const o = $('#toast'); o.textContent = t; o.classList.add('ver'); setTimeout(() => o.classList.remove('ver'), 2200) }
export function baja(nom: string, txt: string, tipo: string) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: tipo })); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000) }
