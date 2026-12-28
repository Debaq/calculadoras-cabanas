/** Precios de referencia de huerta, lluvia, gallinero y leñera, en pesos chilenos con IVA. Sin DOM.
 *  La sigla es la tienda donde se vio el precio, en resultados de búsqueda. Sin sigla es un cálculo propio. */
import { Regla, buscador } from '../comun/refes';
const REGLAS: Regla[] = [
  [/^Estanque de ([\d.]+) L/, [[500, 90000], [1000, 159990, 'so'], [2400, 279990, 'so'], [3400, 369990, 'fa'], [5500, 649990, 'so'], [10000, 1499990, 'fa']]], [/^Canaleta/, 3250, 'so'], [/^Tubo PVC de 75 mm/, 2250, 'im'], [/^Malla contra hojas/, 3500], [/^Bidón de ([\d.]+)/, [[20, 6000], [60, 20000], [200, 45000]]], [/^Ripio/, 32000], [/^Llave de bola/, 6000],
  [/^Tabla de 25 × 150/, 1900], [/^Tabla de 25 × 100/, 1300], [/^Tabla de 19 mm/, 9500], [/^Estaca/, 600], [/^Compost/, 150], [/^Cinta de goteo/, 84, 'so'], [/^Manguera de 16/, 450], [/^Malla de 1 m de alto/, 1591, 'so'],
  [/^Pie derecho 2x(\d)/, [[4, 5500], [6, 8500]]], [/^Cabio 2x4 de ([\d,]+)/, [[1, 1716], [6, 10296]]], [/^Cabio 2x6 de ([\d,]+)/, [[1, 2547], [6, 15282]]], [/^Madera 2x4/, 1716, 'so'], [/^Madera 2x3/, 1300], [/^Listón de 1x2/, 500], [/^Polietileno de 200 micrones con filtro/, 1500], [/^Policarbonato alveolar de 6 mm/, 6820, 'so'], [/^Perfil y tornillos/, 3500], [/^Hormigón/, 95000], [/^Conector metálico/, 2500],
  [/^Vara de quila/, 300], [/^Fieltro asfáltico/, 1000], [/^Tablero de piso de 15/, 8000], [/^Plancha de zinc/, 7000], [/^Nido/, 12000], [/^Percha/, 1500], [/^Malla hexagonal/, 3500], [/^Poste impregnado de 2,50/, 4990, 'so'], [/^Poste impregnado de 4 pulgadas/, 7500], [/^Malla para tapar/, 900], [/^Bisagras y cierre/, 12000], [/^Comedero/, 18000], [/^Viruta/, 15000], [/^Gallina/, 12000],
  [/^Poste de 2x2/, 872, 'so'], [/^Malla fina/, 5000], [/^Tapa de zinc/, 8000], [/^Frutal/, 8000], [/^Tutor/, 2000], [/^Malla para proteger el tronco/, 1500], [/^Pallet/, 4000], [/^Tornillo/, 90]
];
export const refeHu = buscador(REGLAS, '28-12-2026');
