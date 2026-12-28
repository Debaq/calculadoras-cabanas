/** Caja que muestra el lugar en las demás páginas. Se cambia solo en Mi terreno. */
import { esc } from './util';
import { clima } from './clima';
import { hayLugar, terreno } from './terreno';
/** `usa`: con qué se calcula mientras no haya lugar; `datos`: lo que esta página toma del terreno. */
export function lugarHTML(datos: string, usa: string): string {
  const t = terreno(), hay = hayLugar(t); return `<div class="milugar${hay ? '' : ' sin'}"><p><b>${hay ? esc(t!.lugar || 'Tu terreno') : 'Todavía no pones tu terreno'}</b><span>${hay ? datos : `Mientras tanto se usa ${usa}.`}</span></p><a class="boton${hay ? '' : ' fuerte'}" href="./lugar.html">${hay ? 'Cambiar en Mi terreno' : 'Poner mi terreno'}</a></div>`;
}
/** De dónde sale el clima que se está usando. */
export const climaTxt = (c: { n: string; ano: number }) => `${clima() ? 'Su clima' : `Clima de ${esc(c.n)}`}, de ${c.ano} a ${c.ano + 4}`;
