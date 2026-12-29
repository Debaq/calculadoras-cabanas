/** Dibujo técnico de «Pasar a otro equipo»: alzado de una cabaña que se completa con cada código que llega, cotas y viñeta del proyecto. */
import { LETRAS, actual, nombre } from './actual';
import type { Copia } from './respaldo';
import { esc } from './util';
import { ficha } from './versiones';
/** Trazos en el orden en que se construye. */
const TRAZOS: [string, number][] = [['M10 150H310', 2.5], ['M40 150V138M120 150V138', 1.6], ['M200 150V138M280 150V138', 1.6], ['M30 138H290V130H30Z', 1.6], ['M40 130V66', 1.6], ['M280 130V66', 1.6], ['M40 66H280', 1.6], ['M22 72 160 14V7L22 66Z', 1.6], ['M298 72 160 14V7L298 66Z', 1.6], ['M70 130V80H100V130', 1.4], ['M130 82H190V112H130ZM160 82V112', 1.4], ['M215 82H255V112H215Z', 1.4], ['M40 120H70M100 120H280', .8], ['M40 106H70M100 106H130M190 106H215M255 106H280', .8], ['M40 90H70M100 90H130M190 90H215M255 90H280', .8], ['M40 74H280', .8]];
/** Con `entero` va todo a línea llena; si no, punteado hasta que llegue. */
export const alzado = (entero: boolean) => `<svg class="alz" viewBox="8 2 304 152" fill="none" stroke-linejoin="round" aria-hidden="true">${entero ? '' : TRAZOS.map(([d, w]) => `<path class="pu" d="${d}" stroke-width="${w}"/>`).join('')}${TRAZOS.map(([d, w]) => `<path class="tz${entero ? ' va' : ''}" d="${d}" stroke-width="${w}"/>`).join('')}</svg>`;
/** Pasa a línea llena lo que corresponde a lo que va llegando, de 0 a 1. */
export const traza = (d: Element, x: number) => d.querySelectorAll('.tz').forEach((p, i) => p.classList.toggle('va', i < Math.floor(x * TRAZOS.length + 1e-6)));
/** El código o la cámara, acotado. En la cota va por cuál código se va. */
export const acotado = (dentro: string) => `<div class="dib"><i class="cota alto" aria-hidden="true"></i><div class="cuad">${dentro}</div><i class="cota" aria-hidden="true"><b id="cual"></b></i></div>`;
/** Viñeta con lo que hay en el proyecto. Los datos que faltan no se inventan. */
export function vineta(d: Copia): string {
  const k = actual(), c = k && Object.hasOwn(LETRAS, k[0]) && !k.includes(':') ? LETRAS[k[0]][0] : '', t = d.sitio?.des?.length > 2 ? ficha('t:x', { 't:x': { sitio: { des: d.sitio.des } } }) : '', n = Object.keys(d.precios ?? {}).length;
  return `<dl class="vin">${[['Proyecto', k ? nombre(k) : ''], ['Medidas', c && d[c] ? ficha(c, d) : ''], ['Terreno', t], ['Lugar', d.terreno?.lugar], ['Precios', n ? n : ''], ['Fecha', new Date().toLocaleDateString('es-CL')]].filter(x => x[1]).slice(0, 6).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
}
/** El alzado es de una casa a dos aguas: no va con un domo, una yurta ni una casa en A. */
export const dosAguas = () => 'RTBPKG'.includes(actual()?.[0] ?? '-');
