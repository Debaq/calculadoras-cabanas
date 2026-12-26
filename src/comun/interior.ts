/** Terminaciones interiores comunes a todas las casas. Quincha: barro con paja sobre varas de 20 mm cada 10 cm; el tablero de afuera sigue frenando el sismo. */
import { f } from './util';
export const INT: Record<string, string> = { tabla: 'Tabla o plancha', quila: 'Varas de quila o colihue', barro: 'Quincha: barro sobre quila' };
export const CIELO: Record<string, string> = { tabla: 'Tabla o plancha', quila: 'Varas de quila o colihue' };
export const COLOR_INT: Record<string, [number, number, number]> = { tabla: [240, 232, 216], quila: [212, 188, 118], barro: [204, 164, 118] };
/** Diámetro de las varas a la vista, en metros. */
export const VARA = .025;
export const pares = (o: Record<string, string>) => Object.entries(o) as [string, string][];
/** Peso de una cara, kg/m². Barro: 1.600 kg/m³ más las varas. */
export const kgCara = (S: { eBarro: number }, t: string) => t == 'barro' ? S.eBarro * 1600 + 3 : t == 'quila' ? 13 : 8;
/** Compras para `q` m² de varas y `b` m² de barro. La mezcla por m³ de barro puesto es un supuesto. */
export function compraInt(a: (id: string, nom: string, c: number, u: string, det?: string) => void, S: { eBarro: number }, q: number, b: number, sep: number, k: number) {
  const v = b * S.eBarro * k;
  a('quin', 'Vara de quila o colihue de 25 mm, para el interior', q / VARA * k, 'm', `${f(q, 1)} m² de varas juntas. Seca, sin hojas y con protector contra insectos`); a('coli', 'Tornillo fino para varas interiores', q / VARA / sep * k, 'un', 'Uno por cruce con la estructura, con agujero previo');
  a('quib', 'Vara de quila o colihue de 20 mm, para sostener el barro', b / .1 * k, 'm', 'Horizontales cada 10 cm, clavadas a los pies derechos'); a('tieb', 'Tierra arcillosa harneada', v * .8, 'm³', `Barro de ${f(S.eBarro * 100, 1).replace(',0', '')} cm en ${f(b, 1)} m². Prueba la mezcla en 1 m² y déjala secar antes de seguir`); a('areb', 'Arena para el barro', v * .5, 'm³'); a('pajb', 'Paja seca picada para el barro', v * 40, 'kg', 'En trozos de 5 a 10 cm'); a('calb', 'Cal aérea para la última mano', b * 1.5, 'kg', 'En baño y detrás de la cocina usa además un revestimiento lavable');
}
export const IDS_INT = ['quin', 'coli', 'quib', 'tieb', 'areb', 'pajb', 'calb'];
/** Pasos de armado de lo elegido. */
export const pasosInt = (S: { eBarro: number }, quila: boolean, barro: boolean): string[] => [...(quila ? ['Clava las varas de quila atravesadas a la estructura, con agujero previo, alternando punta y base.'] : []), ...(barro ? [`Clava varas de 20 mm cada 10 cm y embarra a mano en dos capas hasta ${f(S.eBarro * 100, 1).replace(',0', '')} cm. Deja secar la primera antes de seguir y termina con cal.`] : [])];
