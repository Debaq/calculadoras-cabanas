/** Cabaña rectangular y tiny house, con o sin ruedas: datos, cálculo, materiales y corrección. No depende de la pantalla.
 *  Ejes: x de izquierda a derecha, y del frente hacia atrás, z desde el piso terminado. */
import { VARA, compraInt, kgCara } from '../comun/interior';
import { clon, f, fp, red, suma } from '../comun/util';
import { Fijas, fijas, revFijas } from '../comun/fijaciones';
import { Otro, Palo0, aparta, conPropias, propias } from '../comun/tengo';
import { ESB, NAT, VUELA, compraNat, natural } from '../comun/natural';
import { Compra, Trozo, repartir, tramos } from '../comun/cortes';
import { CONC, G, Pilote, SUELOS, admisible, hundimiento, pilote } from '../comun/suelo';
import { CF, FUNDA, KW, Lateral, Linea, apoyos, avisosLat, coef, corteTablero, giro, lineas, uLat } from '../comun/lateral';
import { rectangulo, uViga } from '../comun/viga';
import { ACERO, CLAVES, NOM, SECS, STD, VIGASA, esA, resiste } from '../comun/secciones';
import { matConcreto, matPilotes } from '../comun/fundacion';
import { Ladera, apoyosLadera, avisosLadera, ladera, paraMateriales } from '../comun/ladera';
import type { Grupo } from '../comun/precios';
import type { V3 } from '../comun/tres';

export type Lado = 'F' | 'P' | 'I' | 'D';
export interface Vano { c: Lado; t: 'puerta' | 'ventana'; w: number; h: number; z: number; x: number }
export interface Estado {
  nombre: string; cotas: boolean; cotasPl: boolean;
  W: number; L: number; hm: number; techo: string; pend: number; al: number; af: number; T: number; La: number; hl: number; dist: string; Dz: number; wb: number; vanos: Vano[];
  std: string; secMuro: string; sepM: number; secTecho: string; sepT: number; cielo: string; secCum: string; capasCum: number; nPost: number; secTir: string; secAlt: string; capasAlt: number; secPiso: string; sepPiso: number; secMae: string; nb: number; sepPil: number; clav: string; disp: Record<string, number[]>;
  /** lo que ya se tiene */ stock: Palo0[]; otros: Otro[];
  cub: string; anchoPanel: number; ext: string; /** espesor del muro grueso (m) */ eNat: number; eAis: number;
  /** por dentro: muros, cielo y tabiques; espesor del barro (m); barrotes de las barandas */ int: string; eBarro: number; rcie: string; rtab: string; rbar: string;
  apoyo: string; tipoPil: string; dPil: number; base: number; hPil: number; ePil: number; eLosa: number; conc: string; arr: string;
  ejes: number; capEje: number; posEje: number; lanza: number; hCh: number; carga: number; veh: number; anc: number;
  arb: string; dArb: number; /** árbol: alto total, alto y ancho de la copa, tipo de hoja */ hArb: number; hCop: number; aCop: number; hoja: string; capPer: number; nPer: number; capasMae: number; acc: string;
  /** terreno: cuánto baja a lo largo de la casa y hacia qué lado */ desn: number; bajaA: Lado;
  /** palafito: agua máxima junto al apoyo más hundido, ola y corriente */ pal: string; agua: number; ola: number; corr: number; dMad: number;
  /** muro de cada costado: propio ('no'), compartido que construye esta casa ('pone') o la vecina ('usa') */ mcI: string; mcD: string;
  /** la casa a la que se pega por atrás, cuando el proyecto es una ampliación */ ant: Partial<Estado> | null; /** solo para revisarla: su muro de atrás recibe una ampliación */ recibe?: boolean;
  /** muros de troncos */ mur: string; tro: string; dTro: number; sepPin: number; asent: number;
  /** qué se guarda, cuando es una bodega; 'no' en una casa */ guarda: string;
  suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string; qPiso: number; qAlt: number; E: number; fb: number; fc: number;
  merma: number; paq: number; rollo: number; caja: number;
}
/** Lo que se guarda en una bodega y cuánto carga el piso (kPa). `pesado` y `apila`: NCh1537, tabla 3. Leña: 1,5 m a 600 kg/m³ (FAO, pino radiata a medio secar, 550 a 650). Herramientas: supuesto. */
export const GUARDA: Record<string, { n: string; q: number }> = { herra: { n: 'Herramientas y bicicletas', q: 3 }, apila: { n: 'Cajas, muebles y alimentos apilados', q: 6 }, lena: { n: 'Leña hasta 1,5 m de alto', q: 9 }, pesado: { n: 'Cemento, sacos o maquinaria', q: 12 } };
export const esBodega = (S: { guarda?: string }) => !!S.guarda && S.guarda != 'no';
/** Tablero de piso de 18 mm apoyado en dos tramos: uso por flexión (5 MPa) o por flecha de luz/360 (4.500 MPa). Las dos resistencias son supuestos. */
export const uTablero = (q: number, l: number) => { const w = ESP * ESP / 6, I = ESP ** 3 / 12; return Math.max(q * l * l / 8 / (w * 5000), q * l ** 4 / 185 / (4.5e6 * I) / (l / 360)) };
/** Pendiente máxima del techo vivo sin barreras para la tierra (grados). */
export const VIVO = 20;
export const ESP = .018, TABLERO = 1.22 * 2.44, REV = .03;
export const CUB: Record<string, { n: string; kg: number }> = { metal: { n: 'Panel metálico', kg: 6.3 }, teja: { n: 'Teja asfáltica', kg: 12.3 }, madera: { n: 'Tejuela de madera', kg: 18.3 }, paja: { n: 'Paja, junquillo, totora u hojas', kg: 40 }, /* 10 cm de sustrato mojado con plantas, 110 (proveedores: 100 a 125); membranas, drenaje y tablero de 18 mm, 10 */ vivo: { n: 'Techo vivo', kg: 120 } };
export const EXT: Record<string, { n: string; kg: number }> = { madera: { n: 'Tinglado o tabla de madera', kg: 9 }, metal: { n: 'Plancha metálica ondulada', kg: 5 }, fibro: { n: 'Siding de fibrocemento', kg: 11 }, colihue: { n: 'Varas de colihue o quila', kg: 13 }, ...Object.fromEntries(Object.entries(NAT).map(([k, x]) => [k, { n: x.n, kg: 9 }])) }; // sobre el muro grueso va tabla
export { CIELO, INT, kgCara } from '../comun/interior';
export const BARR: Record<string, string> = { madera: 'Barrotes de madera', quila: 'Barrotes de quila o colihue' };
export const APOYO: Record<string, string> = { pilotes: 'Pilotes', losa: 'Losa de concreto', ruedas: 'Remolque con ruedas', arbol: 'Árbol' };
export const ARB: [string, string][] = [['1', 'Un árbol adelante y postes atrás'], ['2', 'Dos árboles, adelante y atrás'], ['4', 'Cuatro árboles, uno por esquina'], ['0', 'Postes: el árbol cruza la terraza sin cargar']];
export const ACC: [string, string][] = [['escala', 'Escala empinada (70°)'], ['escalera', 'Escalera cómoda (36°)']];
/** Espacio libre alrededor del tronco, para que crezca y se mueva (m). Flexión admisible de madera viva (MPa). */
/** Arrastre de la copa con viento fuerte: hoja ancha 0,2 a 25 m/s (Vollsinger, 2005) y pino 0,4 a 30 m/s (Rudnicki, 2004). */
export const HOJA: Record<string, { n: string; c: number }> = { conif: { n: 'Pino u otra conífera', c: .4 }, ancha: { n: 'De hoja ancha', c: .2 } };
export const HOLGURA = .08, FB_ARB = 8, BARANDA = 1.1;
/** Diente de barra de 16 mm entre dos troncos (kN, corte simple en madera de densidad 0,42 con viento o sismo). Aire bajo la casa sobre la cresta de la ola (m). */
export const PIN = 6, FRANCO = .3, VTRO = .25;
export const TRO: Record<string, string> = { redondo: 'Redondo, con canal por debajo', cuadrado: 'Labrado o cepillado, de canto recto' };
export const DIST: Record<string, string> = { libre: 'Un solo ambiente', bano: 'Baño al fondo', dorm: 'Baño y dormitorio al fondo', dorm2: 'Dos dormitorios al fondo y baño' };
export const LADO: Record<Lado, string> = { F: 'Frente', P: 'Atrás', I: 'Izquierda', D: 'Derecha' };
/** Límites para circular en Chile. Ancho y alto: Resolución 1 de 1995 del MTT. Pesos: Ley 18.290. */
export const RUTA = { ancho: 2.6, alto: 4.2, largo: 11, conjunto: 3500, registro: 3860 };
const P = (c: Lado, x: number, w = .9, h = 2.05): Vano => ({ c, t: 'puerta', w, h, z: 0, x }), V = (c: Lado, x: number, w = 1.2, h = 1, z = .95): Vano => ({ c, t: 'ventana', w, h, z, x });
export const DEF: Estado = {
  nombre: 'Mi cabaña', cotas: true, cotasPl: true, W: 4.8, L: 7.2, hm: 2.4, techo: 'dos', pend: 30, al: .4, af: .3, T: 1.8, La: 0, hl: 2.4, dist: 'dorm', Dz: 2.8, wb: 1.7,
  vanos: [P('F', 1.6), V('F', 3.6, 1.5, 1.2, .85), V('I', 2.2, 1.5, 1.1, .9), V('I', 5.9, .5, .5, 1.5), V('D', 2.2, 1.2), V('D', 5.8, 1.2)],
  std: 'cl', secMuro: '2x4', sepM: .4, secTecho: '2x6', sepT: .6, cielo: 'inclinado', secCum: '2x10', capasCum: 2, nPost: 1, secTir: '2x6', secAlt: '2x6', capasAlt: 1, secPiso: '2x6', sepPiso: .4, secMae: '2x8', nb: 3, sepPil: 1.8, clav: '150',
  disp: { '2x2': [3.2], '2x4': [3.2, 4], '2x6': [3.2, 4, 4.8], '2x8': [3.2, 4, 4.8], '2x10': [3.2, 4, 4.8], A4: [6], A6a: [6], A6b: [6], A6c: [6], A8: [6], A10: [6], U4: [3, 6], U6: [6], U8: [6], TR: [4, 5, 6] },
  stock: [], otros: [], cub: 'metal', anchoPanel: .9, ext: 'madera', eNat: .3, eAis: .09, int: 'tabla', eBarro: .04, rcie: 'tabla', rtab: 'tabla', rbar: 'madera',
  apoyo: 'pilotes', tipoPil: 'concreto', dPil: .25, base: .6, hPil: .5, ePil: .6, eLosa: .1, conc: 'obra', arr: 'si',
  ejes: 2, capEje: 2300, posEje: 3.6, lanza: 1.2, hCh: .75, carga: 500, veh: 2300, anc: 4,
  arb: '1', dArb: .45, hArb: 10, hCop: 5, aCop: 3.5, hoja: 'conif', capPer: 10, nPer: 1, capasMae: 2, acc: 'escala',
  desn: 0, bajaA: 'P', pal: 'no', agua: 0, ola: 0, corr: 0, dMad: .15, mcI: 'no', mcD: 'no', ant: null, guarda: 'no', mur: 'marco', tro: 'redondo', dTro: .2, sepPin: .6, asent: 6,
  suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E', qPiso: 2.5, qAlt: 2, E: 8000, fb: 7, fc: 6.5, merma: 10, paq: 10, rollo: 30, caja: 3
};
type Mod = { id: string; n: string; d: string; s: Partial<Estado> };
const ARBOL: Partial<Estado> = { nombre: 'Mi casa en el árbol', apoyo: 'arbol', hm: 2.15, al: .2, af: .15, La: 0, dist: 'libre', nb: 2, tipoPil: 'madera', base: .5, ePil: .8, hPil: 2, secMae: '2x10', secPiso: '2x8', secTecho: '2x4', secCum: '2x6', nPost: 0, clav: '100', eAis: .06 };
const PAL: Partial<Estado> = { nombre: 'Mi palafito', pal: 'si', tipoPil: 'madera', dMad: .25, base: .7, ePil: 1.6, hPil: 2.5, sepPil: 2, nb: 3, secPiso: '2x6', secMae: '2x10', clav: '100', acc: 'escalera', agua: 1.6, ola: .3, corr: .5, techo: 'dos', arr: 'si' };
const TRON: Partial<Estado> = { nombre: 'Mi casa de troncos', mur: 'troncos', dTro: .2, hm: 2.5, pend: 35, al: .6, af: .6, secTecho: '2x8', secPiso: '2x8', sepPil: 1.4, base: .8, ePil: .9, nb: 3, eAis: .09 };
const BOD: Partial<Estado> = { nombre: 'Mi bodega', guarda: 'herra', qPiso: 3, dist: 'libre', T: 0, La: 0, techo: 'una', pend: 10, al: .2, af: .2, hm: 2.2, ext: 'metal', secMuro: '2x4', sepM: .6, secTecho: '2x6', secPiso: '2x6', sepPiso: .4, secMae: '2x8', nPost: 0, clav: '100', tipoPil: 'concreto', hPil: .3 };
export type Grupos = 'bodega' | 'cabana' | 'tiny' | 'arbol' | 'palafito' | 'troncos';
export const MODELOS: Record<Grupos, Mod[]> = {
  bodega: [
    { id: 'herram', n: 'Herramientas', d: 'Un agua, puerta simple', s: { ...BOD, W: 2.4, L: 3, nb: 2, sepPil: 1.5, base: .7, vanos: [P('F', 1.2), V('D', 1.5, .8, .5, 1.4)] } },
    { id: 'taller', n: 'Taller y bodega', d: 'Portón, mesón y repisas', s: { ...BOD, guarda: 'apila', qPiso: 6, W: 4, L: 4.8, hm: 2.4, techo: 'dos', pend: 25, secCum: '2x10', nb: 3, sepPil: 1.8, base: .9, secMae: '2x10', secPiso: '2x8', ext: 'madera', vanos: [P('F', 1.1, 1.6, 2.05), V('I', 2.4, 1.2, .6, 1.4), V('D', 2.4, 1.2, .6, 1.4)] } },
    { id: 'lenera', n: 'Leñera cerrada', d: 'Leña bajo techo, con aire', s: { ...BOD, guarda: 'lena', qPiso: 9, W: 2.4, L: 3.6, nb: 3, sepPil: 1.8, sepPiso: .35, base: .9, secMae: '2x10', vanos: [P('F', 1, 1.2, 1.95), V('I', 1.8, 1.2, .3, 1.7), V('D', 1.8, 1.2, .3, 1.65)] } },
    { id: 'pesada', n: 'Sobre losa', d: 'Para maquinaria y sacos', s: { ...BOD, guarda: 'pesado', qPiso: 12, W: 4.8, L: 6, hm: 2.6, techo: 'dos', pend: 20, secCum: '2x10', capasCum: 3, nPost: 1, apoyo: 'losa', eLosa: .12, vanos: [P('F', 1.3, 2, 2.2), V('I', 3, 1.2, .6, 1.5), V('D', 3, 1.2, .6, 1.5)] } }
  ],
  palafito: [
    { id: 'marea', n: 'Marea', d: 'Costa con marea', s: { ...PAL } },
    { id: 'mirador6', n: 'Muelle', d: 'Un ambiente sobre el agua', s: { ...PAL, W: 3.6, L: 4.8, T: 2.4, dist: 'bano', Dz: 1.5, wb: 1.5, vanos: [P('F', 2.8), V('F', 1.35, .6, 1.1, .95), V('I', 2, 1.8, 1.2, .9), V('D', 2, 1.5, 1.2, .9), V('D', 4.1, .5, .5, 1.5)] } },
    { id: 'crecida', n: 'Crecida', d: 'Junto a un río', s: { ...PAL, hPil: 1.8, agua: .9, ola: 0, corr: 1.2, T: 1.8 } },
    { id: 'ladera', n: 'Ladera', d: 'Cerro que baja 1,8 m hacia el frente', s: { ...PAL, nombre: 'Mi cabaña en ladera', agua: 0, ola: 0, corr: 0, hPil: .6, desn: 1.8, bajaA: 'F', T: 2, base: .8 } }
  ],
  troncos: [
    { id: 'refugiot', n: 'Refugio', d: 'Un ambiente y baño', s: { ...TRON, W: 4.8, L: 6, T: 1.5, dist: 'bano', Dz: 1.6, wb: 1.6, vanos: [P('F', 1.4), V('F', 3.4, 1, 1, .95), V('I', 2, 1.2), V('D', 2, 1.2), V('D', 5.1, .5, .5, 1.4)] } },
    { id: 'patagonia', n: 'Patagonia', d: 'Un dormitorio', s: { ...TRON, W: 5.4, L: 7.8, T: 1.8, dist: 'dorm', Dz: 3, wb: 1.8, vanos: [P('F', 1.6), V('F', 3.9, 1.2, 1, .95), V('I', 2.4, 1.2), V('I', 6.3, .5, .5, 1.4), V('D', 2.4, 1.2), V('D', 6.3, 1.2)] } },
    { id: 'altillot', n: 'Con altillo', d: 'Dormitorio arriba', s: { ...TRON, W: 5, L: 7.2, hm: 2.9, pend: 38, La: 3.4, hl: 2.5, T: 1.8, dist: 'bano', Dz: 1.8, wb: 1.8, secAlt: '2x10', capasAlt: 2, secCum: '2x10', capasCum: 3, sepPin: .5, vanos: [P('F', 1.6), V('F', 3.6, 1, 1, .95), V('I', 2.4, 1.2), V('I', 6.2, .5, .5, 1.4), V('D', 2.4, 1.2), V('P', 1.8, .7, .6, 3.15)] } }
  ],
  cabana: [
    { id: 'refugio', n: 'Refugio', d: 'Un ambiente, un agua', s: { W: 3.6, L: 4.8, hm: 2.3, techo: 'una', pend: 12, T: 1.5, dist: 'bano', Dz: 1.5, wb: 1.5, nb: 3, secTecho: '2x8', clav: '100', vanos: [P('F', 2.95), V('F', 1.9, .8, 1.1, .95), V('I', 2, 1.8, 1.2, .9), V('D', 4.1, .5, .5, 1.5)] } },
    { id: 'pareja', n: 'Pareja', d: 'Un dormitorio', s: { clav: '100' } },
    { id: 'familiar', n: 'Familiar', d: 'Dos dormitorios', s: { W: 6, L: 10.2, hm: 2.45, pend: 30, nPost: 2, T: 2, dist: 'dorm2', Dz: 3, wb: 2, nb: 4, vanos: [P('F', 2), V('F', 4.5, 1.5, 1.2, .85), V('I', 2, 1.5), V('I', 4.6, .9), V('I', 8.7), V('D', 2.2, 1.5), V('D', 5.9, .6, .6, 1.5), V('D', 8.7)] } },
    { id: 'altillo', n: 'Con altillo', d: 'Techo de 45°', s: { W: 4.8, L: 8.4, hm: 2.9, pend: 40, La: 4, hl: 2.5, T: 1.8, dist: 'dorm', Dz: 3, wb: 1.7, nb: 3, secAlt: '2x10', capasAlt: 2, secMuro: '2x6', sepPil: 1.6, clav: '100', vanos: [P('F', .75), V('F', 1.85, 1, 1.1, .95), V('F', 1.8, .9, .8, 2.75), V('P', 1.8, .9, .8, 2.75), V('I', 2.4, 1.5), V('I', 6.9, .5, .5, 1.5), V('D', 2.4, 1.5), V('D', 6.9, 1.2)] } },
    { id: 'fardos', n: 'Fardos', d: 'Fardos de paja y techo vivo', s: { nombre: 'Mi casa de fardos', apoyo: 'losa', ext: 'fardo', eNat: .45, cub: 'vivo', pend: 15, al: .75, af: .75, secTecho: '2x8', capasCum: 3, nPost: 2, clav: '75', vanos: [P('F', 1.1), V('F', 3.5, .9, 1.2, .85), V('I', 2.2, 1.5, 1.1, .9), V('I', 5.9, .5, .5, 1.5), V('D', 2.2, 1.2), V('D', 5.8, 1.2)] } }
  ],
  tiny: [
    { id: 'ruedas', n: 'Ruedas 6 m', d: 'Altillo y baño', s: { nombre: 'Mi tiny house', W: 2.4, L: 6, hm: 2.95, pend: 15, al: .05, af: .1, T: 0, La: 2.2, hl: 2.08, dist: 'bano', Dz: 1.5, wb: 1.5, nPost: 1, secCum: '2x6', secTecho: '2x4', secAlt: '2x6', secPiso: '2x4', clav: '75', apoyo: 'ruedas', ejes: 2, capEje: 2300, posEje: 3.65, lanza: 1.2, ext: 'metal', vanos: [P('D', 2.5, .8, 2), V('F', .6, .8, .8, 1.1), V('I', 1.6, 1.2, .8, 1.1), V('I', 3.4, .8, .7, 1.2), V('D', 1.1, .9, .8, 1.1), V('P', .6, .8, .45, 2.3), V('I', 5.2, .4, .4, 1.5)] } },
    { id: 'mini', n: 'Ruedas 4 m', d: 'Liviana, sin altillo', s: { nombre: 'Mi tiny house', W: 2.3, L: 4.2, hm: 2.3, techo: 'una', pend: 6, al: .08, af: .08, T: 0, La: 0, dist: 'libre', secTecho: '2x4', secPiso: '2x4', secMuro: '2x4', sepM: .6, clav: '100', apoyo: 'ruedas', ejes: 1, capEje: 2300, posEje: 2.5, lanza: 1.2, carga: 250, ext: 'metal', vanos: [P('D', 3, .75, 1.98), V('I', 2.1, 1.2, .7, 1.1), V('F', .65, .9, .7, 1.1), V('D', 1.4, .8, .7, 1.1)] } },
    { id: 'ruedas8', n: 'Ruedas 8 m', d: 'Baño amplio y altillo', s: { nombre: 'Mi tiny house', W: 2.4, L: 8, hm: 2.95, pend: 15, al: .05, af: .1, T: 0, La: 2.4, hl: 2.08, dist: 'bano', Dz: 2, wb: 1.5, nPost: 1, secCum: '2x8', secTecho: '2x4', secAlt: '2x6', secPiso: '2x4', clav: '75', apoyo: 'ruedas', ejes: 3, capEje: 2300, posEje: 4.8, lanza: 1.3, carga: 700, ext: 'metal', vanos: [P('D', 3.2, .8, 2), V('F', .5, .6, .9, 1), V('I', 1.6, 1.2, .9, 1), V('I', 4, 1, .8, 1.1), V('D', 1.3, 1.1, .9, 1), V('D', 4.8, .8, .7, 1.2), V('I', 7, .5, .5, 1.45), V('P', .5, .6, .45, 2.3)] } },
    { id: 'fija', n: 'Fija con altillo', d: 'Sobre pilotes', s: { nombre: 'Mi tiny house', W: 3, L: 7, hm: 3, pend: 35, al: .3, af: .25, T: 1.5, La: 3, hl: 2.35, dist: 'bano', Dz: 1.8, wb: 1.6, nPost: 1, secCum: '2x8', secTecho: '2x4', secAlt: '2x8', nb: 2, secPiso: '2x8', sepPil: 1.8, clav: '100', vanos: [P('F', .85, .9), V('F', 1, .6, .5, 2.75), V('I', 2, 1.5, 1.1, .9), V('I', 6.1, .5, .5, 1.5), V('D', 2, 1.5, 1.1, .9), V('D', 4.2, .9, .9, 1), V('P', 1, .6, .5, 2.75)] } },
    { id: 'patio', n: 'Fija baja', d: 'Un agua, sobre losa', s: { nombre: 'Mi tiny house', W: 3.2, L: 6, hm: 2.3, techo: 'una', pend: 10, al: .3, af: .25, T: 1.5, La: 0, dist: 'bano', Dz: 1.6, wb: 1.6, secTecho: '2x8', apoyo: 'losa', clav: '100', vanos: [P('F', 2.5, .9), V('F', 1.5, .8, 1.1, .95), V('I', 2, 1.8, 1.2, .9), V('D', 2.2, 1.2), V('D', 5.2, .5, .5, 1.5)] } }
  ],
  arbol: [
    { id: 'mirador', n: 'Mirador', d: 'Un árbol y dos postes', s: { ...ARBOL, W: 2.4, L: 2.6, T: 1.4, arb: '1', techo: 'una', pend: 12, sepPil: 3.4, capasMae: 3, nPer: 2, vanos: [P('F', 1.7, .75, 1.95), V('I', 1.3, 1, 1, .9), V('D', 1.3, 1, .8, .9), V('P', 1.2, .6, .6, 1.2)] } },
    { id: 'nido', n: 'Nido', d: 'Dos árboles', s: { ...ARBOL, W: 2.4, L: 2.2, T: 1.3, arb: '2', dArb: .5, sepPil: 3.6, capasMae: 3, pend: 35, vanos: [P('F', 1.7, .75, 1.95), V('I', 1.1, .9, .9, .9), V('D', 1.1, .9, .9, .9)] } },
    { id: 'bosque', n: 'Bosque', d: 'Cuatro árboles', s: { ...ARBOL, W: 2.8, L: 2.8, T: 1, capasMae: 3, arb: '4', dArb: .35, hPil: 2.4, sepPil: 4, pend: 35, al: .15, af: .2, vanos: [P('F', 2, .75, 1.95), V('I', 1.5, 1.2, 1, .9), V('D', 1.5, 1.2, 1, .9), V('P', .8, .8, .8, 1)] } },
    { id: 'refugioa', n: 'Con altillo', d: 'Alrededor del árbol, sobre postes', s: { ...ARBOL, W: 3, L: 4, T: 1.6, arb: '0', dArb: .5, hPil: 1.6, base: .9, ePil: 1.1, capasMae: 3, secAlt: '2x8', secCum: '2x8', hm: 2.9, pend: 35, La: 1.8, hl: 2.2, sepPil: 1.9, vanos: [P('F', 2.2, .8, 2), V('I', 1.2, 1.2, 1, .9), V('D', 1.2, 1.2, 1, .9), V('P', 1, .6, .45, 2.65)] } }
  ]
};
export const completa = (x: Partial<Estado>): Estado => ({ ...clon(DEF), ...x, vanos: x.vanos ?? clon(DEF.vanos), stock: x.stock ?? [], otros: x.otros ?? [], disp: { ...clon(DEF.disp), ...x.disp } });

/* ========== PIEZAS ========== */
/** `p0`–`p1`: eje de la pieza; `up`: hacia dónde va su alto; `n`: piezas juntas; `m`: muro al que pertenece; `et`: etapa de la guía. */
export interface Palo { nom: string; s: string; p0: V3; p1: V3; up: V3; n: number; l: number; et: number; m?: Lado; corte: string; paso?: number; /** ancho propio, para troncos */ an?: number }
export interface Pieza { s: string; nom: string; n: number; l: number; corte: string; tr?: number[] }
export interface Muro { c: Lado; lar: number; alt(u: number): number; area: number; sano: number; trozos: [number, number][] }
export interface Rev { id: string; nom: string; u: number; det: string }
export interface Arbol { x: number; y: number; r: number; carga: boolean; /** hacia dónde sale de la casa */ f: [number, number] }
export interface Tabique { x0: number; y0: number; x1: number; y1: number; p?: number }
/** Van al medio de un apoyo o de un muro continuo: se pueden empalmar sin cálculo especial. */
const EMPALMA = /^(Solera|Viga maestra|Borde|Tapacán|Viga de piso|Viga de cumbrera|Larguero|Zanca exterior|Tronco)/;

/** Alto del muro `c` a la distancia `u` de su origen. */
export const altoMuro = (S: Estado, c: Lado, u: number) => { const t = Math.tan(S.pend * Math.PI / 180), b = (x: number) => S.hm + (S.techo == 'dos' ? S.W / 2 - Math.abs(x) : S.W / 2 - x) * t; return c == 'I' ? b(-S.W / 2) : c == 'D' ? S.hm : b(u - S.W / 2) };
/** Muro compartido con una casa pareada: solo en marcos sobre pilotes o losa, sin muro grueso. */
export const MCOM: [string, string][] = [['no', 'Propio'], ['pone', 'Compartido, lo construye esta casa'], ['usa', 'Compartido, lo construye la vecina']];
export const comparte = (S: Estado) => !esBodega(S) && S.mur != 'troncos' && !NAT[S.ext] && (S.apoyo == 'pilotes' || S.apoyo == 'losa');
/** El proyecto es una ampliación: su muro del frente es el de atrás de la casa que ya está, y queda fuera de su largo. */
export const amplia = (S: Estado) => !!S.ant && comparte(S);
export const muroCom = (S: Estado, c: Lado) => !comparte(S) ? 'no' : c == 'F' ? S.ant ? 'usa' : 'no' : c == 'P' ? S.recibe ? 'pone' : 'no' : S[c == 'I' ? 'mcI' : 'mcD'];
/** Grueso del muro. */
export const grueso = (S: Estado) => S.mur == 'troncos' ? S.dTro : (esA(S.secMuro) ? ACERO[S.secMuro].h : STD[S.std].h[S.secMuro]) / 1000;
/** Alto que suma cada hilada: el tronco redondo calza en el canal del de arriba. */
export const hilada = (S: Estado) => S.hm / Math.max(1, Math.round(S.hm / (S.dTro * (S.tro == 'redondo' ? .93 : 1))));
/** La abertura se sale del muro o choca con otra. */
export function noCabe(S: Estado, v: Vano, vs: Vano[]) {
  const b = STD[S.std].b / 1000, em = grueso(S), lat = v.c == 'I' || v.c == 'D', a0 = lat ? 0 : em, a1 = lat ? S.L : S.W - em, i = v.x - v.w / 2, d = v.x + v.w / 2;
  return i < a0 + 2.5 * b || d > a1 - 2.5 * b || Math.min(altoMuro(S, v.c, i), altoMuro(S, v.c, d)) < v.z + v.h + .12 || S.mur == 'troncos' && !(v.z > S.hm + .1 && !lat) && v.z + v.h * (1 + S.asent / 100) + hilada(S) > S.hm + .01 || vs.some(o => o != v && Math.abs(o.x - v.x) < (o.w + v.w) / 2 + 3 * b - 1e-6 && v.z < o.z + o.h + .15 && o.z < v.z + v.h + .15);
}
export function modelo(S0: Estado, rapido = false) {
  const S = S0, st = STD[S.std], b = st.b / 1000, troncos = S.mur == 'troncos', redondo = S.tro == 'redondo', aTR = redondo ? Math.PI / 4 * S.dTro ** 2 : S.dTro ** 2, alto = (k: string) => k == 'TR' ? S.dTro : esA(k) ? ACERO[k].h / 1000 : st.h[k] / 1000, kgm = (k: string) => k == 'TR' ? aTR * 500 : esA(k) ? ACERO[k].kg : b * alto(k) * 500;
  const av: { n: 'error' | 'aviso'; t: string }[] = [], error = (t: string) => { av.push({ n: 'error', t }) }, aviso = (t: string) => { av.push({ n: 'aviso', t }) };
  const { W, L } = S, rue = S.apoyo == 'ruedas', losa = S.apoyo == 'losa', arb = S.apoyo == 'arbol', bod = esBodega(S), /** parte de lo que carga los pisos que cuenta en sismo: NCh433, 5.5.1 */ kS = bod ? .5 : .25, cara = (t: string) => bod ? 0 : kgCara(S, t), dos = S.techo == 'dos', amp = amplia(S), T = rue || amp ? 0 : S.T, em = grueso(S), hil = hilada(S), pal = S.pal == 'si' && S.apoyo == 'pilotes', desn = S.apoyo == 'pilotes' || losa || arb ? S.desn : 0, an = S.pend * Math.PI / 180, tan = Math.tan(an), cos = Math.cos(an), hT = alto(S.secTecho), acero = esA(S.secMuro);
  const Wi = W - 2 * em, Li = L - (amp ? 1 : 2) * em, sol = S.secMuro == 'A4' ? 'U4' : S.secMuro.startsWith('A6') ? 'U6' : S.secMuro;
  /** alto de los muros en x (0 en el centro) y del punto más alto de la casa */
  const bajo = (x: number) => S.hm + (dos ? W / 2 - Math.abs(x) : W / 2 - x) * tan, vuelo = hT / cos - Math.min(hT / 3, .04), alTecho = (x: number) => bajo(x) + vuelo, H = alTecho(dos ? 0 : -W / 2 - S.al) + .05;
  const La = S.La > 0 ? Math.min(S.La, L) : 0, yAlt = L - La, plano = dos && S.cielo == 'plano' && !La, conCum = dos && !plano;
  const palos: Palo[] = [], pon = (nom: string, s: string, p0: V3, p1: V3, up: V3, et: number, x: Partial<Palo> = {}) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (l > .04) palos.push({ nom, s, p0, p1, up, n: 1, l, et, corte: 'Recto', ...x }) };
  const Z: V3 = [0, 0, 1], X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], pasos = (a: number, z: number, sep: number) => { const n = Math.max(1, Math.ceil((z - a) / sep - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (z - a) * i / n) };

  /* --- piso --- */
  const hj = losa ? 0 : alto(S.secPiso), hMa = losa || rue ? 0 : alto(S.secMae), zt = losa ? S.eLosa : rue ? S.hCh : S.hPil + ESP + hj + hMa, Lp = L + T;
  const rA = S.dArb / 2, hue = rA + HOLGURA, xEsq = W / 2 + S.al + hue, yAtr = L + Math.max(S.af, 0) + hue, nb = arb ? 2 : Math.round(S.nb), xj = pasos(-W / 2 + .1, W / 2 - .1, (W - .2) / (nb - 1)), sepMae = xj[1] - xj[0], yp = !arb ? pasos(amp ? Math.min(S.base, L / 2) : -T + .1, L - .1, S.sepPil) : S.arb == '1' ? pasos(-T / 2, L - .1, S.sepPil) : S.arb == '2' ? pasos(-T / 2, yAtr, S.sepPil) : S.arb == '4' ? pasos(-T + .25, L - .25, S.sepPil) : pasos(-T + .1, L - .1, S.sepPil), luzPil = yp[1] - yp[0], enArb = (i: number) => arb && (S.arb == '1' ? i == 0 : S.arb != '0' && (i == 0 || i == yp.length - 1)), yPos = yp.filter((_, i) => !enArb(i)), npil = S.apoyo == 'pilotes' || arb ? nb * yPos.length : 0, yFin = arb && S.arb == '2' ? yAtr + rA + .1 : L,
    arboles: Arbol[] = !arb ? [] : S.arb == '4' ? [yp[0], yp[yp.length - 1]].flatMap((y, i) => [-1, 1].map(s => ({ x: s * xEsq, y, r: rA, carga: true, f: [s, i ? 1 : -1] as [number, number] }))) : [{ x: 0, y: -T / 2, r: rA, carga: S.arb != '0', f: [0, -1] }, ...(S.arb == '2' ? [{ x: 0, y: yAtr, r: rA, carga: true, f: [0, 1] as [number, number] }] : [])], hoyo = arb && S.arb != '4',
    nMae = arb ? S.capasMae : 2, ypi = pasos(-T + b / 2, L - b / 2, S.sepPiso), sj = ypi[1] - ypi[0];
  /** Cuánto bajó el terreno en un punto (0 a 1) y su profundidad bajo el piso; alto de cada pilote. */
  const kD = (x: number, y: number) => S.bajaA == 'P' ? (y + T) / Lp : S.bajaA == 'F' ? 1 - (y + T) / Lp : S.bajaA == 'D' ? x / W + .5 : .5 - x / W, fondo = (x: number, y: number) => zt + desn * kD(x, y), tAcc = Math.tan((S.acc == 'escala' ? 70 : 36) * Math.PI / 180), zF0 = fondo(W / 2 - .55, -T), zF = !desn ? zF0 : zF0 * tAcc / Math.max(.15, tAcc - (S.bajaA == 'F' ? 1 : S.bajaA == 'P' ? -1 : 0) * desn / Lp), zD = zt + desn, hPils = xj.flatMap(x => yPos.map(y => ({ x, y, h: S.hPil + desn * kD(x, y) }))), hMax = desn ? Math.max(...hPils.map(p => p.h)) : S.hPil, hProm = desn ? suma(hPils, p => p.h) / hPils.length : S.hPil, inclin = desn / (/[ID]/.test(S.bajaA) ? W : Lp), ldr: Ladera = { ...ladera(S, { x0: -W / 2, x1: W / 2, y0: -T, y1: L }, []), desn, p: hPils, hMax, hMin: desn && hPils.length ? Math.min(...hPils.map(p => p.h)) : S.hPil, hProm };
  if (!losa) {
    if (!rue) for (const x of xj) pon(`Viga maestra (${nMae == 3 ? 'triple' : 'doble'})`, S.secMae, [x, -T, -ESP - hj - hMa / 2], [x, yFin, -ESP - hj - hMa / 2], Z, 2, { n: nMae, paso: arb ? undefined : luzPil });
    const cruza = (y: number) => hoyo && Math.abs(y + T / 2) < hue + b;
    for (const y of ypi) if (cruza(y)) for (const s of [-1, 1]) pon('Viga de piso', S.secPiso, [s * (W / 2 - b), y, -ESP - hj / 2], [s * (hue + b), y, -ESP - hj / 2], Z, 3); else pon('Viga de piso', S.secPiso, [-W / 2 + b, y, -ESP - hj / 2], [W / 2 - b, y, -ESP - hj / 2], Z, 3, { paso: rue || arb ? undefined : sepMae });
    if (hoyo) { const a = Math.max(-T, ...ypi.filter(y => y < -T / 2 && !cruza(y))), z = Math.min(L, ...ypi.filter(y => y > -T / 2 && !cruza(y))); for (const s of [-1, 1]) pon('Cabezal de tronco', S.secPiso, [s * (hue + b / 2), a + b / 2, -ESP - hj / 2], [s * (hue + b / 2), z - b / 2, -ESP - hj / 2], Z, 3) }
    for (const s of [-1, 1]) pon('Borde lateral de piso', S.secPiso, [s * (W / 2 - b / 2), -T, -ESP - hj / 2], [s * (W / 2 - b / 2), L, -ESP - hj / 2], Z, 3);
  }

  /* --- árbol: travesaños que abrazan el tronco y riostras --- */
  const xM = W / 2 - .1, zTr = -ESP - hj - hMa, bajaR = Math.min(xM - .1, S.hPil - hMa - .3), acc = arb || pal ? { x: W / 2 - .55, a: S.acc == 'escala' ? .56 : .9, run: zF / Math.tan((S.acc == 'escala' ? 70 : 36) * Math.PI / 180), n: Math.ceil(zF / (S.acc == 'escala' ? .25 : .18)) - 1 } : null;
  if (acc) { const e = acc, sz = S.acc == 'escala' ? '2x6' : '2x10'; for (const s of [-1, 1]) pon('Zanca exterior', sz, [e.x + s * e.a / 2, -T - e.run, -zF], [e.x + s * e.a / 2, -T, 0], Z, 10); for (let i = 1; i <= e.n; i++) { const k = i / (e.n + 1); pon('Peldaño exterior', sz, [e.x - e.a / 2, -T - e.run * (1 - k), -zF * (1 - k)], [e.x + e.a / 2, -T - e.run * (1 - k), -zF * (1 - k)], Y, 10) } }
  if (arb) {
    [...new Set(arboles.filter(t => t.carga).map(t => t.y))].forEach(y => { for (const s of [-1, 1]) { const yy = y + s * (rA + b / 2), xt = S.arb == '4' ? xEsq + .1 : W / 2; pon('Travesaño junto al tronco', S.secMae, [-xt, yy, zTr - hMa / 2], [xt, yy, zTr - hMa / 2], Z, 2); if (S.arb != '4' && bajaR > .2) for (const d of [-1, 1]) pon('Riostra al tronco', '2x6', [d * xM, yy, zTr - hMa], [d * .1, yy, zTr - hMa - bajaR], Z, 2, { corte: 'Extremos según el ángulo del plano' }) } });
    if (hoyo && T < 2 * hue + .3) error(`El tronco de ${f(S.dArb)} m no cabe en la terraza de ${f(T)} m. Alárgala a ${f(Math.ceil((2 * hue + .3) * 10) / 10, 1)} m.`); if (hoyo && S.af > T / 2 - hue) error('El alero del frente choca con el tronco. Acórtalo o alarga la terraza.'); if (hoyo && hue > xM - .25) error('El tronco es muy grueso para este ancho: no queda espacio para las vigas.');
    if (S.arb != '4' && S.arb != '0' && bajaR < .5 * (xM - .1)) error('Las riostras no alcanzan a tomar ángulo. Sube la plataforma o reduce el ancho.'); if (S.dArb < .3 && S.arb != '0') aviso(`Un tronco de ${f(S.dArb)} m es delgado para cargar una casa. Busca uno de 30 cm o más, o usa solo postes.`);
  }

  /* --- muros --- */
  const eje = { F: amp ? -em / 2 : em / 2, P: L - em / 2, I: -W / 2 + em / 2, D: W / 2 - em / 2 }, lad = (c: Lado) => c == 'I' || c == 'D';
  /** punto del muro c a la distancia u de su origen (frente o izquierda) */
  const pt = (c: Lado, u: number, z: number): V3 => lad(c) ? [eje[c], u, z] : [u - W / 2, eje[c], z], hacia = (c: Lado): V3 => lad(c) ? X : Y;
  const altM = (c: Lado) => (u: number) => c == 'I' ? bajo(-W / 2) : c == 'D' ? S.hm : bajo(u - W / 2), muros = {} as Record<Lado, Muro>, pLosa = S.nieve * nieveMu(S.pend), dint: { v: Vano; s: string }[] = [];
  const gT = (CUB[S.cub].kg + 7.2 + (bod ? 1.5 : 11) + kgm(S.secTecho) / S.sepT) * G / cos, F0 = tan, qMin = F0 <= .3 ? 1 - 2.33 * F0 : .3, sT = Math.max(pLosa, qMin), qT = gT + sT; // kPa en planta. Sobrecarga mínima de techo: 1 kPa reducido por pendiente
  const pMuro = troncos ? aTR / hil * 500 : (bod ? 8 : 18) + kgm(S.secMuro) / S.sepM * 1.4 + EXT[S.ext].kg + (bod ? 8 : kgCara(S, S.int)) - 8;
  for (const c of ['F', 'P', 'I', 'D'] as Lado[]) {
    const a0 = lad(c) ? 0 : em, a1 = lad(c) ? L : W - em, alt = altM(c), up = hacia(c), todos = S.vanos.filter(v => v.c == c).sort((p, q) => p.x - q.x), z0 = troncos ? S.hm : 0, enTr = troncos ? todos.filter(v => lad(c) || v.z < z0 + .1) : [], vs = troncos ? todos.filter(v => !enTr.includes(v)) : todos, incl = !lad(c), quie = dos ? [a0, W / 2, a1] : [a0, a1], k = Math.hypot(1, tan);
    const mal = (v: Vano) => noCabe(S, v, todos);
    todos.forEach(v => { if (mal(v)) error(`${v.t == 'puerta' ? 'La puerta' : 'La ventana'} de ${f(v.w)} × ${f(v.h)} m en ${LADO[c].toLowerCase()} no cabe o choca con otra. Muévela o hazla más chica.`) });
    if (troncos) { // hiladas interrumpidas en las aberturas; cada abertura lleva un marco que deja bajar el muro
      const lar = lad(c) ? L : W, nH = Math.round(S.hm / hil); for (let i = 0; i < nH; i++) { const z = (i + .5) * hil; let u = -VTRO; for (const v of [...enTr.filter(v => z > v.z - .01 && z < v.z + v.h * (1 + S.asent / 100)).sort((p, q) => p.x - q.x), null]) { const q = v ? v.x - v.w / 2 : lar + VTRO; if (q - u > .1) pon('Tronco de muro', 'TR', pt(c, u, z), pt(c, q, z), Z, 4, { m: c, an: S.dTro, corte: 'Encaje en cada esquina' }); if (v) u = v.x + v.w / 2 } }
      enTr.forEach(v => { for (const s of [-1, 1]) pon('Jamba deslizante', '2x6', pt(c, v.x + s * (v.w / 2 - b / 2), v.z), pt(c, v.x + s * (v.w / 2 - b / 2), v.z + v.h - b), up, 4, { m: c, corte: 'Con canal para la lengüeta del tronco' }); pon('Cabezal de marco', '2x6', pt(c, v.x - v.w / 2, v.z + v.h - b / 2), pt(c, v.x + v.w / 2, v.z + v.h - b / 2), up, 4, { m: c }) });
    }
    const mc = muroCom(S, c); if (mc != 'no' && lad(c) && todos.length) error(`El muro compartido de la ${LADO[c].toLowerCase()} va sin puertas ni ventanas. Muévelas a otro lado.`);
    if (amp && c == 'F') todos.filter(v => pasoNuevo(S, v)).forEach(v => { // en un muro ya armado: dintel y dos jambas
      const q = qT * S.sepT + pMuro * G * .8, us = (acero ? VIGASA : SECS).filter(s => (S.disp[s] ?? []).length), s = us.find(s => { const r = resiste(s, 2, b, alto(s), S.fb, S.E); return uViga(q, v.w + .08, r.Mr, r.EI, 360) <= 1 }) ?? us[us.length - 1] ?? S.secMuro; dint.push({ v, s });
      pon('Dintel del paso (doble)', s, pt(c, v.x - v.w / 2 - b, v.h + alto(s) / 2), pt(c, v.x + v.w / 2 + b, v.h + alto(s) / 2), Z, 9, { n: 2 }); for (const g of [-1, 1]) pon('Jamba del paso', S.secMuro, pt(c, v.x + g * (v.w + b) / 2, 0), pt(c, v.x + g * (v.w + b) / 2, v.h), up, 9);
    });
    if (mc != 'usa' && (!troncos || !lad(c))) {
    // soleras
    let u = a0; vs.filter(v => v.t == 'puerta').forEach(v => { pon('Solera inferior', sol, pt(c, u, z0 + b / 2), pt(c, v.x - v.w / 2, z0 + b / 2), up, 4, { m: c }); u = v.x + v.w / 2 }); pon('Solera inferior', sol, pt(c, u, z0 + b / 2), pt(c, a1, z0 + b / 2), up, 4, { m: c });
    for (const i of [.5, 1.5]) for (let j = 1; j < (incl ? quie.length : 2); j++) { const [p, q] = incl ? [quie[j - 1], quie[j]] : [a0, a1]; pon(incl && tan > .01 ? 'Solera inclinada' : 'Solera superior', sol, pt(c, p, alt(p) - i * b * (incl ? k : 1)), pt(c, q, alt(q) - i * b * (incl ? k : 1)), up, 4, { m: c, corte: incl ? `Extremos a ${f(90 - S.pend, 0)}°` : 'Recto' }) }
    const tapa = (u: number) => alt(u) - 2 * b * (incl ? k : 1), corte = incl ? `Extremo superior a ${f(S.pend, 0)}°` : 'Recto', pie = (nom: string, u: number, z0: number, z1: number, co = 'Recto', de?: Vano) => { // se interrumpe donde lo cruza otra abertura
      let t: [number, number][] = [[z0, z1]]; for (const h of hue) if (h.v != de && u > h.a - b * .99 && u < h.b + b * .99) t = t.flatMap(([p, q]) => [[p, Math.min(q, h.p)], [Math.max(p, h.q), q]] as [number, number][]).filter(([p, q]) => q - p > .001);
      for (const [p, q] of t) if (q - p > .06) pon(nom, S.secMuro, pt(c, u, p), pt(c, u, q), up, 4, { m: c, corte: q > z1 - .001 ? co : 'Recto' }) };
    // aberturas: dintel calculado, jambas, alféizar y pies cortos
    const lineal = lad(c) ? qT * (W / 2 + S.al) * (dos && conCum ? .5 : 1) + (La && vs.length ? S.qAlt * Wi / 2 : 0) + pMuro * G * .5 : qT * S.sepT + pMuro * G * .8;
    const op = (acero ? VIGASA : SECS).filter(s => (S.disp[s] ?? []).length), uD = (s: string, w: number) => { const r = resiste(s, 2, b, alto(s), S.fb, S.E); return uViga(lineal, w + .08, r.Mr, r.EI, 360) };
    const hue = vs.map(v => { const s = op.find(s => uD(s, v.w) <= 1) ?? op[op.length - 1] ?? S.secMuro, a = v.x - v.w / 2, b1 = v.x + v.w / 2, techo = Math.min(tapa(a), tapa(b1)), hd = alto(s), zd = Math.min(v.z + v.h, techo - hd); return { v, s, a, b: b1, hd, zd, techo, p: v.t == 'puerta' ? 0 : v.z - b, q: zd + hd } });
    hue.forEach(({ v, s, a: i0, b: i1, hd, zd, techo }) => {
      dint.push({ v, s }); if (uD(s, v.w) > 1) aviso(`El dintel de ${f(v.w)} m en ${LADO[c].toLowerCase()} necesita una viga mayor que las consideradas. Angosta la abertura o divídela con un pilar.`);
      if (techo - v.z - v.h <= hd - .005 && !mal(v)) error(`Sobre la abertura de ${f(v.w)} × ${f(v.h)} m en ${LADO[c].toLowerCase()} no queda alto para su dintel de ${f(hd * 100, 0)} cm. Bájala o sube el muro.`);
      pon('Dintel de vano (doble)', s, pt(c, i0 - b, zd + hd / 2), pt(c, i1 + b, zd + hd / 2), Z, 4, { m: c, n: 2 });
      for (const [g, o] of [[i0, -1], [i1, 1]]) { pie('Jamba de vano', g + o * b / 2, v.t == 'puerta' ? z0 : z0 + b, zd, 'Recto', v); pie('Pie derecho', g + o * b * 1.5, z0 + b, tapa(g + o * b * 1.5), corte, v) }
      if (v.t != 'puerta') pon('Alféizar', sol, pt(c, i0, v.z - b / 2), pt(c, i1, v.z - b / 2), up, 4, { m: c });
      const n = Math.max(0, Math.ceil(v.w / S.sepM - 1e-6) - 1); for (let i = 1; i <= n; i++) { const u = i0 + v.w * i / (n + 1); pie('Pie derecho corto', u, zd + hd, tapa(u), corte, v); if (v.t != 'puerta') pie('Pie derecho corto', u, z0 + b, v.z - b, 'Recto', v) }
    });
    const lib = (u: number) => !vs.some(v => u > v.x - v.w / 2 - 2.4 * b && u < v.x + v.w / 2 + 2.4 * b); pasos(a0 + b / 2, a1 - b / 2, S.sepM).forEach(u => { if (lib(u)) pie('Pie derecho', u, z0 + b, tapa(u), corte) });
    }
    // tramos enteros que frenan el empuje: largo mínimo de alto / 3,5; los angostos cuentan menos (SDPWS 4.3.4)
    const hM = lad(c) || troncos ? alt(0) : (alt(a0) + alt(W / 2) + alt(a1)) / 3, bor = [0, ...todos.filter(v => !troncos || enTr.includes(v)).flatMap(v => [v.x - v.w / 2, v.x + v.w / 2]), lad(c) ? L : W], tr: [number, number][] = []; for (let i = 0; i < bor.length; i += 2) if (bor[i + 1] - bor[i] >= hM / 3.5) tr.push([bor[i], bor[i + 1]]);
    const area = lad(c) ? L * alt(0) : dos ? W * (S.hm + W / 4 * tan) : W * (S.hm + W / 2 * tan); muros[c] = { c, lar: lad(c) ? L : W, alt, area, trozos: tr, sano: suma(tr, ([p, q]) => (q - p) * Math.min(1, 2 * (q - p) / hM)) * (mc == 'no' ? 1 : .5) }; // el compartido frena también a la vecina: la mitad para cada una
  }
  let tronDin = { w: 0, q: 0 };
  if (!amp) { if (!S.vanos.some(v => v.t == 'puerta')) error('Falta una puerta exterior.') }
  else { if (!S.vanos.some(v => v.c == 'F' && v.t == 'puerta')) error('Falta el paso hacia la casa que ya está. Agrega una puerta en ese muro.'); if (![...completa(S.ant!).vanos.filter(v => v.c != 'P'), ...S.vanos.filter(v => v.c != 'F')].some(v => v.t == 'puerta')) error('La casa queda sin puerta hacia afuera: la de atrás pasó a ser el paso. Agrega una en la ampliación.') }

  /* --- cumbrera, altillo y techo --- */
  const zAltB = S.hl - ESP - alto(S.secAlt), ncu = conCum ? S.nPost + 1 : 1, yCu = amp ? b : em / 2, luzC = (amp ? L - em / 2 - yCu : L - em) / ncu, hC = alto(S.secCum), zCu = bajo(0) - .01;
  if (conCum) {
    pon(`Viga de cumbrera (${S.capasCum == 3 ? 'triple' : 'doble'})`, S.secCum, [0, 0, zCu - hC / 2], [0, L, zCu - hC / 2], Z, 5, { n: S.capasCum, paso: luzC });
    for (let i = 0; i <= ncu; i++) { const y = yCu + luzC * i, borde = i == 0 || i == ncu, enAlt = La && y > yAlt - .05 && !borde, tapaV = borde && S.vanos.some(v => v.c == (i ? 'P' : 'F') && Math.abs(v.x - W / 2) < v.w / 2 + b && (!troncos || v.z > S.hm)); pon('Pilar de cumbrera (doble)', troncos ? '2x6' : S.secMuro, [0, y, enAlt ? S.hl : borde && troncos ? S.hm + b : b], [0, y, zCu - hC], X, 5, { n: 2 }); if (tapaV) aviso(`La abertura al centro ${i ? 'de atrás' : 'del frente'} corta el pilar de la cumbrera: su dintel recibe esa carga. Muévela del centro o calcula ese dintel.`) }
  }
  const yAl = La ? pasos(Math.max(yAlt, em) + b / 2, L - em - b / 2, S.sepT) : [];
  if (La) { yAl.forEach(y => pon('Viga de altillo', S.secAlt, [-W / 2 + em, y, zAltB + alto(S.secAlt) / 2], [W / 2 - em, y, zAltB + alto(S.secAlt) / 2], Z, 5, { n: S.capasAlt })); for (const s of [-1, 1]) pon('Larguero de altillo', S.secAlt, [s * (Wi / 2 - b / 2), Math.max(yAlt, em), zAltB - alto(S.secAlt) / 2], [s * (Wi / 2 - b / 2), L - em, zAltB - alto(S.secAlt) / 2], Z, 5) }
  const y0T = amp ? S.af : -S.af, yc0 = pasos(y0T + (amp ? -b : b) / 2, L + S.af - b / 2, S.sepT), yc = amp ? yc0.slice(1) : yc0, LR = L + S.af - y0T, sc = yc0[1] - yc0[0], sin = Math.sin(an), cor = hT / 2 / cos - Math.min(hT / 3, .04); // eje del cabio sobre el muro
  const zc = (x: number) => bajo(x) + cor, nD: V3 = [sin, 0, cos], nI: V3 = [-sin, 0, cos], xa = W / 2 + S.al, Lc = dos ? xa / cos : (W + 2 * S.al) / cos;
  yc.forEach(y => { if (dos) { pon('Cabio', S.secTecho, [b / 2, y, zc(b / 2)], [xa, y, zc(xa)], nD, 6, { corte: `Cumbrera a ${f(90 - S.pend, 0)}°, con rebaje sobre el muro` }); pon('Cabio', S.secTecho, [-b / 2, y, zc(b / 2)], [-xa, y, zc(xa)], nI, 6, { corte: `Cumbrera a ${f(90 - S.pend, 0)}°, con rebaje sobre el muro` }) } else pon('Cabio', S.secTecho, [-xa, y, zc(-xa)], [xa, y, zc(xa)], nD, 6, { corte: 'Con rebaje sobre cada muro' }) });
  if (plano) yc.filter(y => y > 0 && y < L).forEach(y => pon('Tirante de cielo', S.secTir, [-W / 2, Math.min(L - b, y + b), S.hm + alto(S.secTir) / 2], [W / 2, Math.min(L - b, y + b), S.hm + alto(S.secTir) / 2], Z, 6));
  if (S.al > .1) for (const s of [-1, 1]) if (muroCom(S, s < 0 ? 'I' : 'D') == 'no') pon('Tapacán', S.secTecho == '2x4' ? '2x4' : '2x6', [s * (xa + b / 2 * cos), y0T, zc(dos ? xa : s * xa)], [s * (xa + b / 2 * cos), L + S.af, zc(dos ? xa : s * xa)], Z, 6);

  /* --- tabiques y escalera --- */
  const tab: Tabique[] = [], dis = bod ? 'libre' : S.dist, hTab = La ? Math.min(zAltB, S.hm) : Math.min(S.hm, 2.6), Dz = Math.min(S.Dz, L - 1.5), y1 = L - Dz, xb = -W / 2 + em + S.wb; let nPI = 0;
  if (dis != 'libre') {
    tab.push({ x0: -W / 2 + em, y0: y1, x1: W / 2 - em, y1, p: dis == 'bano' ? 0 : dis == 'dorm2' ? W / 4 : (xb + W / 2 - em) / 2 }); nPI++;
    if (dis == 'dorm') { tab.push({ x0: xb, y0: y1, x1: xb, y1: L - em }); nPI++ }
    if (dis == 'dorm2') { tab.push({ x0: 0, y0: y1, x1: 0, y1: L - em }); nPI += 2; const yb = y1 - 1.9; tab.push({ x0: W / 2 - em - S.wb, y0: yb, x1: W / 2 - em, y1: yb }, { x0: W / 2 - em - S.wb, y0: yb, x1: W / 2 - em - S.wb, y1, p: yb + .95 }); if (yb < 1.5) error('El baño no cabe delante de los dormitorios. Alarga la cabaña o reduce los dormitorios.') }
    if (dis == 'dorm' && Wi - S.wb < 2) error('El baño deja menos de 2 m para el dormitorio.'); if (Dz < 1.2) error('La zona del fondo es muy corta para un baño.');
  }
  const sTab = acero ? 'A4' : '2x4', sTsol = acero ? 'U4' : '2x4'; tab.forEach(t => { const l = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), d = (z: number) => { pon('Solera de tabique', sTsol, [t.x0, t.y0, z], [t.x1, t.y1, z], t.x0 == t.x1 ? X : Y, 9) }; d(b / 2); d(hTab - b / 2); pasos(b / 2, l - b / 2, .6).forEach(u => { const k = u / l; pon('Pie derecho de tabique', sTab, [t.x0 + (t.x1 - t.x0) * k, t.y0 + (t.y1 - t.y0) * k, b], [t.x0 + (t.x1 - t.x0) * k, t.y0 + (t.y1 - t.y0) * k, hTab - b], t.x0 == t.x1 ? X : Y, 9) }) });
  const aTab = suma(tab, t => Math.hypot(t.x1 - t.x0, t.y1 - t.y0)) * hTab - nPI * 1.6, esc = La ? { x: W / 2 - em - .4, run: S.hl / Math.tan(70 * Math.PI / 180), n: Math.ceil(S.hl / .25) - 1 } : null;
  if (esc) { for (const s of [-1, 1]) pon('Zanca de escalera', acero ? '2x6' : '2x6', [esc.x + s * .28, yAlt - esc.run, 0], [esc.x + s * .28, yAlt, S.hl], [0, -Math.sin(1.22), Math.cos(1.22)], 9); for (let i = 1; i <= esc.n; i++) { const k = i / (esc.n + 1); pon('Peldaño', '2x6', [esc.x - .26, yAlt - esc.run * (1 - k), S.hl * k], [esc.x + .26, yAlt - esc.run * (1 - k), S.hl * k], Y, 9) } }

  /* --- dintel de tronco --- */
  if (troncos) { const w = Math.max(0, ...S.vanos.filter(v => v.z < S.hm).map(v => v.w)), q = qT * (W / 2 + S.al) * (conCum ? .5 : 1) + (La ? S.qAlt * Wi / 2 : 0) + pMuro * G * .3; tronDin = { w, q } }

  /* --- lista de piezas y compra --- */
  const ag = new Map<string, Pieza>(), largos = (s: string) => { const a = [...S.disp[s] ?? []].sort((p, q) => p - q); return a.length ? a : [esA(s) ? 6 : 3.2] }, sinL = new Set<string>(), corta = new Map<string, number>();
  const tro: Record<string, Trozo[]> = {}, libre = propias(S.stock), resv = clon(libre); let empalmes = 0;
  palos.forEach((p, i) => {
    const l = Math.ceil(p.l * 1000 - 1e-6) / 1000, ls = largos(p.s), max = ls[ls.length - 1], mia = l > max + 1e-6 && aparta(resv[p.s], l, p.n), k = `${p.nom}|${p.s}|${l}|${p.corte}${mia ? '|mia' : ''}`; if (!(S.disp[p.s] ?? []).length) sinL.add(p.s); let x = ag.get(k);
    if (!x) { x = { s: p.s, nom: p.nom, n: 0, l, corte: p.corte }; if (l > max + 1e-6 && !mia) x.tr = tramos(l, max, p.paso, false); ag.set(k, x) } x.n += p.n;
    if (x.tr) { empalmes += (x.tr.length - 1) * p.n; if (!EMPALMA.test(p.nom)) corta.set(`${p.nom}|${p.s}`, Math.max(l, corta.get(`${p.nom}|${p.s}`) ?? 0)) }
    if (!rapido) for (let j = 0; j < p.n; j++) (x.tr ? tramos(l, max, p.paso, (i + j) % 2 == 1) : [l]).forEach(q => (tro[p.s] ??= []).push({ l: mia ? q : Math.min(q, max), nom: p.nom + (x!.tr ? ' (tramo)' : '') }));
  });
  const piezas = [...ag.values()], compra: Record<string, Compra> = {}; if (!rapido) for (const s in tro) compra[s] = repartir(tro[s], largos(s), libre[s]);
  if (sinL.size) error(`No marcaste ningún largo para ${[...sinL].map(NOM).join(', ')}. Márcalo en «Qué tienes disponible» o elige otra medida.`);
  corta.forEach((l, k) => { const [n, s] = k.split('|'); aviso(`${n}: mide ${f(l)} m y el largo máximo que marcaste en ${NOM(s)} es ${f(largos(s).slice(-1)[0], 1)} m. No conviene empalmarla: consigue un largo mayor o reduce el ancho.`) });

  /* --- revisión de vigas --- */
  const rev: Rev[] = [], viga = (id: string, nom: string, w: number, l: number, s: string, n: number, lim: number, x = '') => { const r = resiste(s, n, b, alto(s), S.fb, S.E); rev.push({ id, nom, u: uViga(w, l, r.Mr, r.EI, lim), det: `${n > 1 ? `${n} de ` : ''}${NOM(s)}, luz de ${f(l)} m${x}` }) };
  if (!losa) viga('piso', 'Vigas de piso', S.qPiso * sj, rue ? Math.min(1.5, W - .4) : sepMae, S.secPiso, 1, 360, rue ? ' entre los largueros del remolque' : '');
  if (bod && !losa) rev.push({ id: 'tab', nom: 'Tablero del piso', u: uTablero(S.qPiso, sj), det: `18 mm sobre vigas cada ${f(sj)} m` });
  if (La) viga('alt', 'Vigas del altillo', S.qAlt * S.sepT, Wi, S.secAlt, S.capasAlt, 360);
  viga('cab', 'Cabios del techo', qT * sc * cos * cos, (dos ? W / 2 : W - em) / cos, S.secTecho, 1, 240);
  if (tronDin.w) { const I = redondo ? Math.PI / 64 * S.dTro ** 4 : S.dTro ** 4 / 12; rev.push({ id: 'dtr', nom: 'Tronco sobre las aberturas', u: uViga(tronDin.q, tronDin.w, S.fb * 1000 * I / (S.dTro / 2), S.E * I * 1e12, 360), det: `Ø ${f(S.dTro * 100, 0)} cm, luz de ${f(tronDin.w)} m` }) }
  if (conCum) viga('cum', 'Viga de cumbrera', qT * W / 2, luzC, S.secCum, S.capasCum, 300);
  const empuje = plano ? qT * sc * W * W / 8 / (W / 2 * tan) : 0, clavosT = Math.ceil(empuje / .55 - 1e-6);
  if (plano) { viga('tir', 'Tirantes de cielo', .3 * sc, W, S.secTir, 1, 240); rev.push({ id: 'uni', nom: 'Unión de cabio con tirante', u: clavosT / 12, det: `Tira ${f(empuje, 1)} kN: ${clavosT} clavos de 4 × 90 mm por unión, hasta 12` }) }
  const cg0 = S.apoyo == 'pilotes', loW = qT * (W / 2 + S.al) * (conCum ? .5 : 1) + pMuro * S.hm * G + (La ? S.qAlt * W / 2 : 0); // carga por metro sobre los muros largos
  const pone = (['I', 'D'] as Lado[]).some(c => muroCom(S, c) == 'pone'), usa = (c: Lado) => muroCom(S, c) == 'usa', loV = pone ? qT * (W / 2 + S.al) * (conCum ? .5 : 1) + (La ? S.qAlt * W / 2 : 0) : 0; // techo y altillo de la vecina, supuesta igual a esta
  const mae = S.qPiso * sepMae / 2 + loW; let Pa = 0, Pp = 0;
  if (arb) { // la carga de cada viga maestra baja en cada fila, según el largo que le toca
    const vol = [yp[0] + T, yFin - yp[yp.length - 1]], tr = yp.map((_, i) => (i ? luzPil / 2 : vol[0]) + (i < yp.length - 1 ? luzPil / 2 : Math.max(0, L - yp[i]))); tr.forEach((t, i) => { if (enArb(i)) Pa = Math.max(Pa, mae * t); else Pp = Math.max(Pp, mae * t) });
    viga('mae', 'Vigas maestras', mae, Math.max(luzPil, 2 * vol[0], 2 * Math.max(0, L - yp[yp.length - 1])), S.secMae, nMae, 300);
    if (Pa) { const r = resiste(S.secMae, 2, b, hMa, S.fb, S.E); if (S.arb == '4') rev.push({ id: 'tra', nom: 'Travesaños entre árboles', u: Pa * Math.max(.05, xEsq - rA - xM) / r.Mr, det: `2 de ${NOM(S.secMae)}, cada viga maestra apoya con ${fp(Pa / G)} kg` });
      else if (bajaR > .2) { const lr = Math.hypot(bajaR, xM - .1), N = Pa / 2 * lr / bajaR, h6 = st.h['2x6'] / 1000, Fe = .5 * S.E / (lr / b) ** 2, q = Fe / S.fc, k = (1 + q) / 1.6; rev.push({ id: 'rio', nom: 'Riostras al tronco', u: N * 1000 / (b * h6 * 1e6) / (S.fc * (k - Math.sqrt(k * k - q / .8))), det: `2x6 de ${f(lr)} m, comprime ${fp(N / G)} kg` }) }
      const pp = Pa / (S.arb == '4' ? 2 : 1) / S.nPer; rev.push({ id: 'per', nom: 'Pernos al árbol', u: pp / S.capPer, det: `Cada uno carga ${f(pp, 1)} de ${f(S.capPer, 1)} kN` }) }
    if (Pp && /madera|dado/.test(S.tipoPil)) { const d = S.tipoPil == 'dado' ? .09 : .13, A = S.tipoPil == 'dado' ? .0081 : .0177, Fe = .5 * S.E / (S.hPil / d) ** 2, q = Fe / S.fc, k = (1 + q) / 1.6; rev.push({ id: 'pos', nom: 'Postes', u: Pp / (A * 1000 * S.fc * (k - Math.sqrt(k * k - q / .8))), det: `De ${f(S.hPil)} m de alto libre, cargan ${fp(Pp / G)} kg` }) }
  }
  if (cg0) viga('mae', 'Vigas maestras', Math.max(S.qPiso * sepMae / 2 + loW + loV, nb > 2 ? S.qPiso * sepMae + (conCum && nb % 2 ? qT * W / 2 * .4 : 0) : 0), amp ? Math.max(luzPil, 2 * yp[0]) : luzPil, S.secMae, 2, 300);
  if (!troncos) { // pie derecho más alto: compresión del techo y viento de cara
    const h = Math.max(S.hm, bajo(-W / 2)) - 3 * b, N = (loW + loV) * S.sepM, w = KW * S.viento * 1.1 * S.sepM; let u: number;
    if (acero) { const r = resiste(S.secMuro, 1, b, em, S.fb, S.E), Ne = Math.PI ** 2 * r.EI / (h * 1000) ** 2 / 1000 / 1.92; u = N / Ne + w * h * h / 8 / r.Mr } else { const r = rectangulo(b * 1000, em * 1000, S.fb * 1.33, S.E), Fe = .5 * S.E / (h / em) ** 2, q = Fe / S.fc, k = (1 + q) / 1.6, Cp = k - Math.sqrt(k * k - q / .8), fc = N * 1000 / (b * em * 1e6); u = (fc / (S.fc * Cp)) ** 2 + w * h * h / 8 / r.Mr / Math.max(.05, 1 - fc / Fe) }
    rev.push({ id: 'pie', nom: 'Pies derechos', u, det: `${NOM(S.secMuro)} cada ${f(S.sepM)} m, de ${f(h)} m: carga del techo${pone ? ' de las dos casas' : ''} con viento` });
  }

  /* --- pesos, con su posición --- */
  const mas: { t: string; kg: number; x: number; y: number; z: number; zo: 'techo' | 'muro' | 'alt' | 'piso' }[] = [], pesa = (t: string, kg: number, x: number, y: number, z: number, zo: 'techo' | 'muro' | 'alt' | 'piso') => { if (kg > 0) mas.push({ t, kg, x, y, z, zo }) };
  const ET = { 2: 'piso', 3: 'piso', 4: 'muro', 5: 'alt', 6: 'techo', 9: 'muro', 10: 'piso' } as Record<number, 'techo' | 'muro' | 'alt' | 'piso'>;
  palos.forEach(p => pesa('Estructura de madera y acero', p.l * p.n * kgm(p.s) * 1.03, (p.p0[0] + p.p1[0]) / 2, (p.p0[1] + p.p1[1]) / 2, (p.p0[2] + p.p1[2]) / 2, /cumbrera/.test(p.nom) ? 'techo' : ET[p.et]));
  const aVan = (c: Lado) => suma(S.vanos.filter(v => v.c == c), v => v.w * v.h), aTecho = Lc * LR * (dos ? 2 : 1), aPiso = Wi * Li, zR = dos ? S.hm + W / 4 * tan : S.hm + W / 2 * tan, aM = (c: Lado) => troncos ? lad(c) ? 0 : Math.max(0, W * W / 4 * tan - suma(S.vanos.filter(v => v.c == c && v.z > S.hm), v => v.w * v.h)) : Math.max(0, muros[c].area - aVan(c)), aTro = troncos ? 2 * (W + L) * S.hm - suma(S.vanos.filter(v => v.z < S.hm), v => v.w * v.h) : 0, aMuros = suma(Object.values(muros), m => aM(m.c)), /** los que construye esta casa y los que dan al exterior */ aEst = suma(Object.values(muros).filter(m => !usa(m.c)), m => aM(m.c)), aFor = suma(Object.values(muros).filter(m => muroCom(S, m.c) == 'no'), m => aM(m.c)), dAis = bod ? 0 : 14 * S.eAis, kPi = bod ? 11.7 : 21.7;
  const nat = NAT[S.ext] && !troncos && !arb && !rue && S.pal != 'si' ? natural(S.ext, S.eNat, W, L, Math.max(1, Math.min(S.hm, bajo(W / 2 + S.eNat))), S.vanos) : null, eN = nat?.e ?? 0;
  pesa('Techo: tablero, cubierta y listones', aTecho * (7.2 + CUB[S.cub].kg + 1.5), dos ? 0 : -.02, L / 2, zR + .15, 'techo'); pesa('Aislamiento y revestimiento interior', (plano ? W * L : W * L / cos) * (dAis + cara(S.rcie)), 0, L / 2, zR, 'techo');
  for (const c of ['F', 'P', 'I', 'D'] as Lado[]) { const p = pt(c, muros[c].lar / 2, muros[c].alt(muros[c].lar / 2) / 2); pesa('Muros: tablero y revestimiento exterior', aM(c) * (usa(c) ? 0 : muroCom(S, c) == 'pone' ? 7.2 : 7.2 + EXT[S.ext].kg + .5), ...p, 'muro'); pesa('Aislamiento y revestimiento interior', aM(c) * ((usa(c) ? 0 : dAis) + cara(S.int)), ...p, 'muro'); if (nat) pesa('Muro grueso', nat.kg * muros[c].lar / (2 * (W + L)), p[0], p[1], nat.h / 2, 'muro') }
  S.vanos.forEach(v => { const p = pt(v.c, v.x, v.z + v.h / 2); pesa('Puertas y ventanas', v.w * v.h * 30, ...p, 'muro') });
  tab.forEach(t => pesa('Tabiques', Math.hypot(t.x1 - t.x0, t.y1 - t.y0) * hTab * 2 * kgCara(S, S.rtab), (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, hTab / 2, 'muro'));
  if (!losa) pesa('Piso y terraza', W * L * (bod ? 11.7 : 11.7 + 2 + 8) + W * T * 14, 0, (W * L * kPi * L / 2 - W * T * 14 * T / 2) / (W * L * kPi + W * T * 14), -.05, 'piso'); if (La) pesa('Piso de altillo', Wi * La * 14, 0, L - La / 2, S.hl, 'alt');
  if (dis != 'libre') pesa('Cocina, baño e instalaciones', rue ? 130 : 220, 0, dis == 'dorm2' ? y1 - 1 : L - Dz / 2, .5, 'piso'); if (!bod) pesa(arb || amp ? 'Instalaciones' : 'Cocina, baño e instalaciones', arb || amp ? 40 : rue ? 90 : 160, -Wi / 4, Math.min(L * .45, y1 - .5), .5, 'piso');
  const casa = suma(mas, m => m.kg), zona = (z: string) => suma(mas.filter(m => m.zo == z), m => m.kg), items = [...new Set(mas.map(m => m.t))].map(t => [t, suma(mas.filter(m => m.t == t), m => m.kg)] as [string, number]);
  const kT = zona('techo'), kM = zona('muro'), kA = zona('alt'), kP = zona('piso'), aAlt = La ? Wi * (L - em - Math.max(yAlt, em)) : 0;

  /* --- viento y sismo en los muros --- */
  const qa = Math.max(0, S.qAlt - (bod ? 0 : .5)), qp = Math.max(0, S.qPiso - (bod ? 0 : .5)), Rs = troncos ? 2 : acero ? 3 : 5.5, ct = troncos ? { s: PIN / S.sepPin, w: PIN / S.sepPin } : corteTablero(S.clav), alM = zR + vuelo, lat: Lateral = { rev: [], lin: [], tens: 0, largoT: 0 }, sup = (kT + kM + kA - (nat?.kg ?? 0) + kS * qa * aAlt / G) * G, gru = (c: Lado) => (nat?.kg ?? 0) * G * muros[c].lar / (2 * (W + L)), Csup = Math.max(coef(S, Rs as 2 | 3 | 5.5), rue ? .5 : 0);
  let tiron = 0, nHD = 0, vMax = 0, Vsup = 0, fij: Fijas | null = null;
  // giro de la planta: el peso empuja en su centro y los muros resisten en el suyo. Techo rígido con 10 % de excentricidad accidental (NCh433), o repartido por mitades; vale lo peor
  const alto_ = mas.filter(m => m.zo != 'piso' && m.t != 'Muro grueso'), kAlto = suma(alto_, m => m.kg), cmx = suma(alto_, m => m.kg * m.x) / kAlto, cmy = suma(alto_, m => m.kg * m.y) / kAlto, sn = (c: Lado) => Math.max(.001, muros[c].sano), EG: Linea[] = [{ d: 'x', p: 0, k: sn('F') }, { d: 'x', p: L, k: sn('P') }, { d: 'y', p: -W / 2, k: sn('I') }, { d: 'y', p: W / 2, k: sn('D') }];
  const parte = (c: Lado, sismo: boolean) => { const fr = c == 'F' || c == 'P'; return giro(EG, fr ? 'x' : 'y', fr ? sismo ? cmy : L / 2 : sismo ? cmx : 0, sismo ? .1 * (fr ? L : W) : 0)['FPID'.indexOf(c)] };
  for (const [cs, nom, exp] of [['FP', 'Muros de frente y atrás', L], ['ID', 'Muros de los costados', W]] as ['FP' | 'ID', string, number][]) {
    const Qs = Csup * (sup / 2 + gru(cs == 'FP' ? 'I' : 'F') / 2), Qw = KW * CF * S.viento * exp * (alM - S.hm * .5) / 2; let peor = { u: 0, c: 'F' as Lado, F: 0, g: 0 };
    for (const c of cs as unknown as Iterable<Lado>) { const m = muros[c], s = Math.max(m.sano, .001), ps = Math.max(.5, parte(c, true)), pw = Math.max(.5, parte(c, false)), Fs = 2 * Qs * ps, Fw = 2 * Qw * pw, u = Math.min(9.99, Math.max(Fs / ct.s, Fw / ct.w) / s); if (u >= peor.u) peor = { u, c, F: Math.max(Fs, Fw), g: Math.max(Fs / Qs, Fw / Qw) - 1 }; const v = Math.max(Fs, Fw) / s, tk = v * S.hm - .6 * (pMuro * S.hm * G + (lad(c) ? gT * W / 4 : 0)) * Math.min(...m.trozos.map(t => t[1] - t[0]), 9) / 2; if (m.trozos.length) { tiron = Math.max(tiron, tk); if (tk > 1 && !usa(c)) nHD += 2 * m.trozos.length; vMax = Math.max(vMax, v) } } Vsup = Math.max(Vsup, 2 * Math.max(Qs, Qw));
    const m = muros[peor.c]; lat.rev.push({ nom, u: peor.u, det: m.trozos.length ? `El más exigido es ${LADO[peor.c].toLowerCase()}: recibe ${f(peor.F, 1)} kN y le quedan ${f(suma(m.trozos, t => t[1] - t[0]))} m de muro entero${muroCom(S, peor.c) == 'no' ? '' : lad(peor.c) ? ', compartido con la vecina' : ', compartido con la otra parte de la casa'}${peor.g > .02 ? `. El giro de la planta le suma ${f(peor.g * 100, 0)} %` : ''}` : `En ${LADO[peor.c].toLowerCase()} no queda ningún tramo de muro entero`, con: troncos ? 'Junta más las barras entre troncos, angosta aberturas o júntalas para dejar tramos enteros.' : 'Clava el tablero más junto, angosta aberturas o júntalas para dejar tramos enteros.' });
  }
  if (nat && NAT[nat.k].tau) { let p = { u: 0, c: 'F' as Lado, l: 0, q: 0 }; for (const c of ['F', 'P', 'I', 'D'] as Lado[]) { const l = Math.max(.01, muros[c].lar + 2 * eN - suma(S.vanos.filter(v => v.c == c && v.z < nat.h), v => v.w)), q = coef(S, 2) * gru(c), u = q / (l * eN * NAT[nat.k].tau); if (u > p.u) p = { u, c, l, q } } lat.rev.push({ nom: 'Muro grueso', u: p.u, det: `${LADO[p.c]} resiste a lo largo ${f(p.q, 1)} kN de su propio peso con ${f(p.l)} m de muro entero`, con: 'Angosta aberturas o hazlas menos.' }) }
  if (!acero && !rue) {
    const Cp = coef(S, 2), Va = Math.max(Cp * (casa - (nat?.kg ?? 0)) * G, KW * CF * S.viento * H * LR); fij = fijas({ V: Vsup, nCab: 2 * yc.length, v: vMax, losa, sol: !troncos, Vp: Vsup + (losa ? 0 : Csup * kP * G), nVig: losa ? 0 : ypi.length * xj.length, Va, nAnc: cg0 && npil ? npil : 0 });
    lat.rev.push(revFijas(fij));
  }
  /* --- fundación --- */
  const HH = H, Fv = CF * S.viento * HH * LR, res = { casa, fund: 0, uso: 0, nieve: pLosa * (W + 2 * S.al) * LR / G, N: 0, s: 0, q: admisible(S), u: null as number | null, as: 0, lev: 0, porSismo: false }; let Pz: Pilote | null = null, PzM: Pilote | null = null, socav = 0, empAgua = 0, lo: { area: number; per: number; an: number; al: number; vol: number } | null = null;
  const lineaD = ((kT + kM + kA) / 2 / L) * G, lineaV = (qa * aAlt) / 2 / L, lineaN = res.nieve * G / 2 / L, veD = pone ? (kT + kA) / 2 / L * G : 0, veV = pone ? lineaV : 0, veN = pone ? lineaN : 0;
  res.uso = (qp * W * (losa ? L : Lp) + qa * aAlt) / G;
  if (cg0) {
    Pz = pilote({ ...S, hPil: hMax, dMad: S.dMad }); const kp = Pz.kg * G, kn = (Pz.kg - Pz.vEnt * 1600) * G, qD = kP / W / Lp * G, dB = lineaD + qD * sepMae / 2, vB = lineaV + qp * sepMae / 2, wB = Fv * (HH / 2 + zD) / (W - .2) / Lp, C = coef(S, S.arr == 'si' ? 3 : 2), wBs = C * G * (kT * (zR + zD) + kM * (S.hm / 2 + zD) + (kA + kS * qa * aAlt / G) * (S.hl + zD) + (kP + kS * qp * W * Lp / G) * zD) / (W - .2) / Lp;
    const lzP = amp ? Math.max(luzPil, yp[0] + luzPil / 2) : luzPil, borde = (veD + Math.max(dB + vB + veV, dB + lineaN + veN, dB + .75 * (vB + veV + lineaN + veN + KW * wB))) * lzP + kn, centro = nb > 2 ? (qD + qp) * sepMae * lzP + kn + (conCum && nb % 2 ? (kT / 2 * G + res.nieve * G / 2) / ncu / 2 : 0) : 0, B = Math.sqrt(Pz.area);
    PzM = desn ? pilote({ ...S, hPil: hProm }) : Pz; res.fund = PzM.kg * npil; res.N = Math.max(borde, centro); res.s = res.N / Pz.area; res.u = res.q > 0 ? res.s / res.q : null; res.as = hundimiento(res.s, B, S.suelo);
    const lw = KW * wB * luzPil - .6 * (dB * luzPil + kp), ls = wBs * luzPil - .6 * (dB * luzPil + kp); res.lev = Math.max(lw, ls); res.porSismo = ls > lw;
    const agua1 = aguaPoste(S, Pz), soc = pal && S.agua > 0 && S.corr > 0 ? Math.min(2 * Pz.d, S.ePil - .3) : 0, V = { s: C * (casa + kS * res.uso) * G, w: KW * Fv + agua1.F * npil }, PA = soc ? { ...Pz, hondo: Pz.hondo - soc } : Pz, hCor = desn ? Math.min(...hPils.map(p => p.h)) : S.hPil, menos = desn ? (Pz.kg - pilote({ ...S, hPil: hCor }).kg) * G : 0, reparte = (h: number, parte: number, corto = S.arr == 'si') => apoyos(S, PA, h + soc, luzPil, V, parte, casa * G / npil + kn - (corto ? menos : 0), (dB + kS * vB + wBs) * luzPil + kn);
    let a = reparte(hMax, npil); socav = soc; empAgua = agua1.F;
    if (desn && S.arr != 'si') { // sin tensores los pilotes cortos son los más rígidos y se llevan casi todo el empuje
      const r = hPils.map(p => (p.h + PA.hondo) ** -3), t = suma(r, x => x), c = reparte(hCor, t / Math.max(...r), true), l = reparte(hMax, t / Math.min(...r)); a = { ...l, rev: l.rev.map(x => { const y = c.rev.find(z => z.nom == x.nom); return y && y.u > x.u ? { ...y, det: y.det + '. Es el pilote más corto, que por rígido recibe más' } : x }) } }
    if (soc && S.ePil - soc < .6) aviso(`La corriente puede socavar ${f(soc)} m alrededor de cada poste y dejaría ${f(S.ePil - soc)} m enterrados. Profundízalos.`);
    if (pal && S.agua > 0) { const cre = .7 * Math.min(S.ola, .78 * S.agua), aire = S.hPil + desn - S.agua - cre; if (aire < FRANCO - 1e-6) aviso(`Bajo las vigas quedan ${f(aire)} m sobre la cresta del agua. Sube los postes ${f(FRANCO - aire)} m para dejar ${f(FRANCO)} m libres.`) }
    if ((pal || desn) && /madera|dado/.test(S.tipoPil)) { const d = S.tipoPil == 'dado' ? .09 : S.dMad * .886, A = d * d, h = hMax + soc, Fe = .5 * S.E / (h / d) ** 2, q = Fe / S.fc, k = (1 + q) / 1.6, N = res.N - kn; rev.push({ id: 'pos', nom: 'Postes', u: N / (A * 1000 * S.fc * (k - Math.sqrt(k * k - q / .8))), det: `El más alto sobresale ${f(h)} m${soc ? ' contando la socavación' : ''} y carga ${fp(N / G)} kg` }) }
    if (inclin > 1 / 3) aviso(`El terreno baja ${f(inclin * 100, 0)} %. Sobre 33 % un especialista debe revisar que la ladera no se deslice.`);
    lat.rev.push(...a.rev); lat.tens = a.tens; lat.largoT = a.largoT; lat.lin = lineas(S, S.arr == 'si' ? 3 : 2, V.s, V.w);
    if (Pz.t > S.ePil - .05 && S.tipoPil != 'dado') error(`La base de ${f(Pz.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los pilotes.`);
    if (res.lev > 0) aviso(`${res.porSismo ? 'Sismo' : 'Viento'}: puede levantar cada pilote del borde con cerca de ${fp(Math.ceil(res.lev / G / 10) * 10)} kg más de lo que lo retiene el peso. Usa bases más grandes o anclajes calculados.`);
  } else if (arb) {
    const nA = arboles.filter(t => t.carga).length, C = coef(S, 2), V = { s: C * (casa + kS * res.uso) * G, w: KW * Fv }; lat.lin = lineas(S, 2, V.s, V.w); res.u = 0; res.q = 0;
    if (npil) {
      Pz = pilote({ ...S, hPil: hMax }); PzM = pilote({ ...S, hPil: hProm }); const kn = (Pz.kg - Pz.vEnt * 1600) * G; res.q = admisible(S); res.fund = PzM.kg * npil; res.N = Pp + kn; res.s = res.N / Pz.area; res.u = res.q > 0 ? res.s / res.q : null; res.as = hundimiento(res.s, Math.sqrt(Pz.area), S.suelo); if (Pz.t > S.ePil - .05 && S.tipoPil != 'dado') error(`La base de ${f(Pz.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los postes.`);
      if (!nA) {
        const Mv = Math.max(KW * Fv * (HH / 2 + zD), C * G * (kT * (zR + zD) + kM * (S.hm / 2 + zD) + (kA + kS * qa * aAlt / G) * (S.hl + zD) + (kP + kS * qp * W * Lp / G) * zD)), tu = Mv / (2 * xM) / yPos.length, pz = casa * G / npil, a = apoyosLadera(S, Pz, ldr, luzPil, V, npil, pz + kn, pz + tu + kn); lat.rev.push(...a.rev); lat.tens = a.tens; lat.largoT = a.largoT; res.lev = tu - .6 * (pz + Pz.kg * G); res.porSismo = V.s > V.w;
        if (res.lev > 0) aviso(`${res.porSismo ? 'Sismo' : 'Viento'}: puede levantar cada poste con cerca de ${fp(Math.ceil(res.lev / G / 10) * 10)} kg más de lo que lo retiene el peso. Baja la plataforma o usa bases más grandes.`);
      }
    }
    avisosLadera(S, ldr).forEach(aviso);
    if (nA) { const F = Math.max(V.s, V.w) / nA, bz = S.arb == '4' ? zD : zD + HH * .4, hc = Math.min(S.hCop, S.hArb), Fc = KW * S.viento * HOJA[S.hoja].c * Math.PI / 4 * hc * S.aCop, mc = Fc * (S.hArb - hc / 2), mw = V.w / nA * bz + mc, m = Math.max(V.s / nA * bz, mw), Mr = Math.PI * S.dArb ** 3 / 32 * FB_ARB * 1000; lat.rev.push({ nom: 'Tronco', u: m / Mr, det: `Cada árbol recibe ${f(F, 1)} kN de costado por ${V.s > V.w ? 'sismo' : 'viento'}. El viento empuja su copa con ${f(Fc, 1)} kN, el ${f(mc / mw * 100, 0)} % del esfuerzo con viento`, con: 'Busca un árbol más grueso o de copa más chica, baja la plataforma o reparte en más árboles.' }) }
  } else if (losa) {
    const al = Math.max(.35, S.eLosa + .2), borde = lineaD + veD + Math.max(lineaV + veV, lineaN + veN, .75 * (lineaV + veV + lineaN + veN)), a = nat ? Math.min(eN + .8, Math.max(eN + .3, Math.ceil(borde / Math.max(1, res.q - al * CONC * G) * 20 - 1e-6) / 20)) : .3, wl = W + 2 * eN, ll = Lp + eN + (T ? 0 : eN), area = wl * ll, per = 2 * (wl + ll) - 4 * a; lo = { area, per, an: a, al, vol: area * S.eLosa + per * a * (al - S.eLosa) + (nat?.zoc ?? 0) }; res.fund = lo.vol * CONC; res.N = (casa + res.uso + res.nieve) * G;
    res.s = borde / a + al * CONC * G; res.u = res.q > 0 ? res.s / res.q : null; res.as = hundimiento(res.s, a, S.suelo);
    const V = { s: coef(S, Rs as 2 | 3 | 5.5) * (casa + kS * res.uso) * G, w: KW * Fv }, Nl = (casa + res.fund) * G; lat.lin = lineas(S, Rs as 2 | 3 | 5.5, V.s, V.w); lat.rev.push({ nom: 'Deslizamiento de la losa', u: bod ? Math.max(V.s / (.25 * (Nl + kS * res.uso * G) + 15.7 * al * al / 2 * W), V.w / (.25 * Nl + 15.7 * al * al / 2 * W)) : Math.max(V.s, V.w) / (.25 * Nl + 15.7 * al * al / 2 * W), det: 'Roce bajo la losa y tierra contra su borde', con: 'Agrega un diente de anclaje bajo la losa.' });
    if (desn > .3) aviso(`El terreno baja ${f(desn)} m: la losa pide cortar una plataforma pareja y contener el corte. Con pilotes no hace falta mover tierra.`);
    const lv = KW * Fv * HH / 2 / W - .6 * Nl / 2; if (lv > 0) aviso('El viento puede volcar la losa con la casa. Aumenta el espesor.');
  }
  /* --- remolque --- */
  let rem: Remolque | null = null;
  if (rue) {
    const kgR = 95 * L + 45 * S.lanza + 90 * S.ejes, tot = casa + kgR + S.carga, m = (k: 'x' | 'y' | 'z') => (suma(mas, q => q.kg * q[k]) + (k == 'y' ? kgR * (S.posEje * .35 + (L - S.lanza) / 2 * .65) + S.carga * L * .45 : k == 'z' ? -kgR * .25 + S.carga * .6 : 0)) / tot, x = m('x'), y = m('y'), z = m('z') + S.hCh, lanza = tot * (S.posEje - y) / (S.posEje + S.lanza), pct = lanza / tot, enEjes = tot - lanza, ancho = W + 2 * Math.max(S.al, REV), altoT = S.hCh + H, largo = L + S.af + Math.max(S.lanza, S.af), via = W - .25, vuelco = via / 2 / z;
    const Mv = KW * CF * S.viento * altoT * LR * altoT / 2, Ms = coef(S, 2) * casa * G * z, ret = .6 * tot * G * via / 2, uv = Math.max(Mv, Ms) / (ret + S.anc / 2 * ANCLA * via), mk = Mv > Ms ? 'viento' : 'sismo';
    rem = { kg: kgR, tot, x, y, z, lanza, pct, enEjes, ancho, alto: altoT, largo, vuelco, uEjes: enEjes / (S.ejes * S.capEje), b: tot <= S.veh && tot + S.veh <= RUTA.conjunto, registro: tot >= RUTA.registro }; res.N = enEjes * G; res.fund = kgR;
    lat.lin = [...lineas(S, 2, coef(S, 2) * casa * G, KW * CF * S.viento * altoT * LR), ['Frenada y curvas, en marcha', 'Los muros se revisan con la mitad del peso empujando de lado']]; lat.rev.push({ nom: 'Volcamiento estacionada', u: uv, det: `Por ${mk}. ${S.anc ? `${S.anc} anclajes al suelo de ${ANCLA} kN` : 'Sin anclajes al suelo'}`, con: 'Agrega anclajes al suelo cuando esté estacionada.' });
    if (ancho > RUTA.ancho + 1e-6) error(`Mide ${f(ancho)} m de ancho con aleros y revestimiento. Para circular el máximo es ${f(RUTA.ancho)} m.`); if (altoT > RUTA.alto + 1e-6) error(`Queda a ${f(altoT)} m de alto sobre el camino. Para circular el máximo es ${f(RUTA.alto)} m.`); if (largo > RUTA.largo) aviso(`Con la lanza mide ${f(largo)} m. Confirma el largo máximo permitido antes de construir sobre ${f(RUTA.largo, 0)} m.`);
    if (rem.uEjes > 1) aviso(`Los ejes cargan ${fp(enEjes)} kg y resisten ${fp(S.ejes * S.capEje)} kg. Usa ejes de más capacidad o agrega otro.`); if (pct < .1 || pct > .15) aviso(`La lanza carga ${f(pct * 100, 0)} % del peso. Para que no culebree debe estar entre 10 y 15 %. ${pct < .1 ? 'Mueve los ejes hacia atrás' : 'Mueve los ejes hacia el frente'}.`);
    if (Math.abs(x) > .05 * W) aviso(`El peso está cargado ${f(Math.abs(x) * 100, 0)} cm hacia la ${x < 0 ? 'izquierda' : 'derecha'}. Reparte muebles, baño y ventanas.`); if (vuelco < .4) aviso(`El centro de gravedad queda a ${f(z)} m del camino, alto para el ancho entre ruedas: se inclina mucho en las curvas. Baja el techo o el piso.`);
  }
  if (amp && !rapido) { // la casa que ya está, con el paso abierto y su muro de atrás compartido
    const A = completa(S.ant!), v = S.vanos.filter(v => v.c == 'F').map(v => ({ ...v, c: 'P' as Lado })), N = modelo({ ...A, recibe: true, disp: S.disp, vanos: [...A.vanos.filter(v => v.c != 'P'), ...v] }, true), r = N.lat.rev.find(r => r.nom == 'Muros de frente y atrás'); if (r && r.u > 1) aviso(`La casa que ya está: con el paso abierto, sus muros de frente y atrás llegan al ${f(r.u * 100, 0)} % de lo admisible. Angosta el paso o refuerza ese muro.`);
  }
  av.push(...avisosLat(lat));
  rev.filter(r => r.u > 1 && r.id != 'per').forEach(r => aviso(`${r.nom}: ${r.id == 'uni' ? 'necesita demasiados clavos, sube la pendiente' : 'la sección elegida queda corta'} (uso ${f(r.u * 100, 0)} %). ${r.det}.`));
  if (!rue) { if (res.u === null) error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado en «Suelo, viento, nieve y sismo».'); else if (res.u > 1) aviso(`Suelo: la fundación apoya con ${f(res.s, 0)} kPa y el terreno admite ${f(res.q, 0)} kPa. Ensancha las bases o agrega pilotes.`); if (res.as > 25) aviso(`El hundimiento estimado llega a ${f(res.as, 0)} mm. Reparte la carga en más apoyos.`) }
  if (rev.find(r => r.id == 'per' && r.u > 1)) aviso('Los pernos al árbol quedan cortos. Pon dos por apoyo, agrega una fila de postes o usa pernos de mayor resistencia.');
  /* --- medidas de uso --- */
  const altCentro = La ? bajo(0) - S.hl : 0;
  if (S.hm < 2.05) error('Los muros son muy bajos para una puerta.'); else if (S.hm < 2.3 && !rue && !arb && !bod) aviso(`El muro bajo mide ${f(S.hm)} m. Para una vivienda se piden 2,30 m libres.`);
  if (La) { if (zAltB < 1.9) error(`Bajo el altillo quedan ${f(zAltB)} m. Súbelo.`); else if (zAltB < 2.1 && !rue && !arb && !bod) aviso(`Bajo las vigas del altillo quedan ${f(zAltB)} m libres. Sube el altillo para tener al menos 2,10 m.`); if (altCentro < (rue || arb ? .9 : 1.2)) aviso(`El altillo tiene ${f(Math.max(0, altCentro))} m en el centro. Sube los muros o la pendiente.`) }
  if (rue && (S.int == 'barro' || S.rtab == 'barro' && tab.length)) aviso('El barro se parte con el movimiento de la ruta. Usa varas de quila si la casa va a circular.');
  else if (S.rtab == 'barro' && tab.length && !losa) aviso(`Cada metro de tabique de quincha pesa cerca de ${fp(2 * kgCara(S, 'barro') * hTab)} kg. Pon una viga de piso doble debajo o ubícalo sobre una viga maestra.`);
  if (S.cub == 'paja' && S.apoyo == 'ruedas') aviso('La paja se desarma con el viento de la ruta. Usa otra cubierta si la casa va a circular.'); if (S.cub == 'vivo' && rue) aviso('El techo vivo pesa demasiado para circular. Usa otra cubierta.'); if (S.cub == 'vivo' && S.pend > VIVO) aviso(`Con más de ${VIVO}° la tierra del techo vivo se corre. Baja la pendiente.`);
  if (nat) { if (!losa) error('El muro grueso necesita apoyo corrido hasta el suelo. Usa la losa, que lleva un borde más ancho y un sobrecimiento.'); if (S.al < eN + VUELA - 1e-6 || S.af < eN + VUELA - 1e-6) aviso(`Los aleros deben medir ${f(eN + VUELA)} m para tapar de la lluvia un muro de ${f(eN)} m.`); if (nat.esb > ESB + 1e-6) aviso(`El muro grueso mide ${f(nat.esb, 1)} veces su espesor de alto y el máximo es ${ESB}. Hazlo más grueso o baja los muros.`) } else if (NAT[S.ext]) error('El muro grueso solo va en casas apoyadas en el suelo. Elige otro revestimiento.');
  if (S.pend < (S.cub == 'metal' ? 5 : S.cub == 'vivo' ? 3 : S.cub == 'paja' ? 45 : 15)) aviso(`${CUB[S.cub].n} necesita más pendiente que ${f(S.pend, 0)}°.`);
  if (S.dist != 'libre' && !S.vanos.some(v => v.c != 'F' && (v.c == 'P' || v.x > y1 - (dis == 'dorm2' ? 1.9 : 0)))) aviso('El fondo no tiene ninguna ventana.');
  const volMad = suma(palos.filter(p => !esA(p.s)), p => p.l * p.n * (p.s == 'TR' ? aTR : b * alto(p.s))), kgAc = suma(palos.filter(p => esA(p.s)), p => p.l * p.n * kgm(p.s)), vol = dos ? Wi * Li * (S.hm + (plano ? 0 : W / 4 * tan)) : Wi * Li * (S.hm + W / 2 * tan);
  return { bod, amp, y0T, fij, nat, av, rev, lat, lad: ldr, palos, piezas, compra, empalmes, muros, dint, tab, esc, mas, items, res, Pz, lo, rem, b, em, st, alto, kgm, W, L, T, Lp, Wi, Li, H, La, yAlt, hTab, y1, nPI, aTab, zAltB, plano, conCum, dos, rue, losa, acero, tan, cos, bajo, alTecho, Lc, LR, xa, zc, zt, hj, hMa, xj, yp, ypi, yc, luzPil, sepMae, sj, sc, npil, ncu, luzC, zCu, hC, aTecho, aMuros, aEst, aFor, aPiso, aAlt, aVan, libre: altCentro, arb, arboles, yPos, yFin, hue, acc, zTr, xM, nMae, sup, clavosT, empuje, tiron, nHD, troncos, redondo, hil, aTro, z0T: troncos ? S.hm : 0, baja: S.hm * S.asent / 100, lTro: suma(palos.filter(p => p.s == 'TR'), p => p.l), pal, desn, inclin, fondo, zF, zD, hPils, hMax, hProm, PzM, socav, empAgua, volMad, kgAc, vol, qT, gT, pt };
}
/** Empuje del agua en cada poste (kN): ola que rompe o corriente, lo que sea mayor (FEMA P-55, cap. 8). */
export function aguaPoste(S: Estado, P: { d: number }) {
  if (S.pal != 'si' || !(S.agua > 0)) return { F: 0, Hb: 0 }; const red = S.tipoPil == 'madera' || S.tipoPil == 'concreto', Hb = Math.min(S.ola, .78 * S.agua), ola = .5 * (red ? 1.75 : 2.25) * 10.05 * P.d * Hb * Hb, cor = .5 * (red ? 1.2 : 2) * 1.025 * S.corr ** 2 * P.d * S.agua; return { F: Math.max(ola, cor), Hb };
}
export const ANCLA = 10; // kN por anclaje al suelo con correa o cadena
export interface Remolque { kg: number; tot: number; x: number; y: number; z: number; lanza: number; pct: number; enEjes: number; ancho: number; alto: number; largo: number; vuelco: number; uEjes: number; b: boolean; registro: boolean }
export type Modelo = ReturnType<typeof modelo>;
/** Parte de la nieve que queda en el techo según su pendiente. */
export function nieveMu(p: number) { return p <= 30 ? 1 : p >= 60 ? 0 : (60 - p) / 30 }

/* ========== MATERIALES ========== */
export function materiales(S: Estado, M: Modelo): Grupo[] {
  const k = 1 + S.merma / 100, g: Grupo[] = [], G2 = (t: string) => { const o: Grupo = { t, i: [] }; g.push(o); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-9) o.i.push({ id, nom, c: /^(un|kg|rollos|paquetes|sacos|planchas)$/.test(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } }, cm = (x: number) => f(x * 100, 0), R = M.rem;
  let a = G2(R ? 'Remolque' : M.arb ? 'Árbol y apoyos' : 'Fundación');
  if (R) {
    a('remo', `Remolque plano de ${f(S.L, 1)} × ${f(S.W, 1)} m, ${S.ejes} ${S.ejes == 1 ? 'eje' : 'ejes'} de ${fp(S.capEje)} kg`, 1, 'un', `Con frenos, luces y cadenas. Lanza de ${f(S.lanza)} m. Centro de los ejes a ${f(S.posEje)} m del frente`); a('gato', 'Gato estabilizador para remolque', 4, 'un', 'Uno por esquina al estacionar'); a('ancs', 'Anclaje al suelo con correa o cadena', S.anc, 'un', `Cada uno debe resistir ${ANCLA} kN`); a('perr', 'Perno M12 de piso a remolque', Math.ceil(2 * S.L / .6) + 4, 'un', 'Cada 60 cm por ambos costados'); a('plaf', 'Plancha galvanizada bajo el piso', S.W * S.L * 1.05, 'm²', 'Protege el aislamiento del agua del camino');
  } else if (M.lo) {
    const Lo = M.lo; matConcreto(a, S.conc, Lo.vol * k, `Losa de ${cm(S.eLosa)} cm con borde de ${cm(Lo.an)} × ${cm(Lo.al)} cm`); a('malla', 'Malla electrosoldada', Lo.area * 1.15, 'm²', 'Con traslape'); a('fe10', 'Barra de acero 10 mm', Lo.per * 4 * 1.15, 'm', '4 barras en el borde'); a('fe6', 'Barra de acero 6 mm para estribos', Lo.per / .25 * 1.2, 'm', 'Estribos cada 25 cm'); a('ripio', 'Ripio compactado', Lo.area * .15 * k, 'm³', 'Capa de 15 cm'); a('polie', 'Polietileno bajo losa', Lo.area * 1.15, 'm²'); a('aisl', 'Poliestireno de alta densidad bajo losa, 5 cm', M.bod ? 0 : S.W * S.L * 1.05, 'm²'); if (M.desn > .3) { const w = /[ID]/.test(S.bajaA) ? S.W + 1 : M.Lp + 1, o = /[ID]/.test(S.bajaA) ? M.Lp + 1 : S.W + 1; a('exca', 'Excavación de la plataforma', M.desn * w * o / 2, 'm³', `Corte parejo de hasta ${f(M.desn)} m. No apoyes la losa sobre relleno suelto`); a('cont', 'Muro de contención del corte', o * M.desn, 'm²', `Hasta ${f(M.desn)} m de alto, con drenaje atrás. Requiere cálculo`) } a('perl', 'Perno de anclaje a losa M12', Math.ceil((2 * (S.W + S.L) - S.L * (['I', 'D'] as Lado[]).filter(c => muroCom(S, c) == 'usa').length - (M.amp ? S.W : 0)) / (M.fij?.per ?? 1.2)) + 4, 'un', `Cada ${f(M.fij?.per ?? 1.2)} m bajo la solera`);
  } else if (M.arb) {
    const c = M.arboles.filter(t => t.carga).length, cen = S.arb != '4'; if (c) { a('tab', 'Perno para árbol (TAB) con tuerca y placa', c * (cen ? 2 + 2 * S.nPer : 2 * S.nPer), 'un', `Cada uno debe resistir ${f(S.capPer, 1)} kN según su fabricante`); a('flot', 'Soporte deslizante para viga en árbol', (c - 1) * 2, 'un', 'Deja que cada árbol se mueva por su cuenta'); if (cen) a('prio', 'Perno M16 con golillas para riostra', c * 4, 'un') }
    if (M.Pz) { const pm = paraMateriales(S, M.lad); matPilotes(a, pm.S, pm.Pz, M.npil, k, M.lat, pm.alt) }
  } else if (M.Pz) { matPilotes(a, M.desn ? { ...S, hPil: M.hProm } : S, M.PzM!, M.npil, k, M.lat, M.desn ? M.hPils.map(p => ({ h: p.h, n: 1 })) : undefined); if (M.pal && S.tipoPil == 'madera') a('mang', 'Faja protectora para poste en la línea de agua', M.npil, 'un', S.agua > 0 ? 'Madera impregnada para riesgo R6 en agua de mar, R5 en tierra o agua dulce' : 'Entre suelo y aire, donde primero se pudre') }
  if (M.amp) { a = G2('Unión con la casa que ya está'); if (M.losa) a('amju', 'Junta compresible entre losas', S.W, 'm', 'La losa nueva no se une a la otra: cada una se asienta por su cuenta'); a('ampe', 'Perno M12 para unir el muro nuevo al que ya está', 2 * (Math.ceil(S.hm / .6 - 1e-6) + 1), 'un', 'Cada 60 cm de alto en los dos encuentros (supuesto)'); a('amse', 'Cinta de sello para el encuentro', (2 * S.hm + (M.dos ? 2 : 1) * M.Lc) * 1.1, 'm', 'En los dos muros y en el techo, con 10 % de traslape') }
  a = G2('Estructura');
  { const c = M.compra.TR; if (c) for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`mTR-${l}`, `Tronco ${M.redondo ? 'redondo descortezado' : 'labrado'} de ${cm(S.dTro)} cm y ${f(l, 1)} m`, c.bs.filter(q => q.cap == l && !q.own).length, 'un', `Seco bajo 19 % de humedad si se puede. Densidad supuesta 500 kg por m³`) }
  for (const s of CLAVES) { const c = M.compra[s]; if (!c) continue; const A = ACERO[s], nom = A ? `${A.u ? 'Canal U' : 'Perfil C'} galvanizado ${A.n}` : `Madera ${s}`; for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`m${s}-${l}`, `${nom} de ${f(l, Math.abs(l * 10 - Math.round(l * 10)) > 1e-6 ? 2 : 1)} m`, c.bs.filter(q => q.cap == l && !q.own).length, 'un', A ? `${A.h} × ${A.ala} mm, ${f(A.kg)} kg/m` : `Sección real ${M.st.b} × ${M.st.h[s]} mm`) }
  const l2 = Math.max(...S.disp['2x2']?.length ? S.disp['2x2'] : [3.2]); a('lis2', `Listón 2x2 de ${f(l2, 1)} m`, (M.aTecho / (S.cub == 'metal' ? .6 : S.cub == 'paja' ? .3 : .4) + M.aFor / .6) * k / l2, 'un', 'Bajo la cubierta y cámara de aire de los muros');
  if (M.troncos) { a = G2('Uniones de los troncos'); a('pin', `Barra de acero de 16 mm y ${f(M.hil * 2.4)} m`, M.lTro / S.sepPin * k, 'un', `Entre hiladas cada ${f(S.sepPin)} m, alternadas y a 25 cm de cada abertura`); a('var', 'Varilla pasante de 16 mm con resorte y placas', Math.max(8, M.nHD), 'un', `De ${f(S.hm + .3)} m: dos por esquina o una en cada extremo de tramo. Debe resistir ${f(Math.max(1, M.tiron), 1)} kN y se aprieta al asentarse`); a('sell', 'Espuma o lana entre troncos', M.lTro * 2 * k, 'm', 'Dos cordones por hilada'); a('sel2', 'Sellador elástico para juntas de troncos', M.lTro * 2 * k, 'm', 'Por dentro y por fuera, después del primer verano'); a('gat', 'Gato de rosca para pilar', M.conCum ? M.ncu - 1 : 0, 'un', `En cada pilar interior, porque no se asienta como los muros. Recorrido de ${cm(Math.max(.1, M.baja))} cm o más`); a('mnt', 'Aceite protector para troncos', M.aTro * 2 * 2 / 9, 'L', 'Dos manos por ambas caras, 9 m² por litro') }
  a = G2('Tableros'); a('osbt', `Tablero estructural ${S.cub == 'vivo' ? 18 : 11} mm (1,22 × 2,44 m), techo`, M.aTecho * k / TABLERO, 'un', `${f(M.aTecho, 1)} m² de techo`); a('osbf', 'Tablero estructural 11 mm (1,22 × 2,44 m), muros', M.aEst * k / TABLERO, 'un', M.troncos ? `${f(M.aEst, 1)} m² de los triángulos sobre los troncos` : `${f(M.aEst, 1)} m² sin aberturas. Frenan el viento y el sismo`); a('ter', 'Tablero de piso 18 mm (1,22 × 2,44 m)', ((M.losa ? 0 : S.W * S.L) + M.aAlt) * k / TABLERO, 'un', M.La ? 'Piso y altillo' : '');
  a = G2('Cubierta'); a('mem', 'Membrana impermeable transpirable', (M.aTecho + M.aFor) * 1.1 / S.rollo, 'rollos', `Techo y muros, rollos de ${f(S.rollo, 0)} m² útiles, 10 % de traslape`); const fa = M.dos ? 2 : 1;
  if (S.cub == 'metal') { a('pan', 'Panel metálico', fa * Math.ceil(M.LR / S.anchoPanel - 1e-6), 'un', `Largo ${f(M.Lc + .05)} m, ancho útil ${f(S.anchoPanel)} m`); a('tor', 'Tornillo autoperforante con arandela', M.aTecho * 8 * k, 'un', '8 por m²') } else if (S.cub == 'teja') { a('tej', 'Teja asfáltica', M.aTecho * k / S.caja, 'paquetes', `${f(M.aTecho, 1)} m² más pérdidas`); a('cla', 'Clavo para teja', M.aTecho * .1, 'kg') } else if (S.cub == 'vivo') { a('vmem', 'Membrana EPDM o PVC resistente a raíces', M.aTecho * 1.15, 'm²', 'De una pieza si se puede. Sube 15 cm en los bordes'); a('vgeo', 'Geotextil', M.aTecho * 2 * 1.1, 'm²', 'Una capa bajo la membrana y otra sobre el drenaje'); a('vdre', 'Lámina de drenaje', M.aTecho * k, 'm²', 'De 20 a 25 mm, con las copas hacia arriba'); a('vsus', 'Sustrato liviano para techo vivo', M.aTecho * .1 * 1.2, 'm³', '10 cm ya asentado. No uses tierra de jardín: pesa más y no drena'); a('vpla', 'Sedum y plantas bajas', M.aTecho, 'm²', 'De raíz corta, que aguanten sequía y viento'); a('vbor', 'Borde de techo vivo, madera impregnada de 15 cm', (2 * (fa * M.Lc + M.LR) - (M.amp ? fa * M.Lc : 0)) * k, 'm', 'Con salida de agua cada 1 m en el lado bajo'); a('vgra', 'Grava lavada', (2 * (fa * M.Lc + M.LR) - (M.amp ? fa * M.Lc : 0)) * .3 * .1, 'm³', 'Franja de 30 cm sin plantas en todo el borde') } else if (S.cub == 'paja') { a('paj', 'Paja, junquillo, totora u hojas en atados', M.aTecho * k, 'm²', 'Capa de 30 cm, seca. Separa el cañón de la estufa según su fabricante'); a('ama', 'Alambre o cordel para amarrar los atados', M.aTecho * 12, 'm', 'Amarre a cada listón, cada 30 cm') } else { a('tejm', 'Tejuela de madera', M.aTecho * k, 'm²', 'Superficie a cubrir más pérdidas'); a('clm', 'Clavo inoxidable para tejuela', M.aTecho * .12, 'kg') }
  a('cum', S.cub == 'paja' ? 'Caballete de paja o tapa de cumbrera' : 'Remate de cumbrera', M.LR * 1.1, 'm'); if (S.cub != 'paja') a('rem', 'Remate lateral de techo', (M.amp ? 1 : 2) * fa * M.Lc * 1.1, 'm'); a('got', 'Cortagotera inferior', fa * M.LR * 1.1, 'm'); a('can', 'Canaleta de aguas lluvia', R ? 0 : fa * M.LR * 1.05, 'm', 'Con bajadas lejos de la fundación');
  if (M.nat) { a = G2('Muro grueso'); compraNat(a, M.nat, k) }
  a = G2('Muros exteriores y aberturas'); S.ext == 'colihue' ? (a('colv', 'Vara de colihue o quila de 25 mm', M.aFor / VARA * k, 'm', 'Seca, sin hojas y con protector. Verticales y juntas, sobre listones horizontales'), a('cola', 'Tornillo fino para varas', M.aFor / VARA / .6 * k, 'un', 'Uno por cruce con cada listón, con agujero previo para no partir la vara')) : a('sid', M.nat ? EXT.madera.n : EXT[S.ext].n, Math.max(0, M.aFor - (M.nat?.tapa ?? 0)) * k, 'm²', M.nat ? 'Sobre el muro grueso, hasta el techo' : 'Sobre listones, con cámara de aire');
  const cu = new Map<string, { v: Vano; n: number }>(); S.vanos.filter(v => !M.amp || v.c != 'F').forEach(v => { const id = `${v.t}-${v.w}-${v.h}`, x = cu.get(id); x ? x.n++ : cu.set(id, { v, n: 1 }) }); cu.forEach(({ v, n }, id) => a(id, `${v.t == 'puerta' ? M.bod && v.w >= 1.2 ? 'Puerta exterior de dos hojas' : 'Puerta exterior' : 'Ventana'} de ${f(v.w)} × ${f(v.h)} m`, n, 'un', R && v.t != 'puerta' ? 'Vidrio templado o laminado, por los golpes del camino' : ''));
  a('mol', 'Marco y sello perimetral de aberturas', suma(S.vanos, v => 2 * (v.w + v.h)) * k, 'm');
  const aT = M.plano ? M.aPiso : M.aPiso / M.cos; if (!M.bod) { a = G2('Aislamiento'); const pk = (id: string, nom: string, ar: number) => a(id, nom, ar * 1.05 / S.paq, 'paquetes', `${f(ar, 1)} m², paquetes de ${f(S.paq, 1)} m²`); pk('ait', 'Aislamiento de techo', aT); pk('aif', `Aislamiento de muros de ${cm(S.eAis)} cm`, M.aEst); if (!M.losa) pk('aip', 'Aislamiento de piso', S.W * S.L); if (M.acero) a('rig', 'Aislamiento rígido continuo de 30 mm', M.aFor * 1.05, 'm²', 'Por fuera de los perfiles: corta el paso del frío por el acero'); a('bar', 'Barrera de vapor', (aT + M.aFor) * 1.1, 'm²', 'Cara interior de techo y muros') }
  if (!M.bod || M.La) a = G2('Interior'); if (!M.bod) { a('rev', `Revestimiento interior de ${S.int != 'tabla' ? 'techo' : S.rcie != 'tabla' ? 'muros' : 'techo y muros'}`, ((S.rcie == 'tabla' ? aT : 0) + (S.int == 'tabla' ? M.aMuros : 0)) * k, 'm²'); a('tab', 'Revestimiento de tabiques, dos caras', S.rtab == 'tabla' ? M.aTab * 2 * k : 0, 'm²');
  { const usa = (t: string) => (S.int == t ? M.aMuros : 0) + (S.rcie == t ? aT : 0) + (S.rtab == t ? M.aTab * 2 : 0); compraInt(a, S, usa('quila'), usa('barro'), S.sepM, k) } a('pint', 'Puerta interior de 0,80 × 2,00 m', M.nPI, 'un'); a('pis', 'Piso terminado', (M.aPiso + M.aAlt) * k, 'm²') } const quil = S.rbar == 'quila', barr = (l: number) => Math.ceil(l / .12) * (BARANDA - .1) * k, dBar = 'Pasamanos y postes de madera. Las varas aparte'; a('bara', 'Baranda de altillo', M.La ? M.Wi - .7 : 0, 'm', quil ? dBar : ''); a('barq', 'Vara de quila o colihue de 30 mm, barrotes del altillo', quil && M.La ? barr(M.Wi - .7) : 0, 'm', 'Verticales, una cada 12 cm');
  if (M.T > 0) { a = G2('Terraza'); if (!M.losa) a('dec', 'Tabla para terraza', S.W * M.T * k, 'm²'); if (M.zD > .6 && quil) a('barr', 'Vara de quila o colihue de 30 mm, barrotes de la terraza', barr(S.W + 2 * M.T - (M.acc?.a ?? 0)), 'm', 'Verticales, una cada 12 cm, con protector para exterior'); if (M.zD > .6) a('bart', 'Baranda de terraza', S.W + 2 * M.T - (M.acc?.a ?? 0), 'm', M.acc ? `De ${f(BARANDA)} m de alto, con barrotes verticales a menos de 12 cm` : 'Descuenta el acceso') }
  a = G2('Uniones y fijaciones (estimado)'); a('hur', 'Conector metálico de cabio a muro', M.yc.length * 2, 'un', `Cada uno debe resistir ${f(Math.max(.3, KW * 1.3 * S.viento * M.sc * M.Lc / 2 - .6 * M.gT * M.sc * M.xa / 2), 1)} kN hacia arriba`); a('hd', 'Anclaje de extremo de muro', M.troncos ? 0 : M.nHD, 'un', `Debe resistir ${f(Math.max(1, M.tiron), 1)} kN hacia arriba`); if (!M.losa) a('esq', 'Soporte metálico para viga de piso', M.ypi.length * 2, 'un'); a('esqa', 'Soporte metálico para viga de altillo', M.palos.filter(p => p.nom == 'Viga de altillo').length * 2, 'un'); if (M.conCum) a('pcum', 'Conector de cabio a cumbrera', M.yc.length * 2, 'un');
  if (M.empalmes) a('emp', 'Placa para empalme sobre apoyo', M.empalmes * 2, 'un', `${M.empalmes} empalmes. Altérnalos entre piezas vecinas`); a('clv', 'Clavo estructural', (M.aTecho + M.aEst + S.W * S.L + M.aAlt) * .12 * (.5 + 75 / +S.clav) + M.volMad * 5, 'kg', `Tableros y armado. Clavo de 3,3 × 64 mm cada ${S.clav == '75' ? '7,5' : +S.clav / 10} cm en los bordes`); a('autp', 'Tornillo autoperforante para perfiles', M.acero ? M.aEst * 25 : 0, 'un'); a('torn', 'Tornillo para piso y revestimiento', (M.bod ? (M.losa ? 0 : M.aPiso) + M.aAlt + M.aFor : M.aPiso + M.aAlt + aT + M.aMuros) * 14, 'un', '14 por m² aproximado');
  return conPropias(g, M.compra, S.otros, s => s == 'TR' ? 'Tronco' : ACERO[s] ? `${ACERO[s].u ? 'Canal U' : 'Perfil C'} galvanizado ${ACERO[s].n}` : `Madera ${s}`);
}

/* ========== CORRECCIÓN AUTOMÁTICA ========== */
export function corrige(S0: Estado): Estado {
  let S = clon(S0); const hay = (k: string) => (S.disp[k] ?? []).length > 0, sube = (k: string) => { const L = esA(k) ? VIGASA : SECS, i = L.indexOf(k); return L.slice(i + 1).find(hay) ?? k };
  // aberturas: el cambio más pequeño que las hace caber
  const choca = (s: Estado) => modelo(s, true).av.filter(a => /no cabe o choca|no queda alto/.test(a.t)).length;
  const baja1 = () => { if (S.pend > 8) S.pend -= 1; else if (S.hm > 2.2) S.hm = red(S.hm - .05); else S.hCh = red(Math.max(.4, S.hCh - .05)) };
  if (NAT[S.ext]) { const [, a, b] = NAT[S.ext].e; if (/ruedas|arbol/.test(S.apoyo) || S.mur == 'troncos' || S.pal == 'si') S.ext = 'madera'; else { S.apoyo = 'losa'; S.eNat = red(Math.min(b, Math.max(a, S.eNat, Math.ceil(S.hm / ESB * 20 - 1e-6) / 20))); const v = red(Math.min(1, S.eNat + VUELA)); S.al = Math.max(S.al, v); S.af = Math.max(S.af, v) } }
  if (S.cub == 'vivo') { if (S.apoyo == 'ruedas') S.cub = 'metal'; else S.pend = Math.min(VIVO, Math.max(3, S.pend)) }
  if (S.apoyo == 'ruedas') { S.al = red(Math.min(S.al, Math.max(.03, (RUTA.ancho - S.W) / 2))); if (S.W + 2 * Math.max(S.al, REV) > RUTA.ancho) S.W = red(RUTA.ancho - 2 * Math.max(S.al, REV)); for (let i = 0; i < 40 && modelo(S, true).rem!.alto > RUTA.alto; i++) baja1() }
  if (S.La && !esA(S.secAlt)) for (let i = 0; i < 20 && S.hl - ESP - modelo(S, true).alto(S.secAlt) < (/ruedas|arbol/.test(S.apoyo) ? 1.9 : 2.1); i++) S.hl = red(S.hl + .02);
  if (S.apoyo == 'arbol' && S.arb != '4') { const h = S.dArb / 2 + HOLGURA; if (S.T < 2 * h + .3) S.T = Math.ceil((2 * h + .3) * 10 - 1e-6) / 10; S.af = red(Math.max(0, Math.min(S.af, S.T / 2 - h))); if (h > S.W / 2 - .35) S.W = Math.ceil((h + .35) * 20) / 10; if (S.arb != '0') for (let i = 0; i < 60 && modelo(S, true).av.some(a => /riostras no/.test(a.t)); i++) S.hPil = red(S.hPil + .05) }
  const acomoda = () => { if (choca(S)) S.vanos.forEach((o, i) => { // se queda con el primer cambio que quita un choque, del más chico al más grande
    const M0 = modelo(S, true), hd = M0.alto(M0.dint.find(d => d.v == o)?.s ?? '2x4') + .1, malos = M0.av.filter(a => /no cabe o choca|no queda alto/.test(a.t)); if (!malos.some(a => a.t.includes(' en ' + LADO[o.c].toLowerCase()))) return;
    const otros = S.vanos.filter(v => v != o && v.c == o.c), op: { t: number; v: Vano }[] = [];
    for (const w of [1, .85, .7]) for (const h of o.t == 'puerta' ? [o.h, Math.min(o.h, 2)] : [o.h, o.h * .85, o.h * .7]) for (const dz of o.t == 'puerta' ? [0] : [0, -.1, -.2, -.35, .1]) for (let q = -10; q <= 10; q++) {
      const c = { ...o, w: red(o.w * (o.t == 'puerta' ? Math.max(w, .85) : w)), h: red(h), z: red(Math.max(0, o.z + dz)), x: red(o.x + q * .15) }; if (noCabe(S, c, otros) || Math.min(altoMuro(S, c.c, c.x - c.w / 2), altoMuro(S, c.c, c.x + c.w / 2)) - c.z - c.h < hd) continue;
      op.push({ t: Math.abs(c.x - o.x) + Math.abs(c.z - o.z) + 2 * (o.w - c.w + o.h - c.h), v: c });
    }
    for (const { v } of op.sort((p, q) => p.t - q.t).slice(0, 60)) { S.vanos[i] = v; if (choca(S) < malos.length) return } S.vanos[i] = o;
  }) };
  acomoda();
  let movidas = 0;
  for (let v = 0; v < 2; v++) { // la segunda vuelta revisa lo que movió acomodar las aberturas
  for (let i = 0; i < 120; i++) {
    const M = modelo(S, true), u = (id: string) => M.rev.find(r => r.id == id)?.u ?? 0; let c = false;
    const mas = (k: 'secPiso' | 'secAlt' | 'secTecho' | 'secCum' | 'secMae' | 'secTir', otra?: () => boolean) => { const n = sube(S[k]); if (n != S[k]) { S[k] = n; c = true } else if (otra?.()) c = true }, baja = (k: 'sepPiso' | 'sepT' | 'sepPil', min: number, d: number) => () => { if (S[k] - d < min - 1e-9) return false; S[k] = red(S[k] - d); return true };
    if (u('piso') > 1) mas('secPiso', () => { if (S.apoyo == 'pilotes' && S.nb < 7) { S.nb++; return true } return baja('sepPiso', .3, .05)() });
    if (u('tab') > 1 && baja('sepPiso', .3, .05)()) c = true;
    if (u('alt') > 1) { mas('secAlt', () => { if (S.capasAlt < 2) { S.capasAlt = 2; return true } return baja('sepT', .3, .05)() }); const min = /ruedas|arbol/.test(S.apoyo) ? 1.9 : 2.1, z = S.hl - ESP - M.alto(S.secAlt); if (z < min) S.hl = red(S.hl + min - z + .005) }
    if (u('cab') > 1) mas('secTecho', baja('sepT', .3, .05)); if (u('tir') > 1) mas('secTir', baja('sepT', .3, .05));
    if (u('cum') > 1) mas('secCum', () => { if (S.capasCum < 3) { S.capasCum = 3; return true } if (S.nPost < 4) { S.nPost++; return true } return false });
    if (u('mae') > 1 || u('tra') > 1) mas('secMae', () => { if (S.apoyo == 'arbol' && S.capasMae < 3 && u('mae') > 1) { S.capasMae = 3; return true } return baja('sepPil', 1, .1)() }); if (u('uni') > 1) { if (S.pend < (S.cub == 'vivo' ? VIVO : 45)) { S.pend += 1; c = true } else if (S.cub == 'vivo' && S.cielo == 'plano') { S.cielo = 'inclinado'; c = true } }
    if (S.pal == 'si' || S.desn > 0) { if (u('pos') > 1) { if (S.tipoPil == 'dado') { S.tipoPil = 'madera'; S.ePil = Math.max(.8, S.ePil); c = true } else if (S.dMad < .35) { S.dMad = red(S.dMad + .05); c = true } else if (S.sepPil > 1.05) { S.sepPil = red(S.sepPil - .1); c = true } }
      const a = M.av.map(x => x.t).join(); if (/cresta del agua/.test(a) && S.hPil < 6) { S.hPil = red(Math.min(6, FRANCO + S.agua + .7 * Math.min(S.ola, .78 * S.agua) - S.desn + .005)); c = true } if (/puede socavar/.test(a) && S.ePil < 4) { S.ePil = red(S.ePil + .2); c = true } }
    if (S.mur == 'troncos' && uLat(M.lat, /^Muros/) > 1 && S.sepPin > .31) { S.sepPin = red(S.sepPin - .1); c = true } else if (u('dtr') > 1) { const v = [...S.vanos].filter(v => v.z < S.hm).sort((p, q) => q.w - p.w)[0]; if (v && v.w > .6) { v.w = red(v.w - .1); c = true } }
    if (u('pie') > 1) { if (S.sepM > .4) { S.sepM = .4; c = true } else { const n = { '2x4': '2x6', A4: 'A6a' }[S.secMuro]; if (n && hay(n)) { S.secMuro = n; c = true } } }
    if (uLat(M.lat, /^Muros/) > 1 && (S.mur != 'troncos' || S.sepPin < .31)) { if (S.clav != '75' && S.mur != 'troncos') { S.clav = S.clav == '150' ? '100' : '75'; c = true } else { const cs = M.lat.rev.filter(r => /^Muros/.test(r.nom) && r.u > 1).flatMap(r => r.nom.includes('frente') ? ['F', 'P'] : ['I', 'D']), peor = cs.sort((p, q) => M.muros[p as Lado].sano - M.muros[q as Lado].sano)[0], vs = S.vanos.filter(v => v.c == peor && v.t == 'ventana').sort((p, q) => q.w - p.w);
      const mal = (m: Modelo) => m.av.filter(a => a.n == 'error' || /corta el pilar/.test(a.t)).length, err = mal(M), sano = () => { const m = modelo(S, true); return mal(m) > err ? -1 : m.muros[peor as Lado].sano }, ini = M.muros[peor as Lado].sano; let mv: { v: Vano; x: number; s: number } | null = null;
      for (const v of vs) { const x0 = v.x; for (const d of [.15, -.15, .3, -.3, .5, -.5, .8, -.8, 1.1, -1.1]) { v.x = red(x0 + d); const s = sano() - Math.abs(d) * .02; if (s > (mv?.s ?? ini * 1.05 + .05)) mv = { v, x: v.x, s } } v.x = x0 }
      const an = vs.find(v => v.w > .55); if (mv && movidas++ < 6) { mv.v.x = mv.x; c = true } else if (an) { an.w = red(Math.max(.5, an.w - .15)); c = true } } }
    if (S.apoyo == 'arbol') { if (u('per') > 1) { if (S.nPer < 2) { S.nPer = 2; c = true } else if (S.sepPil > 1.05) { S.sepPil = red(S.sepPil - .1); c = true } } if (u('rio') > 1 && baja('sepPil', 1, .1)()) c = true; if (u('pos') > 1) { if (S.tipoPil == 'dado') { S.tipoPil = 'madera'; S.ePil = Math.max(.6, S.ePil); c = true } else if (S.hPil > 1.5) { S.hPil = red(S.hPil - .1); c = true } } if (uLat(M.lat, /^Tronco/) > 1 && S.hPil > 1.2) { S.hPil = red(S.hPil - .1); if (!modelo(S, true).av.some(a => /riostras no/.test(a.t))) c = true; else S.hPil = red(S.hPil + .1) } }
    if (S.apoyo == 'pilotes' || S.apoyo == 'arbol' && M.Pz) {
      if (M.Pz!.t > S.ePil - .05 && S.tipoPil != 'dado') { S.ePil = red(M.Pz!.t + .1); c = true }
      if ((M.res.u ?? 0) > 1 || M.res.lev > 0 || uLat(M.lat, FUNDA) > 1) { if (S.arr != 'si' && uLat(M.lat, FUNDA) > 1) { S.arr = 'si'; c = true } else if (S.base < (S.tipoPil == 'dado' ? .6 : 1.2) - 1e-9) { S.base = red(S.base + .05); c = true } else if (S.sepPil > 1.05) { S.sepPil = red(S.sepPil - .1); c = true } else if (S.ePil < (S.pal == 'si' ? 3 : 1.4) && S.tipoPil != 'dado') { S.ePil = red(S.ePil + .1); c = true } else if (S.tipoPil == 'dado') { S.tipoPil = 'concreto'; S.ePil = Math.max(S.ePil, .6); c = true } }
    }
    if (M.rem) {
      const R = M.rem; if (R.alto > RUTA.alto) { baja1(); c = true } if (R.uEjes > 1) { const k = CAPS.find(x => x > S.capEje); if (k && k <= 3500) { S.capEje = k; c = true } else if (S.ejes < 3) { S.ejes++; c = true } }
      if (R.pct < .105 || R.pct > .145) { const p = red((R.y + .125 * S.lanza) / .875); if (Math.abs(p - S.posEje) > .015) { S.posEje = Math.min(red(S.L - .4), p); c = true } }
      if (uLat(M.lat, /^Volca/) > 1 && S.anc < 12) { S.anc += 2; c = true }
    }
    if (!c) break;
  }
  if (!v && choca(S)) { acomoda(); movidas = 0 } else break;
  }
  if (S.ant) igualA(S);
  return modelo(S, true).av.length > modelo(S0, true).av.length ? clon(S0) : S;
}

/* ========== AMPLIAR ========== */
/** Lo que la ampliación no puede cambiar: el techo y los muros siguen los de la casa que ya está. */
export const IGUAL = ['W', 'hm', 'techo', 'pend', 'al', 'af', 'apoyo'] as const;
export function igualA(S: Estado) { const A = completa(S.ant!); for (const k of IGUAL) (S as unknown as Record<string, unknown>)[k] = A[k]; S.T = 0; return S }
/** La casa que ya está, sin lo que no hace falta para revisarla y dibujarla. */
export const resume = (S: Estado): Partial<Estado> => Object.fromEntries(Object.entries(clon(S)).filter(([k]) => !['disp', 'stock', 'otros', 'cotas', 'cotasPl', 'recibe'].includes(k)));
/** El paso no aprovecha una puerta o ventana que ya estaba: lleva dintel y jambas nuevas. */
export const pasoNuevo = (S: Estado, v: Vano) => !completa(S.ant!).vanos.some(o => o.c == 'P' && Math.abs(o.x - v.x) + v.w / 2 <= o.w / 2 + .01 && Math.abs(o.z + o.h - v.z - v.h) < .01);
/** Largo de la casa que ya está, con sus ampliaciones anteriores. */
export const largoAnt = (S: Estado): number => { if (!S.ant) return 0; const A = completa(S.ant); return A.L + largoAnt(A) };
/** Un proyecto nuevo pegado al muro de atrás: mismo ancho, muros y techo, con un paso entre las dos partes. */
export function ampliar(S0: Estado, L = 3.6): Estado {
  const A = clon(S0), { W } = A, em = grueso(A), b = STD[A.std].b / 1000, tras = A.vanos.filter(v => v.c == 'P'), pta = tras.find(v => v.t == 'puerta' && v.w >= .7), ven = tras.filter(v => v.t == 'ventana' && v.w >= .75 && v.z < 1.6 && v.z + v.h >= 1.95).sort((p, q) => q.w - p.w)[0], min = A.dist == 'dorm' ? em + A.wb + .15 : 0;
  const w = Math.min(.9, W - 2 * em - .3), x = [Math.max(W * .7, W / 2 + w / 2 + b + .03), W * .3, W / 2].map(red).find(x => x - w / 2 > min && !noCabe(A, P('P', x, w), [])) ?? red(W / 2);
  const paso: Vano = pta ? { ...pta, c: 'F' } : ven ? { ...ven, c: 'F', t: 'puerta', z: 0, h: red(ven.z + ven.h) } : P('F', x, w), quita = tras.filter(v => v != pta), otros: Estado['otros'] = [];
  for (const v of quita) { const o = otros.find(o => o.k == v.t && o.w == v.w && o.h == v.h); if (o) o.n++; else otros.push({ k: v.t, w: v.w, h: v.h, n: 1 }) } // se sacan del muro que queda adentro y se vuelven a usar
  const vs = quita.filter(v => v.t == 'ventana'), Lp = A.L + (amplia(A) ? 0 : A.T), baja = /[FP]/.test(A.bajaA) ? red(A.desn / Lp * L) : A.desn, hPil = !A.desn ? A.hPil : A.bajaA == 'P' ? red(A.hPil + A.desn) : A.bajaA == 'F' ? Math.max(.2, red(A.hPil - baja)) : A.hPil;
  return corrige({ ...A, nombre: `${A.nombre.replace(/, ampliación( \d+)?$/, '').slice(0, 44)}, ampliación${A.ant ? ` ${1 + partes(A)}` : ''}`, L, T: 0, La: 0, dist: 'libre', nPost: 0, mcI: 'no', mcD: 'no', desn: baja, hPil, stock: [], otros, vanos: [paso, ...(vs.length ? vs.map(v => ({ ...v })) : [V('P', red(W * .3), 1)]), V('I', red(L / 2)), V('D', red(L / 2))], ant: resume(A) });
}
const partes = (S: Estado): number => S.ant ? 1 + partes(completa(S.ant)) : 0;
/** Las dos partes como una sola casa, para ponerla en el terreno. Los tabiques son los de la parte de atrás. */
export function entera(S: Estado): Estado {
  if (!amplia(S)) return S; const A = entera(completa(S.ant!)); return { ...S, ant: null, L: red(A.L + S.L), T: A.T, hPil: A.bajaA == 'F' ? S.hPil : A.hPil, desn: /[FP]/.test(A.bajaA) ? red(A.desn + S.desn) : S.desn, vanos: [...A.vanos.filter(v => v.c != 'P'), ...S.vanos.filter(v => v.c != 'F').map(v => v.c == 'P' ? v : { ...v, x: red(v.x + A.L) })] };
}
export const CAPS = [1350, 1600, 2300, 2700, 3500];
export { SECS, STD, SUELOS, VIGASA, NOM, CLAVES, esA };
