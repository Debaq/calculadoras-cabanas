/** Precios de referencia de agua, luz y estufa, en pesos chilenos con IVA. Sin DOM.
 *  `t`: visto en tiendas chilenas el 28-12-2026 (Sodimac, Easy, Falabella, Solares Center, Curisol y otras). Lo demás es estimado. */
import type { Item } from '../comun/precios';
/** [medida, precio, visto en tienda]. Entre dos medidas se interpola; bajo la menor vale la menor y sobre la mayor sigue la última pendiente. */
type Fila = [number, number, 't'?];
type Regla = [RegExp, number | Fila[], 't'?];
const CAB: Fila[] = [[1.5, 277, 't'], [2.5, 421, 't'], [4, 700, 't'], [6, 1050], [10, 1800], [16, 2900], [25, 4600], [35, 6500]];
/** La medida es el primer grupo de la expresión. Las más específicas van antes. */
const REGLAS: Regla[] = [
  [/^Tubería de polietileno PE100 PN16 de (\d+)/, [[20, 750], [25, 1100], [32, 1700], [40, 2700], [50, 4100]]], [/^Tubería de polietileno PE100 PN10 de (\d+)/, [[50, 2700], [63, 4200], [75, 6000], [90, 8600], [110, 12800], [160, 27000]]],
  [/^Tubo PPR PN20 de (\d+)/, [[20, 4200], [25, 6500], [32, 10500], [40, 16500]]], [/^Codos, tes y uniones PPR/, 500], [/^Llave de paso/, 6000], [/^Estanque de agua de ([\d.]+) L/, [[500, 90000], [1000, 159990, 't'], [2400, 279990, 't'], [3400, 369990, 't'], [5500, 649990, 't'], [10000, 1499990, 't']]], [/^Bomba con presurizador de ([\d.]+)/, [[370, 130000], [750, 200000], [1500, 330000], [2200, 480000]]], [/^Filtro de sedimentos/, 25000],
  [/^Calefón de (\d+)/, [[5, 130000], [10, 164990, 't'], [13, 220000], [16, 300000], [20, 380000], [24, 480000]]], [/^Termo eléctrico de (\d+)/, [[30, 90000], [50, 110000], [80, 149990, 't'], [120, 229990, 't'], [150, 329990, 't'], [300, 700000]]],
  [/^Inodoro seco/, 350000], [/^Inodoro/, 56990, 't'], [/^Lavamanos/, 45000], [/^Ducha/, 80000], [/^Tina/, 160000], [/^Lavaplatos/, 70000], [/^Lavadora o lavadero/, 60000], [/^Llave de riego/, 6000],
  [/^Tubo PVC sanitario de (\d+)/, [[50, 10000], [75, 13490, 't'], [110, 18241, 't']]], [/^Sifón/, 6000], [/^Cámara de inspección/, 55000], [/^Fosa séptica de ([\d.]+)/, [[2000, 310000], [2400, 342750, 't'], [2800, 399990, 't'], [3500, 669990, 't'], [5000, 950000]]], [/^Tubo de drenaje/, 3500], [/^Grava/, 32000], [/^Geotextil/, 1500], [/^Trampa de grasa/, 49990, 't'],
  [/^Cable (?:libre de halógenos |de alimentador )?de ([\d,]+) mm²/, CAB], [/^Tubo conduit/, 3990, 't'], [/^Automático de/, 6990], [/^Automático general bipolar de (\d+)/, [[32, 9000], [63, 18000]]], [/^Diferencial de (\d+)/, [[25, 23490, 't'], [40, 28000], [63, 60000]]], [/^Tablero de (\d+) módulos/, [[12, 12990, 't'], [18, 22000], [24, 30000], [36, 48000], [48, 70000]]], [/^Enchufe doble/, 4890, 't'], [/^Interruptor/, 3000], [/^Luz LED/, 6000], [/^Caja de derivación/, 900], [/^Barra de tierra/, 18000],
  [/^Panel solar/, 149990, 't'], [/^Batería de litio/, 210000, 't'], [/^Inversor de onda pura de (\d+)/, [[1, 180000], [3, 380000, 't'], [5, 550000, 't'], [6, 630000, 't'], [8, 1100000], [12, 1900000]]], [/^Regulador MPPT de (\d+)/, [[20, 70000], [40, 160000], [60, 280000], [80, 380000], [200, 1000000]]], [/^Protecciones y desconectores/, 90000], [/^Soporte para panel/, 35000],
  [/^Turbina con generador de ([\d.]+)/, [[200, 700000], [500, 1000000], [1000, 1600000], [3000, 3500000]]], [/^Toma con rejilla/, 250000], [/^Válvula de compuerta para tubo de (\d+)/, [[50, 35000], [63, 50000], [75, 75000], [90, 110000], [110, 150000], [160, 300000]]], [/^Manómetro/, 12000], [/^Regulador para turbina de agua/, 250000],
  [/^Aerogenerador .* cerca de ([\d.]+) W/, [[400, 600000], [1000, 1150000, 't'], [2000, 3189200, 't'], [5000, 7000000]]], [/^Torre abatible de ([\d,]+)/, [[6, 500000], [12, 1000000]]], [/^Tensor de acero galvanizado/, 45000], [/^Dado de concreto/, 80000], [/^Regulador para aerogenerador/, 190943, 't'], [/^Pararrayos/, 150000],
  [/^Generador a bencina de (\d+)/, [[1, 180000], [3, 269990, 't'], [5, 485990, 't'], [8, 1100000], [12, 1900000]]], [/^Cargador de baterías/, 180000], [/^Conmutador de transferencia/, 60000],
  [/^Estufa a leña de ([\d,]+)/, [[5, 330000], [7.5, 369990, 't'], [10.6, 599990], [14, 900000]]], [/^Estufa a pellet de ([\d,]+)/, [[5, 750000], [9.2, 899990, 't'], [15, 1500000]]], [/^Cañón de (\d+)/, [[5, 16000], [6, 17990, 't']]], [/^Doble cañón/, 30000], [/^Lana mineral para el doble cañón/, 15000], [/^Gorro de (\d+)/, [[5, 18000], [6, 19890, 't']]], [/^Embudillo/, 16990, 't'], [/^Curva de 45°/, 15000], [/^Tensores para el cañón/, 3000], [/^Base incombustible/, 60000], [/^Kit de salida de gases/, 120000], [/^Detector de humo/, 29990, 't']
];
/** Los miles van con punto y los decimales con coma, como los escribe la lista. */
const num = (s: string) => parseFloat(s.replace(/\.(?=\d{3})/g, '').replace(',', '.'));
/** El precio interpolado se redondea a tres cifras y no cuenta como visto. */
export function porMedida(T: Fila[], v: number): { p: number; t: boolean } {
  const e = T.find(f => f[0] == v); if (e) return { p: e[1], t: e[2] == 't' }; if (v < T[0][0]) return { p: T[0][1], t: false };
  const i = Math.min(T.length - 1, Math.max(1, T.findIndex(f => f[0] > v) < 0 ? T.length - 1 : T.findIndex(f => f[0] > v))), [a, b] = [T[i - 1], T[i]]; return { p: +(a[1] + (v - a[0]) * (b[1] - a[1]) / (b[0] - a[0])).toPrecision(3), t: false };
}
export function refeIn(x: Item): { p: number; t: boolean } | null { for (const [re, p, t] of REGLAS) { const m = re.exec(x.nom); if (m) return typeof p == 'number' ? { p, t: t == 't' } : porMedida(p, num(m[1])) } return null }
