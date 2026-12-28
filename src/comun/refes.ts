/** Tablas de precios de referencia por nombre de material. Sin DOM. */
import type { Item, Refe } from './precios';
export const TI = { so: 'Sodimac', ea: 'Easy', fa: 'Falabella', im: 'Imperial', ml: 'Mercado Libre', dm: 'DMU', pr: 'Proysolar', sc: 'Solares Center', lu: 'Luxmeter Energy', ae: 'Aerogeneradores.cl', or: 'Orbis', sg: 'Solargas', to: 'Toyotomi' };
export type T = keyof typeof TI;
/** [medida, precio, tienda]. Entre dos medidas se interpola; bajo la menor vale la menor y sobre la mayor sigue la última pendiente. */
export type Fila = [number, number, T?];
/** Nombre del material, precio o tabla por medida, y tienda. La medida es el primer grupo de la expresión; las más específicas van antes. */
export type Regla = [RegExp, number | Fila[], T?];
/** Los miles van con punto y los decimales con coma, como los escribe la lista. */
const num = (s: string) => parseFloat(s.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
/** El precio interpolado se redondea a tres cifras y es un cálculo propio. */
export function porMedida(F: Fila[], v: number, f: string): Refe {
  const de = (p: number, t?: T): Refe => ({ p, l: t ? TI[t] : '', f }), e = F.find(f => f[0] == v); if (e) return de(e[1], e[2]); if (v < F[0][0]) return de(F[0][1]);
  const j = F.findIndex(f => f[0] > v), i = Math.max(1, j < 0 ? F.length - 1 : j), [a, b] = [F[i - 1], F[i]]; return de(+(a[1] + (v - a[0]) * (b[1] - a[1]) / (b[0] - a[0])).toPrecision(3));
}
/** `f`: fecha en que se vieron los precios de la tabla. */
export const buscador = (R: Regla[], f: string) => (x: Item): Refe | null => { for (const [re, p, t] of R) { const m = re.exec(x.nom); if (m) return typeof p == 'number' ? { p, l: t ? TI[t] : '', f } : porMedida(p, num(m[1]), f) } return null };
