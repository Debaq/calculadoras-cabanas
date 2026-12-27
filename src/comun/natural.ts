/** Muros gruesos de fardo, adobe, tapial o piedra por fuera de un marco de madera o acero. Sin DOM.
 *  El marco con su tablero carga el techo. En un sismo cada muro grueso resiste a lo largo lo que él mismo pesa y, de través, empuja al marco con la mitad de su peso por las amarras. */
import { f, suma } from './util';
/** `e`: espesor de partida, mínimo y máximo (m). `d`: kg/m³. `rev`: revoque por fuera (m). `hh`: horas de trabajo por m². `sitio`: la tierra sale del terreno.
 *  Densidad del adobe y del tapial, y horas: supuestos. Fardo de 104 kg/m³ o más y revoque de barro de 25 a 51 mm: IRC, apéndice de fardos. */
export const NAT: Record<string, { n: string; e: [number, number, number]; d: number; rev: number; hh: number; sitio: boolean; /** corte que resiste en su plano (kPa), supuesto */ tau: number }> = {
  fardo: { n: 'Fardos de paja con revoque de barro', e: [.45, .35, .5], d: 110, rev: .035, hh: 3.5, sitio: false, tau: 0 }, adobe: { n: 'Adobe', e: [.3, .25, .5], d: 1700, rev: .02, hh: 6, sitio: true, tau: 25 },
  tapial: { n: 'Tierra apisonada', e: [.35, .3, .6], d: 2000, rev: 0, hh: 8, sitio: true, tau: 25 }, piedra: { n: 'Piedra con mortero', e: [.35, .3, .6], d: 2400, rev: 0, hh: 9, sitio: false, tau: 50 }
};
/** Sobrecimiento (m), separación de amarras (m), alto máximo en espesores y alero que sobra por fuera del muro (m). Supuestos. */
export const ZOC = .3, AMARRA = .6, ESB = 10, VUELA = .3, REVK = 1700;
export interface Nat { k: string; n: string; e: number; /** alto del muro grueso, igual en los cuatro lados */ h: number; vol: number; /** cara de afuera sobre el sobrecimiento */ ext: number; /** m² del marco que tapa */ tapa: number; zoc: number; kg: number; esb: number }
export function natural(k: string, e: number, W: number, L: number, h: number, vanos: { w: number; h: number; z: number }[]): Nat {
  const N = NAT[k], per = 2 * (W + L) + 4 * e, corta = (v: { h: number; z: number }, a: number) => Math.max(0, Math.min(v.z + v.h, h) - Math.max(v.z, a)), hue = (a: number) => suma(vanos, v => v.w * corta(v, a)), pta = suma(vanos.filter(v => v.z < .01), v => v.w);
  const vol = Math.max(0, per * (h - ZOC) - hue(ZOC)) * e, ext = Math.max(0, (per + 4 * e) * (h - ZOC) - hue(ZOC));
  return { k, n: N.n, e, h, vol, ext, tapa: Math.max(0, 2 * (W + L) * h - hue(0)), zoc: Math.max(0, per - pta) * e * ZOC, kg: vol * N.d + ext * N.rev * REVK, esb: h / e };
}
type Pone = (id: string, nom: string, c: number, u: string, det?: string) => void;
export function compraNat(a: Pone, N: Nat, k: number) {
  const m3 = f(N.vol, 1), rev = N.ext * NAT[N.k].rev;
  if (N.k == 'fardo') { a('nfar', 'Fardo de paja de 0,35 × 0,45 × 0,90 m', N.vol / (.35 * .45 * .9) * k, 'un', `${m3} m³ de muro. Secos: 20 % de humedad o menos, firmes y con dos amarras`); a('nmal', 'Malla para revoque', N.ext * .3 * k, 'm²', 'En esquinas, contornos de aberturas y encuentros con madera') }
  if (N.k == 'adobe') { a('nado', 'Adobe de 30 × 15 × 10 cm', N.vol / (.315 * .165 * .115) * k, 'un', `${m3} m³ de muro con juntas de 1,5 cm. Secos: un mes a la sombra`); a('nbar', 'Barro para pegar', N.vol * (1 - .3 * .15 * .1 / (.315 * .165 * .115)) * k, 'm³', 'Misma tierra de los adobes, tamizada'); a('nmal', 'Malla para muro de adobe', N.ext * k, 'm²', 'Por toda la cara de afuera, amarrada al marco y tapada por el revoque') }
  if (N.k == 'tapial') { a('ntie', 'Tierra para apisonar, suelta', N.vol * 1.5 * k, 'm³', `${m3} m³ de muro. Sin tierra vegetal ni piedras de más de 4 cm`); a('nmol', 'Tablero de 18 mm para moldaje de tapial', Math.max(4, Math.ceil(2 * 2.4 * .9 / 2.98) + 2), 'un', 'Un tramo de 2,40 × 0,90 m por las dos caras, que se va corriendo'); a('ngeo', 'Geomalla entre capas', N.vol / .3 * k, 'm²', 'Una cada 30 cm de alto, unida al marco') }
  if (N.k == 'piedra') { a('npie', 'Piedra de muro', N.vol * .75 * k, 'm³', `${m3} m³ de muro. Caras planas, sin grietas`); a('nmor', 'Mortero de pega 1:4', N.vol * .25 * k, 'm³', 'Una parte de cemento por cuatro de arena') }
  if (rev) { a('nrti', 'Tierra arcillosa para el revoque de afuera', rev * .3 * k, 'm³'); a('nrar', 'Arena para el revoque de afuera', rev * .8 * k, 'm³'); a('nrpa', 'Paja picada para el revoque de afuera', rev * 30 * k, 'kg') } if (rev || N.k == 'tapial') a('ncal', 'Cal para pintar el muro', N.ext * .5, 'kg', 'Dos manos por fuera');
  a('nama', 'Amarra de acero inoxidable al marco', N.ext / AMARRA ** 2 * k, 'un', `Cada ${AMARRA * 100} cm a lo largo y a lo alto, atornillada a un pie derecho`); a('nhum', 'Barrera de humedad sobre el sobrecimiento', N.zoc / ZOC * 1.1, 'm²', 'Fieltro asfáltico o polietileno grueso');
}
export const pasosNat = (N: Nat): string[] => [`Pon la barrera de humedad sobre el sobrecimiento de ${ZOC * 100} cm.`, ...({
  fardo: ['Mide la humedad de cada fardo: 20 % o menos. Aparta los que huelan a moho.', 'Apílalos trabados como ladrillos, bien apretados, y clávalos entre sí con varas.', 'Rellena los huecos con paja y barro, y pon malla en esquinas y aberturas.', 'Da el revoque de barro en dos manos o más, de 2,5 a 5 cm en total. Nada de cemento: encierra la humedad.'],
  adobe: ['Moja la cara de cada adobe y pégalo con barro, trabado y con juntas de 1,5 cm.', 'Sube no más de 1 m por día.', 'Fija la malla por fuera, unida a las amarras.', 'Cuando el muro esté seco, da el revoque de barro y píntalo con cal.'],
  tapial: ['Prueba la tierra: al apretarla queda una bola que se parte al caer de 1,5 m.', 'Llena el moldaje en capas de 15 cm y apisónalas hasta que suenen firmes.', 'Pon geomalla cada 30 cm y corre el moldaje.', 'Tapa el muro de la lluvia hasta que seque y píntalo con cal.'],
  piedra: ['Pon las piedras más grandes abajo y traba las juntas.', 'Cruza una piedra de lado a lado por cada metro cuadrado.', 'Sube no más de 1 m por día y mantén húmedo el mortero.', 'Deja salidas de agua cada 1,5 m en la hilada de abajo.']
} as Record<string, string[]>)[N.k], `Une cada amarra al marco, una cada ${AMARRA * 100} cm.`, 'Pon dinteles propios sobre puertas y ventanas, con 25 cm de apoyo por lado, y alféizares con caída hacia afuera.', 'Sobre el muro grueso reviste con tablas ventiladas.'];
