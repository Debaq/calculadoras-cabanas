import 'leaflet/dist/leaflet.css';
import '../comun/estilo.css';
import '../confort/confort.css';
import './lugar.css';
import L from 'leaflet';
import { $, $$, clon, esc, f, fp, graba, lee, num, toast } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { girable } from '../comun/tres';
import { ACC, altoArb, describe, ponTerreno, terreno } from '../comun/terreno';
import { SUELOS } from '../comun/suelo';
import * as zona from './zona';
import { radiacion, sol } from '../confort/calculo';
import { CLAVE, guardadas } from '../confort/casas';
import { cambiaConf } from '../confort/guardado';
import { actual, ponActual, ponHogar, sigue as laActual } from '../comun/actual';
import { DEF, Est, calcula } from '../instal/calculo';
import { ajusta, estufa, instalDe, obraDe } from '../instal/guardado';
import { calorDe, fuenteDe } from '../calor/fuente';
import { AUTO, LUZ, Luz, aparta, equiposDe, grupoEq, ordena, reune, PAREO, V3, Caida, DIA, TAM, Eq, Equipos, Lugar, MES, Malla, P, Puesta, Tapa, aBorde, aLocal, acerca, aMapa, alSol, altura, area, buscar, caida, cerco, conCasas, deCaida, deGrad, ladea, dentro, dist, ejes, entra, entreCasas, esquinas, gradiente, horasSol, horizonte, inclinacion, invierno, delante, manchas, mejorFrente, parea, pegadas, sigue, sombraLado, perimetro, revisa, separacion, separados, solCasa, ubica } from './calculo';
import { bajaAlturas, pendienteEn } from './alturas';
import { Sitio, busca, coordenadas } from './buscador';
import { escala, husoDe, punto, renumera } from './exacto';
import { MED0, Med, crea, sanaMed } from './medidas';
import { planoSVG } from './plano';
import { Mc, Puesta3, casas, murosCom, ponMuro, porQueNo, trae, versiones } from './casa';
import { camara, dibuja, olvida } from './vista';

/* ========== ESTADO ========== */
interface Uni { casa: string; man: number[]; c: P | null; az: number; medi: string; esq: number[]; /** metros a los que se acercó a otra */ cer: number | null; /** equipos solo de esta casa: qué grupos y dónde */ suyo: string[]; pro: Equipos }
/** Los campos de `Uni` son los de la casa elegida; `lote` guarda todas y `act` dice cuál es. */
interface Est1 extends Uni, Med { /** 2: metros medidos en el elipsoide */ v: 2; lote: Uni[]; act: number; /** metros libres entre casas */ sep: number; /** metros que deja «Acercar» */ ac: number; lat: number; lon: number; des: P[]; listo: boolean; malla: Malla | null; lejos: number[]; retiro: number; arb: number; /** cerco: alto y portón */ hcer: number; pcer: number; /** equipos comunes */ eq: Equipos; mes: number; hora: number; ops: Lugar[] }
const G = casas(), V = versiones(), MAXC = 12, vale = (k: unknown) => typeof k != 'string' ? null : k == 'M' || G[k] || V[k] ? k : G[k[0]] ? k[0] : null, nu = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, pto = (v: any): v is P => Array.isArray(v) && v.length == 2 && v.every(x => typeof x == 'number' && isFinite(x));
const EQS: [Eq, string, string][] = [['acc', 'Acceso', 'Portón o camino'], ['emp', 'Empalme', 'Poste de la red eléctrica'], ['pan', 'Paneles', 'Paneles solares'], ['gen', 'Generador', 'Generador de respaldo'], ['eol', 'Viento', 'Turbina de viento'], ['tom', 'Toma', 'Toma de agua en el estero'], ['tur', 'Turbina', 'Turbina de agua'], ['poz', 'Pozo', 'Pozo o vertiente'], ['fos', 'Fosa', 'Fosa séptica y drenes'], ['est', 'Estanque', 'Estanque de agua de lluvia'], ['hue', 'Huerta', 'Huerta'], ['inv', 'Invernadero', 'Invernadero'], ['gal', 'Gallinero', 'Gallinero'], ['com', 'Compost', 'Compostera'], ['len', 'Leñera', 'Leñera'], ['cam', 'Campo', 'Campo de tubos en el suelo'], ['toa', 'Aire', 'Toma de aire del tubo enterrado']];
const DEH: Eq[] = ['est', 'hue', 'inv', 'gal', 'com', 'len'], DEC: Eq[] = ['cam', 'toa'], GRU = new Set(EQS.map(x => grupoEq(x[0])).filter(g => g != 'acc'));
const sanaEq = (g: any): Equipos => { const o: Equipos = {}; for (const [k] of EQS) if (pto(g?.[k])) o[k] = g[k]; return o };
/** Medidas que salieron de la página de la huerta. */
const medida = (v: any) => Array.isArray(v) && v.length == 2 && v.every((x: unknown) => typeof x == 'number' && x > 0 && x < 200);
const TM = (() => { const g = lee('huerta')?.tam, o = { ...TAM }; for (const k of DEH) if (Array.isArray(g?.[k]) && g[k].length == 2 && g[k].every((x: unknown) => typeof x == 'number' && x > 0 && x < 200)) o[k] = g[k] as [number, number]; const c = (calorDe(lee('sitio')?.casa) ?? lee('calor'))?.tam; for (const k of DEC) if (medida(c?.[k])) o[k] = c[k]; return o })();
/** Lo que Calefacción pone en el muro del sol de esta casa. */
const alMuro = (): [string, number, number, number][] => { const t = calorDe(S.casa)?.tam; return t && t.casa == S.casa && Array.isArray(t.muro) ? t.muro.filter((x: any) => Array.isArray(x) && typeof x[0] == 'string' && x.slice(1).length == 3 && x.slice(1).every((v: unknown) => typeof v == 'number' && v > 0 && v < 40)) : [] };
function sanaUni(g: any, o: Uni): Uni {
  return { casa: vale(g?.casa) ?? o.casa, man: Array.isArray(g?.man) && g.man.length == 3 ? g.man.map((x: unknown, i: number) => nu(x, 2, 30, o.man[i])) : [...o.man], c: pto(g?.c) ? g.c : null, az: nu(g?.az, 0, 359, 0), medi: g?.medi == 'si' ? 'si' : 'no', esq: Array.isArray(g?.esq) && g.esq.length == 4 ? g.esq.map((x: unknown) => nu(x, -10, 10, 0)) : [0, 0, 0, 0], cer: typeof g?.cer == 'number' ? nu(g.cer, .1, 50, 2) : null, suyo: Array.isArray(g?.suyo) ? [...GRU].filter(x => g.suyo.includes(x)) : [], pro: sanaEq(g?.pro) };
}
/** Lo guardado antes medía con 111.320 y 110.574 m por grado. Deja cada cosa en su mismo punto del mapa; las casas se corren juntas para no separar las pareadas. */
function ajustaM(g: any, o: Est1) {
  const [ex, ey] = escala(o.lat), kx = ex / (111320 * Math.cos(o.lat * Math.PI / 180)), ky = ey / 110574, q = (p: P): P => [p[0] * kx, p[1] * ky], eqs = (e: any) => Object.fromEntries(Object.entries(sanaEq(e)).map(([k, p]) => [k, q(p!)])), l = [g, ...(Array.isArray(g.lote) ? g.lote : [])], cs = l.map(u => u?.c).filter(pto), m = cs.length ? q([0, 1].map(i => cs.reduce((s, p) => s + p[i], 0) / cs.length) as P).map((x, i) => x - cs.reduce((s, p) => s + p[i], 0) / cs.length) : [0, 0], uni = (u: any) => ({ ...u, ...(pto(u?.c) ? { c: [u.c[0] + m[0], u.c[1] + m[1]] } : {}), pro: eqs(u?.pro) }); o.des = o.des.map(q);
  return { ...uni(g), eq: eqs(g.eq), ...(Array.isArray(g.lote) ? { lote: g.lote.map(uni) } : {}) };
}
function sano(g: any): Est1 {
  const o: Est1 = { v: 2, ...clon(MED0), lat: -39.3, lon: -72.3, des: [], listo: false, malla: null, lejos: [], casa: Object.keys(G)[0] ?? 'M', man: [8, 6, 3.5], c: null, az: 0, retiro: 5, arb: 0, hcer: 1.8, pcer: 3, medi: 'no', esq: [0, 0, 0, 0], eq: {}, mes: 5, hora: 12, ops: [], lote: [], act: 0, sep: 6, ac: 2, cer: null, suyo: [], pro: {} }; if (!g || typeof g != 'object') return o;
  o.lat = nu(g.lat, -66, 66, o.lat); o.lon = nu(g.lon, -180, 180, o.lon); if (Array.isArray(g.des)) o.des = g.des.filter(pto).slice(0, 150); Object.assign(o, sanaMed(g)); o.listo = !!g.listo && o.des.length > 2; const m = g.malla; if (m && m.n > 1 && m.n < 100 && m.paso > 0 && Array.isArray(m.z) && m.z.length == m.n ** 2) o.malla = m; if (Array.isArray(g.lejos)) o.lejos = g.lejos.map(Number);
  if (g.v !== 2) g = ajustaM(g, o); Object.assign(o, sanaUni(g, o)); if (Array.isArray(g.lote)) o.lote = g.lote.slice(0, MAXC).map((u: unknown) => sanaUni(u, o)); o.act = Math.round(nu(g.act, 0, Math.max(0, o.lote.length - 1), 0)); o.sep = nu(g.sep, 0, 50, 6); o.ac = nu(g.ac, .1, 50, 2); o.retiro = nu(g.retiro, 0, 50, 5); o.arb = nu(g.arb, 0, 50, 0); o.hcer = nu(g.hcer, .5, 3, 1.8); o.pcer = nu(g.pcer, 0, 12, 3); o.eq = sanaEq(g.eq); o.mes = Math.round(nu(g.mes, 0, 11, 5)); o.hora = nu(g.hora, 4, 21, 12); return o;
}
const KS = new Map<string, Puesta3>(), kDe = (u: Uni) => { const id = u.casa == 'M' ? 'M' + u.man : u.casa; let k = KS.get(id); if (!k) KS.set(id, k = trae(u.casa, u.man)); return k };
let S = sano(lee('sitio')); if (S.lote.length < 2 && (!S.c || S.casa == 'M' && String(S.man) == '8,6,3.5' && actual() != 'M')) S.casa = laActual(S.casa, G); let K: Puesta3 = kDe(S), zoom = 'cerca', bajando = false, tapa: Tapa = () => 0, Q: Caida = deCaida(0, 0);
const toma = (u: Uni): Uni => clon({ casa: u.casa, man: u.man, c: u.c, az: u.az, medi: u.medi, esq: u.esq, cer: u.cer ?? null, suyo: u.suyo, pro: u.pro }), sinc = () => { S.lote[S.act] = toma(S) };
/** Deshacer: cada cambio del terreno guarda cómo estaba antes. Los pasos seguidos al girar cuentan como uno. */
interface Foto { t: string; malla: Malla | null; lejos: number[] }
const foto = (): Foto => { const { malla, lejos, ops, mes, hora, act, ver, coor, nor, decl, ...x } = S; return { t: JSON.stringify(x), malla, lejos } }; let ahora: Foto | null = null, atras: Foto[] = [], adel: Foto[] = [], hace = 0, girando = false;
function anota() { const n = foto(); if (ahora && n.t != ahora.t) { const t = girando ? Date.now() : 0; if (!t || t - hace > 800 || !atras.length) { atras.push(ahora); if (atras.length > 60) atras.shift() } hace = t; adel = [] } ahora = n; botonesH() }
const botonesH = () => { $<HTMLButtonElement>('#atras').disabled = !atras.length; $<HTMLButtonElement>('#adelante').disabled = !adel.length };
function vuelve(at: boolean) { const x = (at ? atras : adel).pop(); if (!x || !ahora) return; (at ? adel : atras).push(ahora); ahora = x; hace = 0; const n = JSON.parse(x.t), sirve = !x.malla && n.lat == S.lat && n.lon == S.lon && cubre(S.malla, n.des); S = { ...S, ...n, malla: sirve ? S.malla : x.malla, lejos: sirve ? S.lejos : x.lejos, ops: [], act: 0 }; carga(0); formCasa(); if (S.listo && !S.malla) alturas(); else render() }
const guarda = () => { sinc(); anota(); return graba('sitio', { ...S, ops: [] }) }, n1 = (x: number) => f(x, 1), ORI = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'], ori = (a: number) => ORI[Math.round(((a % 360) + 360) % 360 / 45) % 8], hora = (h: number) => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
const varias = () => S.lote.length > 1, esBod = (u: Uni) => u.casa[0] == 'G', quees = (i: number) => esBod(i == S.act ? S : S.lote[i]) ? 'Bodega' : 'Casa', nomN = (i: number) => `${quees(i)} ${i + 1}`, casaN = (i: number) => `la ${nomN(i).toLowerCase()}`, esta = () => varias() ? casaN(S.act) : `la ${quees(S.act).toLowerCase()}`;
const enPlanta = (u: Uni): Puesta => { const k = kDe(u); return { c: u.c!, az: u.az, w: k.w, l: k.l, alto: k.alto, redonda: k.redonda, cer: u.cer } };
/** Las casas ya puestas, menos una. */
const otras = (i = S.act) => S.lote.flatMap((u, j) => { const x = j == S.act ? S : u; return j == i || !x.c ? [] : [{ ...enPlanta(x), t: casaN(j), j, u: x as Uni }] });
/** Casas pareadas con la elegida. */
const grupo = () => S.c ? pegadas(S.lote.map((u, j) => { const x = j == S.act ? S : u; return x.c ? enPlanta(x) : null }), S.act) : [];
/** Mueve o gira la elegida y lleva con ella a las pareadas. */
function juntoCon(mueve: () => void) { const g = grupo(), a = { c: S.c!, az: S.az }; mueve(); if (S.c) for (const j of g) { const u = S.lote[j]; Object.assign(u, sigue({ c: u.c!, az: u.az }, a, { c: S.c, az: S.az })) } }
const puesta = (): Puesta => enPlanta(S), pronto = () => S.listo && !!S.malla && !!S.c;

/* ========== EQUIPOS COMUNES Y DE CADA CASA ========== */
/** Todas las casas, con la elegida al día. */
const unis = (): Uni[] => S.lote.map((u, j) => j == S.act ? S : u), eqDe = (j = S.act) => equiposDe(S.eq, unis()[j]);
/** Una bodega no lleva agua, fosa, energía ni huerta, salvo que no haya ninguna casa. */
const sinEq = (u: Uni) => esBod(u) && unis().some(x => !esBod(x));
const esSuyo = (k: Eq) => S.suyo.includes(grupoEq(k)), donde = (k: Eq) => esSuyo(k) ? S.pro : S.eq;
/** Cada equipo puesto, con el número de su casa o -1 si es común. */
const todosEq = (): { k: Eq; p: P; j: number }[] => [{ e: S.eq, j: -1 }, ...unis().map((u, j) => ({ e: u.pro, j }))].flatMap(({ e, j }) => EQS.flatMap(([k]) => e[k] ? [{ k, p: e[k]!, j }] : []));
const hayEq = (...ks: Eq[]) => todosEq().some(x => ks.includes(x.k));
/** Las demás casas que usan los mismos equipos comunes que la `j`. */
const socias = (g: string, j: number) => { const us = unis(); return us[j].suyo.includes(g) || sinEq(us[j]) ? [] : us.flatMap((u, i) => i != j && u.c && !sinEq(u) && !u.suyo.includes(g) ? [i] : []) };
const pone = (k: Eq) => { const e = eqDe(), us = unis(), so = esSuyo(k) ? [] : socias(grupoEq(k), S.act).map(i => enPlanta(us[i])); return ubica(k, S.malla!, S.lejos, S.des, S.lat, puesta(), e, { arb: S.arb, torre: torre(), tam: TM, otras: otras(), sirve: so, mas: todosEq().filter(x => e[x.k] != x.p).map(x => [x.k, x.p]) }) };
/** De quién es un grupo de equipos para la casa elegida. */
function dueno(g: string, propio: boolean) {
  const us = unis(); if (!propio) { reune(S.eq, us, S.act, g); render(); toast(`${may(casaN(S.act))} usa los comunes`); return }
  const no: string[] = []; for (const k of aparta(S.eq, us, S.act, g)) { const p = AUTO.includes(k) ? pone(k) : null; if (p) S.pro[k] = p; else no.push(EQS.find(x => x[0] == k)![2].toLowerCase()) } render(); toast(no.length ? `Te falta poner: ${no.join(', ')}` : `Solo de ${casaN(S.act)}`);
}
const may = (t: string) => t[0].toUpperCase() + t.slice(1), torre = () => ({ ...DEF, ...(lee('instal') ?? {}) }).hv as number;
/** Lo de Agua, luz y estufa para una casa: lo que ya guardó o, si hay varias, lo de partida con sus dormitorios y baños. */
function baseDe(u: Uni): Est { const g = lee('instal'), mio = instalDe(u.casa, g), I = { ...clon(DEF), ...(mio ?? g ?? {}) } as Est; I.art = { ...DEF.art, ...I.art }; I.eq = { ...DEF.eq, ...I.eq }; if (!mio && varias()) ajusta(I, kDe(u)); return I }
const calc = (I: Est, u: Uni) => { const k = kDe(u); return calcula(I, { piso: k.piso, alto: k.alto, dorm: k.dorm, banos: k.banos, inc: 20, redondo: k.redonda, calor: 3000, ano: 0, lat: S.lat }) };
const lejosM = (p: P, c: P) => Math.max(1, Math.round(Math.hypot(dist(p, c), altura(S.malla!, p) - altura(S.malla!, c))));
/** Quién compra lo que comparte la casa `j` con las `v`: la de número menor. Las que usan el mismo proyecto cuentan como una. */
const paga = (j: number, v: number[]) => { const us = unis(), i = Math.min(j, ...v); return us[i].casa == us[j].casa ? j : i };
/** Agua de la casa `j`: con pozo en el terreno ya no viene de la red. Estanque y bomba son de todas las que usan el mismo pozo y la misma forma de llevar el agua. */
function agua(j: number) {
  const us = unis(), sola = (i: number) => { const p = eqDe(i).poz, B = baseDe(us[i]); return { ...B, ...(p && us[i].c ? { lext: lejosM(p, us[i].c!), ab: B.ab == 'red' ? 'bomba' : B.ab } : {}), amas: 0, qmas: 0, hmas: 0, cagu: 'si' } }, yo = sola(j), v = eqDe(j).poz ? socias('poz', j).filter(i => sola(i).ab == yo.ab) : [], o = { amas: 0, qmas: 0, hmas: 0 };
  for (const i of v) { const D = calc(sola(i), us[i]); o.amas += D.Qd; o.qmas += D.QI; o.hmas = Math.max(o.hmas, +D.Hb0.toFixed(1)) } return { ab: yo.ab, lext: yo.lext, ...o, cagu: paga(j, v) == j ? 'si' : 'no' };
}
/** Lo que gastan otras casas con la misma energía. */
function ajeno(j: number) { let w = 0, d = 0; const us = unis(); for (const i of socias('luz', j)) { const D = calc({ ...baseDe(us[i]), ...agua(i) }, us[i]); w += D.Wh; d += D.dem } return { wmas: Math.round(w), dmas: Math.round(d) } }
function instal(j = S.act) { const u = unis()[j], e = eqDe(j), I = { ...baseDe(u), ...agua(j), ...ajeno(j) }; return { I, D: calc({ ...I, src: 'solar', fsol: 'si', feol: e.eol ? 'si' : 'no', fhid: e.tur ? 'si' : 'no' }, u) } }
function cuenta() {
  S.arb = altoArb(); if (!pronto()) return; tapa = tapaDe(S, S.act); Q = bajo(S);
}
const tapaDe = (u: Uni, i: number) => entreCasas(horizonte(S.malla!, S.lejos, S.des, u.c!, S.arb), S.malla!, u.c!, otras(i));
/** Pendiente donde va la casa elegida: la medida en sus esquinas o la del mapa. */
function cae() { if (S.medi != 'si') return deGrad(ladea((x, y) => altura(S.malla!, [x, y]), S.c!)); const { f: a, d } = ejes(S.az), i = -Q.frente / K.l, j = -Q.derecha / K.w; return deGrad([a[0] * i + d[0] * j, a[1] * i + d[1] * j]) }
function bajo(u: Uni) { const [a, b, c, d] = u.esq, k = kDe(u); return u.medi == 'si' ? deCaida((c + d - a - b) / 2, (a + c - b - d) / 2) : caida(gradiente(S.malla!, u.c!), u.az, k.w, k.l) }

/* ========== VARIAS CASAS ========== */
function carga(i: number) { S.act = i; Object.assign(S, toma(S.lote[i])); S.ops = []; K = kDe(S) }
function activa(i: number) { if (i == S.act || !S.lote[i]) return; sinc(); carga(i); formCasa(); render() }
/** Dónde se puede pegar la casa elegida: al costado de cada una, dentro del deslinde y sin montarse en otra. */
function pareos() {
  if (K.redonda) return []; const ot = otras(); return ot.filter(o => !o.redonda).flatMap(o => ([1, -1] as const).map(l => ({ o, l, c: parea(o, K.w, K.l, l) }))).filter(x => { const p = { ...puesta(), c: x.c, az: x.o.az }; return esquinas(x.c, x.o.az, K.w, K.l).every(q => dentro(S.des, q)) && ot.every(o => separacion(p, o) >= -PAREO) });
}
const pega = (x: ReturnType<typeof pareos>[number]) => { S.c = x.c; S.az = x.o.az; S.cer = null };
/** Deja la casa elegida a `S.ac` metros de otra, con su mismo giro. */
function arrima(j: number) {
  const ot = otras(), o = ot.find(x => x.j == j); if (!o || !pronto()) return; const c = acerca(puesta(), o, S.ac, p => esquinas(p.c, p.az, p.w, p.l).every(q => dentro(S.des, q)) && ot.every(x => separacion(p, x) >= Math.min(S.ac, S.sep) - .01));
  if (!c) { toast(`No cabe a ${n1(S.ac)} m de ${o.t}`); return } S.c = c; S.cer = S.ac; render(); toast(`Quedó a ${n1(S.ac)} m de ${o.t}`);
}
type Cos = 'I' | 'D'; const OP = { I: 'D', D: 'I' } as const, COST = { I: 'izquierda', D: 'derecha' };
/** Casas pareadas con la elegida que calzan costado con costado. */
const juntas = () => { const p = puesta(); return otras().flatMap(o => o.redonda || p.redonda || o.az != p.az ? [] : (['I', 'D'] as const).filter(l => dist(o.c, parea(p, o.w, o.l, l == 'D' ? 1 : -1)) <= PAREO).map(l => ({ o, l }))) };
const escribe = (casa: string, l: Cos, v: Mc) => { const ok = ponMuro(casa, l, v); KS.delete(casa); return ok };
/** Une o separa el muro entre la casa elegida y la de ese costado. La de número menor lo construye. */
function muroUno(l: Cos, une: boolean) {
  const x = juntas().find(x => x.l == l), a = S.casa, b = x?.o.u.casa; if (une && (!b || porQueNo(a, b, l))) return; const mia = !une ? 'no' : S.act < x!.o.j ? 'pone' : 'usa', ok = escribe(a, l, mia) && (!b || b == a || !une && murosCom(b)[OP[l]] == 'no' || escribe(b, OP[l], !une ? 'no' : mia == 'pone' ? 'usa' : 'pone'));
  K = kDe(S); anual = null; render(); toast(!ok ? 'No se pudo guardar en la calculadora' : une ? `El muro se cuenta una vez, en ${mia == 'pone' ? esta() : x!.o.t}` : 'Cada casa cuenta su propio muro');
}
function muroHTML() {
  const j = juntas(), mc = murosCom(S.casa), boton = (l: Cos, v: string, t: string) => `<div class="botones"><button class="boton" data-muro="${l}" data-une="${v}">${t}</button></div>`;
  return (['I', 'D'] as const).map(l => {
    const x = j.find(x => x.l == l), vec = x && murosCom(x.o.u.casa)[OP[l]], bien = x && (mc[l] == 'pone' && vec == 'usa' || mc[l] == 'usa' && vec == 'pone');
    if (bien) return linea(`Muro con ${x.o.t}`, `Compartido, lo construye ${mc[l] == 'pone' ? esta() : x.o.t}`) + boton(l, '', 'Volver a dos muros');
    if (x) { const no = porQueNo(S.casa, x.o.u.casa, l); return linea(`Muro con ${x.o.t}`, 'Cada casa cuenta el suyo') + (no ? `<p class="nota">Para compartirlo: ${no}.</p>` : boton(l, '1', `Compartir el muro con ${x.o.t}`)) + (mc[l] != 'no' ? boton(l, '', 'Volver a dos muros') : '') }
    return mc[l] == 'no' ? '' : `<p class="nota"><b>Su proyecto cuenta un muro compartido a la ${COST[l]}, y ahí no hay casa pareada.</b></p>${boton(l, '', 'Volver al muro propio')}`;
  }).join('');
}
/** Ventanas que quedan contra el muro de una casa pareada. */
const tapadas = () => { const p = puesta(), { f: fr, d } = ejes(p.az), v = otras().filter(o => Math.abs(separacion(p, o)) <= PAREO).map(o => esquinas(o.c, o.az, o.w, o.l)); return K.vanos.filter(w => { const a = w.x + w.n[0] * .3 - K.cx, b = w.y + w.n[1] * .3 - K.cy, q: P = [p.c[0] + d[0] * a - fr[0] * b, p.c[1] + d[1] * a - fr[1] * b]; return v.some(e => dentro(e, q)) }).length };
function agrega() {
  if (!pronto()) { toast('Primero ubica esta casa en el terreno'); return } if (S.lote.length >= MAXC) { toast(`Caben hasta ${MAXC} casas`); return } sinc(); const antes = S.act, hay = new Set(S.lote.map(u => u.casa));
  S.lote.push({ casa: Object.keys(G).find(k => !hay.has(k)) ?? S.casa, man: [...S.man], c: null, az: 0, medi: 'no', esq: [0, 0, 0, 0], cer: null, suyo: [], pro: {} }); carga(S.lote.length - 1); const o = mejorLugar();
  const pa = o.length ? [] : pareos(); if (pa.length) { pega(pa[0]); toast(`Suelta no cabe: quedó pareada con ${pa[0].o.t}`) } else if (!o.length) { S.lote.pop(); carga(antes); toast('No cabe otra casa con esas distancias') } else { S.c = o[0].p; orienta(); toast(`${nomN(S.act)} puesta. Elige cuál es y arrástrala`) } formCasa(); render();
}
function saca(i: number) { if (!varias()) return; sinc(); S.lote.splice(i, 1); S.cotas = renumera(S.cotas, 'c', i, -1); ordena(S.eq, S.lote); carga(i < S.act ? S.act - 1 : Math.min(S.act, S.lote.length - 1)); formCasa(); render() }
function loteHTML() {
  const n = varias(); $('#lote').innerHTML = (n ? S.lote.map((u, i) => { const x = i == S.act ? S : u, k = kDe(x); return `<div class="filac"><button class="opcion" data-casa="${i}" aria-pressed="${i == S.act}"><i>${i + 1}</i><b>${esc(k.n)}</b><span>${esc(k.tipo)}, ${n1(k.w)} × ${n1(k.l)} m${x.c ? '' : '. Sin poner'}</span></button><button class="boton" data-fuera="${i}" aria-label="Quitar ${casaN(i)}">×</button></div>` }).join('') : '') + `<div class="botones"><button class="boton" data-a="agrega" ${pronto() && S.lote.length < MAXC ? '' : 'disabled'}>Agregar otra casa o bodega</button></div>`;
  $('#losol').innerHTML = $('#loeq').innerHTML = n ? `<div class="seg" role="group" aria-label="Casa que se muestra">${S.lote.map((_, i) => `<button data-casa="${i}" aria-pressed="${i == S.act}">${nomN(i)}</button>`).join('')}</div>` : '';
}

sinc();

/* ========== MAPA ========== */
const mapa = L.map('mapa', { zoomControl: true, tapTolerance: 20 }).setView([S.lat, S.lon], S.des.length ? 17 : 7), CAPA: Record<string, L.TileLayer> = {
  sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 18, attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics' }),
  osm: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' })
};
// los nombres van encima de la foto; el mapa de calles ya trae los suyos
const ref = (k: string) => L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Reference/${k}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 21, maxNativeZoom: 18, zIndex: 5 }), NOMBRES = L.layerGroup([ref('World_Transportation'), ref('World_Boundaries_and_Places')]).addTo(mapa); let capa = 'sat', conNom = true;
CAPA.sat.addTo(mapa); mapa.attributionControl.setPrefix('').addAttribution('Alturas: Terrain Tiles. Búsqueda: Photon, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>');
const gDes = L.layerGroup().addTo(mapa), gOps = L.layerGroup().addTo(mapa), gCasa = L.layerGroup().addTo(mapa), gEq = L.layerGroup().addTo(mapa), ll = (p: P) => aMapa(S, p) as L.LatLngTuple, xy = (e: L.LatLng): P => aLocal(S, e.lat, e.lng);
const pin = (cl: string, t = '', w = 26, h = 26) => L.divIcon({ className: '', html: `<div class="pin ${cl}" style="${cl.startsWith('eq') ? '' : `width:${w}px;`}height:${h}px">${t}</div>`, iconSize: cl.startsWith('eq') ? undefined : [w, h], iconAnchor: [w / 2, h / 2] });
const encuadra = () => { mapa.invalidateSize(); if (S.des.length > 1) mapa.fitBounds(L.latLngBounds(S.des.map(ll)), { padding: [30, 30], maxZoom: 20 }) };
function pintaDes() {
  gDes.clearLayers(); if (S.des.length > 1) (S.listo ? L.polygon(S.des.map(ll), { color: '#ff5a3c', weight: 3, fillOpacity: .06, interactive: false }) : L.polyline(S.des.map(ll), { color: '#ff5a3c', weight: 3, interactive: false })).addTo(gDes);
  if (visible() != 'medidas') return; S.des.forEach((p, i) => { const m = L.marker(ll(p), { icon: pin('vert', String(i + 1)), draggable: !S.fijo && !M.midiendo(), interactive: !M.midiendo(), keyboard: false }).addTo(gDes); m.on('dragend', () => { S.des[i] = xy(m.getLatLng()); cambiaDes() }) });
}
function pintaCasa() {
  gCasa.clearLayers(); if (!S.listo || !S.malla) return; S.lote.forEach((u, i) => { const x = i == S.act ? S : u; if (x.c) pintaUna(x, i) });
}
function pintaUna(u: Uni, i: number) {
  const k = kDe(u), on = i == S.act, c = u.c!, e = esquinas(c, u.az, k.w, k.l), borde = k.redonda ? Array.from({ length: 32 }, (_, j): P => [c[0] + k.w / 2 * Math.cos(j / 16 * Math.PI), c[1] + k.w / 2 * Math.sin(j / 16 * Math.PI)]) : e, fr: P = [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2], a = u.az * Math.PI / 180;
  const pol = L.polygon(borde.map(ll), { color: '#fff', weight: 2, fillColor: on ? '#a5602a' : '#7b6a5c', fillOpacity: .85, interactive: false }).addTo(gCasa), fl = L.polyline([ll(fr), ll([fr[0] + 5 * Math.sin(a), fr[1] + 5 * Math.cos(a)])], { color: '#ffd35c', weight: 4, interactive: false }).addTo(gCasa);
  const m = L.marker(ll(c), { icon: pin(on ? 'casa' : 'casa otra', varias() ? `⌂${i + 1}` : '⌂', 32, 32), draggable: visible() == 'casa' && !M.midiendo(), interactive: !M.midiendo(), keyboard: false, zIndexOffset: on ? 100 : 0 }).addTo(gCasa); m.on('click', () => activa(i)); m.on('dragstart', () => { pol.remove(); fl.remove() });
  m.on('dragend', () => { if (!mueveCasa(i, xy(m.getLatLng()))) render() });
}
/** Lleva una casa y sus pareadas a un punto. */
function mueveCasa(i: number, p: P): boolean {
  if (!dentro(S.des, p)) { toast('Déjala dentro del deslinde'); return false } if (i != S.act) { sinc(); carga(i); formCasa() } const g = grupo(), v = S.c!; juntoCon(() => { S.c = p }); if (g.some(j => !dentro(S.des, S.lote[j].c!))) { juntoCon(() => { S.c = v }); toast('La pareada quedaría fuera del deslinde'); return false } render(); const mv = [S.act, ...g], t = mv.flatMap(j => otras(j).filter(o => !mv.includes(o.j) && separacion(enPlanta(j == S.act ? S : S.lote[j]), o) < -PAREO))[0]; if (t) { toast(`Quedó encima de ${t.t}`); return true } return true;
}
function pintaOps() { gOps.clearLayers(); if (visible() != 'casa' || !S.ops.length) return; const a = S.ops[S.ops.length - 1].nota, b = S.ops[0].nota, col = (n: number) => { const t = (n - a) / Math.max(.01, b - a); return `hsl(${Math.round(8 + 120 * t)} 75% 45%)` }; S.ops.forEach(o => L.circleMarker(ll(o.p), { radius: 5, stroke: false, fillColor: col(o.nota), fillOpacity: .6, interactive: false }).addTo(gOps)); mejores().forEach((o, i) => L.marker(ll(o.p), { icon: pin('num', String(i + 1)), keyboard: false }).addTo(gOps).on('click', () => elige(o))) }
function pintaEq() {
  gEq.clearLayers(); if (!pronto() || visible() == 'medidas') return; const us = unis(); for (const e of [S.eq, ...us.map(u => u.pro)]) if (e.tom && e.tur) L.polyline([ll(e.tom), ll(e.tur)], { color: '#6fc3ff', weight: 4, dashArray: '6 6', interactive: false }).addTo(gEq);
  for (const { k, p, j } of todosEq()) { const m = L.marker(ll(p), { icon: pin(j < 0 || j == S.act ? 'eq' : 'eq otra', EQS.find(x => x[0] == k)![1] + (j < 0 ? '' : ` ${j + 1}`)), draggable: visible() == 'equipos' && !M.midiendo(), interactive: !M.midiendo(), keyboard: false }).addTo(gEq); m.on('dragend', () => { (j < 0 ? S.eq : unis()[j].pro)[k] = xy(m.getLatLng()); render() }) }
}
mapa.on('click', e => { if (M.midiendo() || S.listo || visible() != 'medidas') return; if (!S.des.length) { S.lat = e.latlng.lat; S.lon = e.latlng.lng; fijaP() } S.des.push(xy(e.latlng)); render() });
/** Sin deslinde, el lugar buscado es el del proyecto. */
function aqui(lat: number, lon: number, exacto = true) { if (S.des.length) return; S.lat = lat; S.lon = lon; guarda(); if (exacto) fijaP(); else { marcado = false; zona.fija(lat, lon) } }
let marcado = false;
/** Fija un punto que sí es del terreno y mide ahí su pendiente. El centro de un pueblo buscado por nombre no sirve para eso. */
function fijaP() { marcado = true; const { lat, lon } = S; zona.fija(lat, lon); pendienteEn({ lat, lon }).then(p => { if (S.lat == lat && S.lon == lon && !pronto()) zona.pendiente(p, 'punto') }, () => {}) }

/* ========== BUSCADOR ========== */
let hall: Sitio[] = [], marca: L.Layer | null = null, turno = 0; const dice = (t: string) => { $('#halla').innerHTML = t ? `<p>${t}</p>` : '' };
function rotula() { const b = $<HTMLButtonElement>('#nombres'); b.disabled = capa != 'sat'; b.setAttribute('aria-pressed', String(conNom && capa == 'sat')); if (conNom && capa == 'sat') NOMBRES.addTo(mapa); else NOMBRES.remove() }
function va(i: number) { const x = hall[i]; if (!x) return; dice(''); marca?.remove(); marca = L.circleMarker([x.lat, x.lon], { radius: 7, color: '#fff', weight: 3, fillColor: '#1b57c4', fillOpacity: 1, interactive: false }).bindTooltip(esc(x.n), { permanent: true, direction: 'top', offset: [0, -8], className: 'rotulo' }).addTo(mapa); if (x.caja) { const [s, o, n, e] = x.caja; mapa.fitBounds([[s, o], [n, e]], { maxZoom: 17 }) } else mapa.setView([x.lat, x.lon], x.z); aqui(x.lat, x.lon, false) }
async function buscaLugar() {
  const q = $<HTMLInputElement>('#lugar').value.trim(), c = coordenadas(q) ?? punto(q, husoDe(mapa.getCenter().lng)), id = ++turno; $('#lugar').blur(); if (c) { dice(''); mapa.setView(c, 18); aqui(...c); return } if (q.length < 2) { dice('Escribe un pueblo, camino, río o lago, o pega las coordenadas de Google Maps.'); return } dice('Buscando…'); const m = mapa.getCenter();
  try { const r = await busca(q, m.lat, m.lng); if (id != turno) return; hall = r; if (!r.length) dice('No aparece. Prueba con el pueblo o el camino más cercano y desde ahí mueve el mapa.'); else $('#halla').innerHTML = r.map((x, i) => `<button type="button" class="halla" data-va="${i}">${esc(x.n)}<small>${esc(x.det)}</small></button>`).join('') } catch { if (id == turno) dice('No se pudo buscar. Revisa internet.') }
}
$('#buscador').addEventListener('submit', e => { e.preventDefault(); buscaLugar() });

/* ========== ACCIONES ========== */
async function alturas() {
  if (bajando) return; bajando = true; render(); const id = JSON.stringify(S.des); let cambio = false;
  try { const r = await bajaAlturas(S, S.des); cambio = id != JSON.stringify(S.des); if (!cambio) { S.malla = r.malla; S.lejos = r.lejos; zona.fija(S.lat, S.lon); if (!S.c || !dentro(S.des, S.c)) { const o = mejorLugar(); if (o.length) { juntoCon(() => { S.c = o[0].p }); juntoCon(orienta) } } } }
  catch { toast('No se pudieron bajar las alturas. Revisa internet') } finally { bajando = false; if (cambio && S.listo) alturas(); else render() }
}
/** Con casas pareadas busca espacio para todas, alrededor de la elegida. */
const mejorLugar = () => { const g = grupo(), r = Math.max(Math.hypot(K.w, K.l) / 2, ...g.flatMap(j => { const x = enPlanta(S.lote[j]); return esquinas(x.c, x.az, x.w, x.l).map(q => dist(q, S.c!)) })); return S.ops = buscar(S.malla!, S.lejos, S.des, S.lat, { w: 2 * r, l: 0, retiro: S.retiro, arb: S.arb, acc: S.eq.acc ?? null, otras: otras().filter(o => !g.includes(o.j)), sep: S.sep }) }, mejores = () => separados(S.ops, Math.max(10, Math.sqrt(area(S.des)) / 5));
/** Lo que da sombra en las ventanas: el techo y las partes de la casa, tal como se dibujan. */
let som: { k: Puesta3; caras: V3[][]; t: V3[][][]; luz: Luz } | null = null;
const sombras = () => { if (som?.k != K) { const caras = K.real ? K.arma(null).caras.flatMap(c => 'p' in c ? [c.p] : []) : []; som = { k: K, caras, t: K.vanos.map(v => delante(v, caras)), luz: sombraLado(K.vanos, caras) } } return som };
const orienta = () => { cuenta(); S.az = mejorFrente(K.sup, S.lat, gradiente(S.malla!, S.c!), K.w, K.l, tapa, sombras().luz) };
const elige = (o: Lugar) => { juntoCon(() => { S.c = o.p }); juntoCon(orienta); render() };
/** Las alturas bajadas cubren 120 m alrededor: solo se piden de nuevo si el deslinde se acerca a su borde. */
function cubre(m: Malla | null, d: P[]) { const r = m ? (m.n - 1) * m.paso - 60 : 0; return !!m && d.length > 2 && d.every(p => p[0] > m.x0 + 60 && p[1] > m.y0 + 60 && p[0] < m.x0 + r && p[1] < m.y0 + r) }
function cambiaDes() {
  if (!S.listo) { render(); return } S.ops = []; if (!cubre(S.malla, S.des)) { S.malla = null; alturas(); return }
  if (S.c && !dentro(S.des, S.c)) { const o = mejorLugar(); if (o.length) { juntoCon(() => { S.c = o[0].p }); juntoCon(orienta); toast('La casa quedaba fuera: se cambió de lugar') } } render();
}

/* ========== MEDIDAS ========== */
/** Todo lo que se puede nombrar al medir o poner un punto. */
const anclas = () => [...S.des.map((p, i) => ({ a: `d${i}`, n: `Esquina ${i + 1}`, p })), ...unis().flatMap((u, i) => { if (!u.c) return []; const k = enPlanta(u), n = varias() ? nomN(i) : quees(i); return [{ a: `c${i}`, n: `Centro de ${n.toLowerCase()}`, p: u.c }, ...(k.redonda ? [] : ['frente izquierda', 'frente derecha', 'atrás derecha', 'atrás izquierda'].map((t, j) => ({ a: `c${i}:${j}`, n: `${n}, ${t}`, p: esquinas(k.c, k.az, k.w, k.l)[j] })))] }), ...todosEq().map(({ k, p, j }) => ({ a: `e${j}:${k}`, n: EQS.find(x => x[0] == k)![2] + (j < 0 ? '' : ` de ${casaN(j)}`), p }))];
function mueve(a: string, p: P): boolean {
  const [q, k] = a.slice(1).split(':'), i = +q; if (a[0] == 'd') { S.des[i] = p; cambiaDes(); return true } if (a[0] == 'c') return mueveCasa(i, p); (i < 0 ? S.eq : unis()[i].pro)[k as Eq] = p; render(); return true;
}
const M = crea({ S: () => S, mapa, visible: () => visible(), render: () => render(), anclas, casa: () => pronto() ? puesta() : null, nomCasa: esta, mueve, esquina: (p, en = S.des.length) => { if (S.des.length >= 150) { toast('Caben hasta 150 esquinas'); return } S.cotas = renumera(S.cotas, 'd', en, 1); S.des.splice(en, 0, p); cambiaDes() }, quita: i => { S.des.splice(i, 1); S.cotas = renumera(S.cotas, 'd', i, -1); cambiaDes() }, pone: d => { S.des = d; cambiaDes() },
  nuevo: (lat, lon, l) => { S.lat = lat; S.lon = lon; S.des = l.map(p => aLocal(S, ...p)); S.cotas = []; fijaP(); if (l.length > 2) { S.listo = true; S.malla = null; S.c = null; S.eq = {}; S.lote.forEach(u => { u.c = null; u.pro = {} }); S.pro = {}; alturas() } else render(); encuadra(); if (l.length == 1) mapa.setView([lat, lon], 18) } });
addEventListener('paralela', e => { if (!pronto()) return; const r = (e as CustomEvent<number>).detail, v = [0, 90, 180, 270].map(x => (r + x) % 360).sort((a, b) => Math.abs((a - S.az + 540) % 360 - 180) - Math.abs((b - S.az + 540) % 360 - 180))[0]; juntoCon(() => { S.az = +v.toFixed(2) % 360 }); render(); toast('Paralela al lado') });

/* ========== PANTALLA ========== */
const visible = () => $$('.panel').find(p => p.classList.contains('activo'))!.id, campo = (k: string, t: string, v: number) => `<div class="campo"><label for="n-${k}">${t}</label><input id="n-${k}" type="number" inputmode="decimal" step="any" data-n="${k}" value="${v}"></div>`, falta = '<p>Primero dibuja el deslinde en «Terreno».</p>';
function terrenoHTML() {
  document.body.toggleAttribute('data-ocupado', bajando); $('#guia').textContent = bajando ? 'Bajando las alturas del terreno…' : S.listo ? S.malla ? S.fijo ? 'Listo. Las esquinas están fijas: cámbialas en «Medidas exactas».' : 'Listo. Arrastra una esquina o corrígela en «Medidas exactas».' : 'Faltan las alturas. Necesitas internet solo esta vez.' : S.des.length ? S.des.length < 3 ? `Llevas ${S.des.length}. Marca al menos tres esquinas.` : `Llevas ${S.des.length} esquinas. Cuando estén todas, toca «Cerrar el deslinde».` : 'Toca en el mapa cada esquina del terreno, en orden. Sirve para ubicar la casa, el sol y los equipos.';
  $('#bdes').innerHTML = S.listo ? `${S.malla || bajando ? '' : '<button class="boton fuerte" data-a="alturas">Bajar alturas</button>'}${S.malla ? '<button class="boton fuerte" data-a="sigue">Buscar dónde construir</button>' : ''}<button class="boton" data-a="abre">Agregar esquinas</button><button class="boton" data-a="borra">Borrar el deslinde</button>` : `<button class="boton fuerte" data-a="cierra" ${S.des.length < 3 ? 'disabled' : ''}>Cerrar el deslinde</button><button class="boton" data-a="quita" ${S.des.length ? '' : 'disabled'}>Quitar la última</button>`;
  const z = S.malla && S.listo ? S.des.map(p => altura(S.malla!, p)) : null, a = area(S.des); $('#resumen').innerHTML = S.des.length > 2 ? [[a >= 1e4 ? `${f(a / 1e4)} ha` : `${fp(a)} m²`, 'de terreno'], [`${fp(perimetro(S.des))} m`, 'de cerco'], ...(z ? [[`${fp(z.reduce((x, y) => x + y) / z.length)} m`, 'sobre el mar'], [`${n1(Math.max(...z) - Math.min(...z))} m`, 'entre la esquina más alta y la más baja']] : [])].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('') : '';
}
function cercoHTML() {
  $('#dcer').hidden = !S.listo; if (!S.listo) return; const c = cerco(perimetro(S.des), S.hcer, S.pcer); $('#cerres').textContent = `${fp(c.varas)} m de varas`;
  $('#cerc').innerHTML = linea('Largo sin el portón', `${fp(c.L)} m`) + linea('Varas de 25 mm, paradas y juntas', `${fp(c.n)} (${fp(c.varas)} m)`) + linea(`Postes de ${f(c.lPoste, 1)} m, cada 2 m`, fp(c.postes)) + linea(`Travesaños, ${c.filas} hileras`, `${fp(c.trav)} m`) + linea('Tornillos finos', fp(c.torn)) + '<p class="nota">Poste impregnado, enterrado 70 cm. Deja las varas 5 cm sobre el suelo para que no se pudran. Se puede cercar solo una parte: calcula en proporción.</p>';
}
function formCasa() {
  $('#fcasa').innerHTML = `<div class="campo ancho"><label for="s-casa">${varias() ? nomN(S.act) : quees(S.act)}</label><select id="s-casa" data-s="casa">${opciones([...Object.entries(G).map(([k, x]) => [k, esc(`${x.tipo}: ${x.n}`)]), ...Object.entries(V).map(([k, t]) => [k, esc(t)]), ['M', 'Otra, con medidas a mano']], S.casa)}</select></div>` + (S.casa == 'M' ? ['Largo (m)', 'Ancho (m)', 'Altura (m)'].map((t, i) => `<div class="campo"><label for="m${i}">${t}</label><input id="m${i}" type="number" inputmode="decimal" step="any" data-m="${i}" value="${S.man[i]}"></div>`).join('') : '') + campo('retiro', 'Distancia mínima al deslinde (m)', S.retiro) + campo('sep', 'Distancia mínima entre casas sueltas (m)', S.sep) + (varias() ? campo('ac', 'Al acercar una casa a otra, dejar (m)', S.ac) : '');
  $('#gira').innerHTML = `<div class="grupo"><h3>Hacia dónde mira el frente<span id="azt"></span></h3><div class="campo ancho"><input type="range" id="az" min="0" max="359" step="1" value="${S.az}" aria-label="Rumbo del frente en grados"></div><div class="campo"><label for="azn">Rumbo exacto (°)</label><input id="azn" type="number" inputmode="decimal" step="any" value="${S.az}"></div><div class="botones"><button class="boton" data-a="alsol">Más sol en invierno</button><button class="boton" data-a="cuarto">Girar 90°</button></div></div><details ${S.medi == 'si' ? 'open' : ''}><summary>Alturas medidas en terreno <small>Con manguera de nivel, para los pilotes</small></summary><div class="cuerpo"><div class="campo ancho"><label for="s-medi">Usar mis medidas</label><select id="s-medi" data-s="medi">${opciones([['no', 'No, usar el mapa'], ['si', 'Sí']], S.medi)}</select></div>${['Frente, a la izquierda', 'Frente, a la derecha', 'Atrás, a la izquierda', 'Atrás, a la derecha'].map((t, i) => `<div class="campo"><label for="e${i}">${t} (m)</label><input id="e${i}" type="number" inputmode="text" step="any" data-e="${i}" value="${S.esq[i]}"></div>`).join('')}<p class="nota">Mirando la casa desde el frente. Una esquina va en 0 y las demás dicen cuánto más arriba (+) o abajo (−) están.</p></div></details>`;
}
const LADO = { F: 'el frente', P: 'atrás', I: 'la izquierda', D: 'la derecha' };
function pareaHTML() {
  const l = pareos(), p = puesta(), t = tapadas(), hay = otras().some(o => Math.abs(separacion(p, o)) <= PAREO); return (varias() ? `<div class="botones">${otras().map(o => `<button class="boton" data-junto="${o.j}">Acercar a ${o.t}, a ${n1(S.ac)} m</button>`).join('')}</div>` : '') + (l.length ? `<div class="botones">${l.map((x, i) => dist(x.c, S.c!) < .05 && S.az == x.o.az ? '' : `<button class="boton" data-parea="${i}">Parear con ${x.o.t}, a su ${x.l > 0 ? 'derecha' : 'izquierda'}</button>`).join('')}</div>` : '') + (hay ? `<p class="nota">El muro entre casas pareadas va sin ventanas y es cortafuego: la resistencia se consulta en la Dirección de Obras. Al mover o girar una, las pareadas la siguen; para separarlas usa «Acercar».${t ? ` <b>Aquí ${t == 1 ? 'queda 1 ventana tapada' : `quedan ${t} ventanas tapadas`}.</b>` : ''}</p>` : '');
}
function casaHTML() {
  loteHTML();  $<HTMLButtonElement>('#busca').disabled = !S.malla || !S.listo; if (!pronto()) { $('#lugares').innerHTML = !S.listo || !S.malla ? falta : S.ops.length ? '' : `<p>No hay espacio para esta casa con esa distancia al deslinde${varias() ? ' y a las demás' : ''}.</p>`; $('#bajo').innerHTML = ''; return }
  $('#azt').textContent = `${ori(S.az)}, ${f(S.az, S.az % 1 ? 1 : 0)}°`; $<HTMLInputElement>('#az').value = String(S.az); { const i = $<HTMLInputElement>('#azn'); if (i != document.activeElement) i.value = String(S.az) }
  $('#lugares').innerHTML = mejores().map((o, i) => `<button class="opcion" data-op="${i}" aria-pressed="${dist(o.p, S.c!) < .5}"><i>${i + 1}</i><b>${n1(o.sol)} h de sol en invierno</b><span>Pendiente de ${f(o.pend * 100, 0)} %${o.alto < -.7 ? ', en un bajo: junta agua y frío' : o.alto > .7 ? ', en una loma' : ''}${o.acc === null ? '' : `, a ${fp(o.acc)} m del acceso`}</span></button>`).join('') + (S.ops.length ? '<p class="nota">Verde: mejor. Toca un número en el mapa o arrastra la casa. Pesan la pendiente (40 %), el sol de invierno (35 %), que no sea un bajo (15 %) y el acceso (10 %).</p>' : '');
  const h = horasSol(S.lat, invierno(S.lat), tapa), b = Math.min(...esquinas(S.c!, S.az, K.w, K.l).map(p => dentro(S.des, p) ? aBorde(S.des, p) : -1)), ver = S.casa.includes(':'), pasa = K.inclina && Q.desn <= 4 && !ver, ig = S.lote.filter((u, i) => i != S.act && u.casa == S.casa).length;
  $('#bajo').innerHTML = `<div class="grupo"><h3>${varias() ? `${nomN(S.act)}, en este lugar` : 'En este lugar'}</h3>${linea('Baja hacia ' + LADO[Q.baja], `${f(Q.desn)} m`)}${Q.otro > .05 ? linea('Y de costado', `${f(Q.otro)} m`) : ''}${linea('Al deslinde', b < 0 ? 'Se sale' : `${n1(b)} m`)}${otras().map(o => { const s = separacion(puesta(), o); return linea('A ' + o.t, s < -PAREO ? 'Se montan' : s <= PAREO ? 'Pareadas' : `${n1(s)} m`) }).join('')}${pareaHTML()}${muroHTML()}${linea('Sol directo en invierno', h.horas ? `${n1(h.horas)} h, de ${hora(h.desde)} a ${hora(h.hasta)}` : 'No llega')}<p class="nota">${S.medi == 'si' ? 'Pendiente según tus medidas.' : 'Pendiente según el mapa, que tiene un dato cada 30 m. Antes de cortar pilotes, mide las esquinas.'}</p>${pasa ? `<div class="botones"><button class="boton fuerte" data-a="pasa">Pasar la pendiente a la ${quees(S.act).toLowerCase()}</button></div>${Q.otro > .15 ? '<p class="nota">La calculadora inclina hacia un solo lado: los pilotes de costado ajústalos en terreno, o gira la casa.</p>' : ''}${ig ? '<p class="nota">Otra casa del terreno usa este mismo proyecto, que guarda una sola pendiente. Para que cada una tenga la suya, guárdala como versión en su calculadora y elígela aquí.</p>' : ''}` : S.casa == 'M' ? '' : ver ? '<p class="nota">Es una versión guardada: para pasarle la pendiente, ábrela en su calculadora y elige aquí el proyecto actual.</p>' : K.inclina ? '<p>Son más de 4 m: la calculadora no llega a tanto. Busca un lugar más plano.</p>' : '<p class="nota">La calculadora de esta casa supone suelo plano. Empareja el terreno o ajusta los apoyos a mano.</p>'}</div>`;
}
function pinta3() {
  if (!pronto() || visible() != 'sol') return; const s = sol(S.lat, DIA[S.mes], S.hora), da = s.alt > .5 && s.alt > tapa(s.az), xs = S.des.map(p => dist(p, S.c!)), I = instal(), ot = otras(), e = eqDe(), us = unis(), com = us.findIndex(u => u.c && !sinEq(u) && !u.suyo.includes('luz')), juegos = [{ e: S.eq, s: '', npan: !sinEq(S) && !S.suyo.includes('luz') ? I.D.npan : S.eq.pan && com >= 0 ? instal(com).D.npan : 1, cen: us.find((u, j) => u.c && !u.suyo.includes('toa') && (j == S.act || S.suyo.includes('toa')))?.c ?? S.c! }, ...us.flatMap((u, j) => u.c && Object.keys(u.pro).length ? [{ e: u.pro, s: ` ${j + 1}`, npan: u.pro.pan ? instal(j).D.npan : 1, cen: u.c }] : [])];
  dibuja($<HTMLCanvasElement>('#cerro'), { m: S.malla!, des: S.des, K, c: S.c!, az: S.az, q: Q, juegos, sol: da ? solCasa(s.v, S.az) : null, radio: zoom == 'cerca' ? Math.max(18, Math.hypot(K.w, K.l) * 2, ...[...DEH, 'cam' as Eq].map(k => e[k] ? Math.min(40, dist(e[k]!, S.c!) + 7) : 0), ...ot.map(o => { const r = dist(o.c, S.c!) + Math.hypot(o.w, o.l) / 2 + 2; return r < 45 ? r : 0 })) : Math.min(300, Math.max(...xs) + 10), lat: S.lat, torre: I.I.hv, rotor: I.I.dr, tam: TM, muro: alMuro(), t: nomN(S.act), otras: ot.map(o => ({ K: kDe(o.u), c: o.c, az: o.az, q: bajo(o.u), t: nomN(o.j) })) });
}
function planta(cw: number) {
  const s = sol(S.lat, DIA[S.mes], S.hora), da = s.alt > .5 && s.alt > tapa(s.az), v = solCasa(s.v, S.az), [x0, x1, y0, y1] = K.caja, W = x1 - x0, H = y1 - y0, e = Math.min((cw - 90) / W, 300 / H), X = (x: number) => 45 + (x - x0) * e, Y = (y: number) => 30 + (y1 - y) * e, w = W * e + 90, h = H * e + 60;
  const t = sombras().t, por = da ? K.vanos.map((o, i) => manchas(o, v, K.caja, t[i], K.tabs)) : [], man = por.flat(), da1 = por.map(q => q.length > 0), pol = (q: P[]) => q.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  return { n: da1.filter(x => x).length, svg: `<svg viewBox="0 0 ${w} ${h}" style="max-width:${w}px" role="img" aria-label="Planta de la casa con el sol que entra por las ventanas"><defs><clipPath id="pl">${K.redonda ? `<circle cx="${X((x0 + x1) / 2)}" cy="${Y((y0 + y1) / 2)}" r="${W * e / 2}"/>` : `<rect x="${X(x0)}" y="${Y(y1)}" width="${W * e}" height="${H * e}"/>`}</clipPath></defs>${K.redonda ? `<circle cx="${X((x0 + x1) / 2)}" cy="${Y((y0 + y1) / 2)}" r="${W * e / 2}" fill="#eceef5" stroke="#25294a" stroke-width="4"/>` : `<rect x="${X(x0)}" y="${Y(y1)}" width="${W * e}" height="${H * e}" fill="#eceef5" stroke="#25294a" stroke-width="4"/>`}<g clip-path="url(#pl)">${man.map(q => `<polygon points="${pol(q)}" fill="#f5cb7b" stroke="#f5cb7b" stroke-width=".6"/>`).join('')}${(K.tabs ?? []).map(({ a, b }) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="#25294a" stroke-width="3"/>`).join('')}</g>${K.vanos.map((o, i) => { const t = [-o.n[1], o.n[0]], a = [o.x - t[0] * o.w / 2, o.y - t[1] * o.w / 2], b = [o.x + t[0] * o.w / 2, o.y + t[1] * o.w / 2], on = da1[i]; return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${on ? '#c98a1b' : '#6fa9c4'}" stroke-width="7"/>` }).join('')}<text x="${w / 2}" y="${h - 8}" text-anchor="middle" font-size="13" fill="#5b607c">Frente, al ${ori(S.az)}</text><text x="${w / 2}" y="18" text-anchor="middle" font-size="13" fill="#5b607c">Atrás</text></svg>` };
}
let anual: { id: string; h: number[]; e: number[] } | null = null;
function meses() { const id = JSON.stringify([S.c, S.az, S.arb, S.casa, S.man, S.malla?.x0, otras().map(o => [o.c, o.w, o.l, o.alto])]); if (anual?.id != id) anual = { id, h: DIA.map(d => horasSol(S.lat, d, tapa).horas), e: DIA.map(d => entra(K.sup, S.lat, d, S.az, tapa, .75, sombras().luz)) }; return anual }
const barras = (v: number[], d: number, tit: string) => { const mx = Math.max(...v, .01); return `<svg class="barras" viewBox="0 0 336 130" role="img" aria-label="${tit}">${v.map((x, i) => `<g data-mes="${i}" class="${i == S.mes ? 'on' : ''}"><rect x="${i * 28 + 3}" y="${110 - 88 * x / mx}" width="22" height="${88 * x / mx}" rx="2"/><text x="${i * 28 + 14}" y="125">${MES[i].slice(0, 3)}</text><text class="v" x="${i * 28 + 14}" y="${105 - 88 * x / mx}">${f(x, d)}</text></g>`).join('')}</svg>` };
function solHTML(todo = true) {
  if (todo) loteHTML();  if (!pronto()) { $('#solc').innerHTML = falta; $('#ahora').textContent = ''; return } pinta3(); const s = sol(S.lat, DIA[S.mes], S.hora), sale = s.alt > .5, da = sale && s.alt > tapa(s.az); $('#mest').textContent = MES[S.mes]; $('#horat').textContent = hora(S.hora); $<HTMLInputElement>('#mes').value = String(S.mes); $<HTMLInputElement>('#hora').value = String(S.hora);
  const p = planta(Math.min(440, $('#solc').clientWidth || 330)); $('#ahora').textContent = da ? `Sol al ${ori(s.az)}, a ${f(s.alt, 0)}° de altura. ${p.n ? `Entra por ${p.n} ${p.n == 1 ? 'ventana' : 'ventanas'}.` : 'No entra directo por ninguna ventana.'}` : sale ? `El sol está al ${ori(s.az)}, pero lo tapa ${['el cerro', ...(S.arb > 1.5 ? ['los árboles'] : []), ...(varias() ? ['otra casa'] : [])].join(' o ')}.` : 'Es de noche.';
  if (!todo && $('#plantac')) { $('#plantac').innerHTML = p.svg; return } const h = horasSol(S.lat, DIA[S.mes], tapa), a = meses();
  $('#solc').innerHTML = `<div class="graf"><h3>Cómo entra la luz</h3><div class="ley"><span><i style="background:#f5cb7b;height:10px"></i>Sol en el piso</span><span><i style="background:#6fa9c4;height:6px"></i>Ventana en sombra</span></div><div id="plantac">${p.svg}</div><p class="nota">${K.real ? 'Descuenta la sombra de aleros, techos y tabiques, con las puertas interiores cerradas. No cuenta árboles dentro del terreno.' : `No cuenta aleros ni árboles dentro del terreno${K.tabs ? '' : ', ni tabiques'}.`}${'RTBPKGA'.includes(S.casa[0]) ? '' : ' En esta casa las ventanas van al centro de cada lado.'}</p></div>
  <div class="graf"><h3>Horas de sol sobre la casa</h3>${barras(a.h, 1, 'Horas de sol directo por mes')}<p class="nota">${MES[S.mes]}: ${h.horas ? `de ${hora(h.desde)} a ${hora(h.hasta)}` : 'sin sol directo'}. Días despejados, con los cerros de alrededor${varias() ? ' y la sombra de las otras casas' : ''}.</p></div>
  <div class="graf"><h3>Calor del sol por las ventanas</h3>${barras(a.e, 0, 'Energía por las ventanas por mes, en kWh al día')}<p class="nota">kWh al día con cielo despejado y vidrio doble${K.real ? ', con la sombra de los aleros' : ''}.</p></div><p class="nota">Hora solar: a las 12 el sol está en lo más alto. En el reloj de Chile continental son cerca de las 13:00 en invierno y las 14:00 en verano.</p>`;
}
const notaEq = (k: Eq, p: P) => { const dz = altura(S.malla!, p) - altura(S.malla!, S.c!); return `a ${fp(dist(p, S.c!))} m de ${esta()}, ${Math.abs(dz) < .5 ? 'al mismo nivel' : `${n1(Math.abs(dz))} m más ${dz > 0 ? 'arriba' : 'abajo'}`}` };
/** Sol de invierno sobre los paneles en el suelo y en cada agua del techo. */
function rinde() { const n = invierno(S.lat), opt = radiacion(S.lat, n, alSol(S.lat), inclinacion(S.lat)).E, p = eqDe().pan, suelo = p ? radiacion(S.lat, n, alSol(S.lat), inclinacion(S.lat), conCasas(horizonte(S.malla!, S.lejos, S.des, p, S.arb), S.malla!, p, [puesta(), ...otras()])).E / opt : null, t = K.sup.filter(s => s.area > 4 && s.inc < 70 && s.t == 'techo').map(s => radiacion(S.lat, n, S.az + s.az, s.inc, tapa).E / opt); return { suelo, techo: t.length ? Math.max(...t) : null } }
function equiposHTML() {
  loteHTML(); if (!pronto()) { $('#feq').innerHTML = falta; $('#avisos').innerHTML = ''; return } if (sinEq(S)) { $('#feq').innerHTML = '<p>La bodega no lleva equipos propios. Elige arriba una casa para ver los suyos y los comunes.</p>'; $('#avisos').innerHTML = ''; return } const { I, D } = instal(), r = rinde(), auto: Eq[] = AUTO, e = eqDe(), de = (g: string, t: string) => varias() ? `<select data-due="${g}" aria-label="${t}: de quién">${opciones([['', 'Común a las casas'], ['1', `Solo de ${casaN(S.act)}`]], S.suyo.includes(g) ? '1' : '')}</select>` : '', fila = ([k, , t]: [Eq, string, string]) => `<div class="eqf"><b>${t}<small>${e[k] ? notaEq(k, e[k]!) : 'Sin poner'}${TM[k] ? ` · ${n1(TM[k]![0])} × ${n1(TM[k]![1])} m` : ''}</small></b><button class="boton" data-pon="${k}">${auto.includes(k) ? 'Ubicar' : e[k] ? 'Al centro' : 'Poner'}</button>${e[k] ? `<button class="boton" data-saca="${k}" aria-label="Quitar ${t}">×</button>` : '<span></span>'}${varias() && k != 'acc' && !LUZ.includes(k) ? `<div class="due">De quién ${de(k, t)}</div>` : ''}</div>`, puestos = (g: Eq[]) => EQS.filter(x => g.includes(x[0])).map(fila).join('');
  $('#feq').innerHTML = `<div class="botones"><button class="boton fuerte" data-a="ubica">Ubicar paneles, generador y fosa</button></div><div class="grupo">${puestos(['acc', 'poz', 'fos'])}</div><h3>Electricidad</h3><div class="grupo">${varias() ? `<div class="eqf"><div class="due">De quién ${de('luz', 'Electricidad')}</div></div><p class="nota">Es un solo sistema: se comparte o se aparta completo.</p>` : ''}${puestos(LUZ)}</div><h3>Huerta y animales</h3><div class="botones"><button class="boton fuerte" data-a="ubicah">Ubicar huerta, gallinero y lo demás</button></div><div class="grupo">${puestos(DEH)}<p class="nota">Las medidas salen de <a href="./huerta.html">Huerta, lluvia y gallinero</a>.</p></div>${(q => q.length ? `<h3>Calefacción</h3><div class="grupo">${puestos(q)}<p class="nota">Las medidas salen de <a href="./calefaccion.html">Calefacción</a>. Lo que va en el muro del sol se ve solo en el dibujo.</p></div>` : '')(DEC.filter(k => e[k] || medida(lee('calor')?.tam?.[k])))}`
    + `<div class="grupo"><h3>Paneles solares<span>${D.npan} de 550 W</span></h3>${r.suelo === null ? '' : linea('En el suelo, donde están', `${f(r.suelo * 100, 0)} % del sol posible`)}${r.techo === null ? '' : linea('En el mejor lado del techo', `${f(r.techo * 100, 0)} %`)}${linea('Mirando al ' + (S.lat < 0 ? 'norte' : 'sur'), `inclinados ${f(inclinacion(S.lat), 0)}°`)}<p class="nota">${r.techo !== null && r.suelo !== null ? r.techo >= r.suelo - .05 ? 'El techo rinde parecido: ahorras estructura y cable.' : 'Conviene el suelo. Así también se limpian y se ajustan más fácil.' : 'Compara el sol del día más corto del año.'} La cantidad sale de los equipos que anotaste en Agua, luz y estufa${varias() ? S.suyo.includes('luz') ? `, solo de ${casaN(S.act)}` : `, sumando ${socias('luz', S.act).length + 1} casas` : ''}.</p></div>`;
  $('#avisos').innerHTML = revision(I.hv).sort((a, b) => +a.ok - +b.ok).map(x => `<li class="${x.ok ? 'bien' : ''}"><b>${x.ok ? 'Bien: ' : 'Revisar: '}</b>${x.t}</li>`).join('');
}
const revision = (hv: number) => { const ot = otras(); return revisa(S.des, S.malla!, puesta(), S.eq, { retiro: S.retiro, torre: hv, t: esta(), otras: ot, sep: S.sep, pro: [S, ...ot.map(o => o.u)].map(u => sinEq(u) ? { suyo: [...GRU], pro: {} } : u) }) };
/** Distancias que salen del mapa para Agua, luz y estufa, y lo que esta casa comparte. Lo compartido se compra en la de número menor. */
function paraInstal(j = S.act) {
  const us = unis(), e = eqDe(j), c = us[j].c!, m = S.malla!, d = (p: P) => lejosM(p, c), o: Partial<Est> & Record<string, unknown> = {}, propia = !!(e.pan || e.eol || e.tur || e.gen) && !e.emp;
  o.src = propia ? 'solar' : 'red'; if (propia) Object.assign(o, { fsol: e.pan ? 'si' : 'no', feol: e.eol ? 'si' : 'no', fhid: e.tom && e.tur ? 'si' : 'no', fgen: e.gen ? 'si' : 'no', lemp: 5 }); if (e.emp) o.lemp = d(e.emp); if (e.eol) o.leo = d(e.eol); if (e.tur) o.lch = d(e.tur); if (e.tom && e.tur) { o.hh = Math.max(1, +(altura(m, e.tom) - altura(m, e.tur)).toFixed(1)); o.lh = Math.round(Math.hypot(dist(e.tom, e.tur), o.hh as number) * 1.1) } if (e.fos) o.lfosa = d(e.fos);  if (e.fos && hayEq('poz')) o.pozo = Math.round(Math.min(...todosEq().filter(x => x.k == 'poz').map(x => dist(e.fos!, x.p))));
  { const f = e.fos ? socias('fos', j) : [], l = propia ? socias('luz', j) : [], p = paga(j, l); Object.assign(o, { pmas: f.reduce((s, i) => s + baseDe(us[i]).pers, 0), cfos: paga(j, f) == j ? 'si' : 'no', cene: p == j ? 'si' : 'no', wmas: 0, dmas: 0, ...(l.length ? ajeno(j) : {}) }); const { ab, lext, ...a } = agua(j); Object.assign(o, a, e.poz ? { ab, lext } : {}); if (p != j) o.lemp = Math.max(5, d(us[p].c!)) }
  return o;
}
function planoHTML() {
  const us = unis(), n = S.des.length, [a, b] = S.coor == 'geo' ? ['Latitud', 'Longitud'] : ['Este', 'Norte']; return `<div class="graf plano"><h3>Plano de ubicación</h3>${planoSVG({ des: S.des, casas: us.flatMap((u, i) => { if (!u.c) return []; const k = kDe(u); return [{ n: varias() ? String(i + 1) : quees(i), p: k.redonda ? Array.from({ length: 36 }, (_, j): P => [u.c![0] + k.w / 2 * Math.cos(j * Math.PI / 18), u.c![1] + k.w / 2 * Math.sin(j * Math.PI / 18)]) : esquinas(u.c, u.az, k.w, k.l) }] }), eq: todosEq().map(({ k, p }) => ({ p, n: EQS.find(x => x[0] == k)![1] })), cotas: M.cotas() })}<table class="cuadro"><thead><tr><th>Punto</th><th>${a}</th><th>${b}</th></tr></thead><tbody>${S.des.map((p, i) => `<tr><td>${i + 1}</td>${M.coords(p).map(x => `<td>${x.replace('.', ',')}</td>`).join('')}</tr>`).join('')}${us.flatMap((u, i) => u.c && !kDe(u).redonda ? esquinas(u.c, u.az, kDe(u).w, kDe(u).l).map((p, j) => `<tr><td>${varias() ? nomN(i) : quees(i)}, ${['frente izq.', 'frente der.', 'atrás der.', 'atrás izq.'][j]}</td>${M.coords(p).map(x => `<td>${x.replace('.', ',')}</td>`).join('')}</tr>`) : []).join('')}</tbody></table><p class="nota">${S.coor == 'geo' ? 'Grados' : `UTM, huso ${husoDe(S.lon)} ${S.lat < 0 ? 'sur' : 'norte'}, en metros`}, WGS84. Medidas en metros. ${n} esquinas, ${f(area(S.des), 1)} m². No reemplaza el plano de un topógrafo.</p></div>`;
}
function finalHTML() {
  if (!pronto()) { $('#finalc').innerHTML = falta; return } const r = revision(torre()).filter(x => !x.ok), ficha = (u: Uni, i: number) => { const [la, lo] = aMapa(S, u.c!), t = tapaDe(u, i), h = [5, 11].map(m => horasSol(S.lat, DIA[m], t).horas), q = bajo(u); return `<div class="grupo"><h3>${varias() ? `${i + 1}. ` : ''}${esc(kDe(u).n)}</h3>${varias() ? linea('Tipo', esc(kDe(u).tipo)) : linea('Terreno', `${fp(area(S.des))} m²`)}${linea('Lugar de la casa', `${la.toFixed(5)}, ${lo.toFixed(5)}`)}${linea('Frente', `al ${ori(u.az)}, ${u.az}°`)}${linea(`Baja hacia ${LADO[q.baja]}`, `${f(q.desn)} m`)}${linea('Sol en junio y en diciembre', `${n1(h[0])} y ${n1(h[1])} h`)}</div>` }, N: [string, string][] = [['lemp', 'Cable hasta el empalme'], ['lext', 'Tubería desde el pozo'], ['lfosa', 'Tubería hasta la fosa'], ['pozo', 'Entre la fosa y el pozo'], ['leo', 'Cable de la turbina de viento'], ['lh', 'Tubería de la turbina de agua'], ['lch', 'Cable de la turbina de agua'], ['hh', 'Desnivel para la turbina']];
  const distancias = (j: number) => { const o = paraInstal(j), e = eqDe(j); return `<div class="grupo"><h3>Distancias${varias() ? ` desde ${casaN(j)}` : ''}</h3>${N.filter(([k]) => o[k] !== undefined && !(k == 'lemp' && !e.emp && o.cene != 'no')).map(([k, t]) => linea(k == 'lemp' && !e.emp ? 'Cable hasta la casa que tiene los equipos' : t, `${f(o[k] as number, k == 'hh' ? 1 : 0)} m`)).join('') || '<p>Pon los equipos en el mapa para medirlas.</p>'}${(o.pmas as number) > 0 ? linea('Personas que usan la fosa', String(baseDe(unis()[j]).pers + (o.pmas as number))) : ''}${(o.amas as number) > 0 ? linea('Agua al día para todas', `${fp(calc({ ...baseDe(unis()[j]), ...agua(j) }, unis()[j]).QdT)} L`) : ''}</div>` };
  const T = terreno(), suyo = T ? `<div class="grupo"><h3>Cómo es el terreno</h3><p>${describe(T)}. ${ACC[T.acc]}.</p>${T.arboles != 'no' && T.alto ? linea('Alto de los árboles', `${f(T.alto, T.alto % 1 ? 1 : 0)} m`) : ''}${linea('Suelo', SUELOS[T.suelo as keyof typeof SUELOS].n)}${T.otras ? `<p class="otras">${esc(T.otras)}</p>` : ''}</div>` : '';
  $('#finalc').innerHTML = `${varias() ? `<div class="grupo"><h3>${S.lote.length} ${unis().some(esBod) ? 'construcciones' : 'casas'}</h3>${linea('Terreno', `${fp(area(S.des))} m²`)}</div>` : ''}${S.lote.map((u, i) => { const x = i == S.act ? S : u; return x.c ? ficha(x, i) : '' }).join('')}
  ${suyo}${planoHTML()}${S.lote.map((_, j) => unis()[j].c && !sinEq(unis()[j]) ? distancias(j) : '').join('')}
  <div class="grupo"><h3>Orden para montar</h3><ol>${[`Estaca las esquinas de ${varias() ? 'cada' : 'la'} casa y mide su altura con manguera de nivel.`, hayEq('acc') ? 'Arregla el acceso para que entre el camión.' : '', hayEq('poz') ? 'Haz el pozo y prueba el agua.' : '', hayEq('fos') ? 'Excava la fosa y los drenes mientras hay máquina en el terreno.' : '', hayEq('emp', 'pan', 'gen', 'eol', 'tur') ? 'Abre las zanjas de cables y tuberías antes de cerrar la fundación.' : '', varias() ? 'Construye la fundación y las casas, de a una.' : 'Construye la fundación y la casa.', hayEq('tur') ? 'Tiende la tubería desde la toma, llénala y prueba la presión antes de conectar la turbina.' : '', hayEq('pan') ? `Monta los paneles mirando al ${S.lat < 0 ? 'norte' : 'sur'}, con ${f(inclinacion(S.lat), 0)}° de inclinación.` : '', hayEq('est') ? 'Pon el estanque junto con las canaletas de la casa, sobre ripio compactado.' : '', hayEq('hue', 'inv') ? 'Cerca la huerta y prepara los bancales en otoño, para sembrar en primavera.' : '', hayEq('gal') ? 'Termina el gallinero antes de traer las gallinas.' : '', hayEq('eol') ? 'Hormigona la base y los anclajes de la torre, espera 28 días y levántala abatida, sin viento.' : '', hayEq('gen') ? 'Pon el generador sobre una base firme, techado y abierto a los lados.' : '', hayEq('pan', 'gen', 'eol', 'tur') ? 'Conecta baterías, inversor y tablero al final, con un instalador autorizado por la SEC.' : ''].filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ol></div>
  ${r.length ? `<ul class="avisos">${r.map(x => `<li><b>Revisar: </b>${x.t}</li>`).join('')}</ul>` : ''}<div class="botones"><button class="boton fuerte" data-a="pasatodo">Pasar todo a mis calculadoras</button><button class="boton" data-a="imprime">Imprimir o guardar en PDF</button></div><p class="nota">Cambia la pendiente de ${esta()}${K.inclina ? '' : ' (si su calculadora la acepta)'}, la orientación en Clima y confort, y las distancias y fuentes en Agua, luz y estufa${varias() ? ', de todas las casas. Lo compartido se calcula para todas las que lo usan y se compra en la de número menor' : ''}.</p>${repetidas() ? '<p class="nota">Hay casas con el mismo proyecto: en Agua, luz y estufa queda una sola de ellas. Guárdalas como versiones para que cada una tenga lo suyo.</p>' : ''}`;
}
function pasaCasa() { if (S.casa.includes(':') || !K.inclina || Q.desn > 4) return false; const k = CLAVE[S.casa], g = lee(k); if (!g?.S) return false; return graba(k, { ...g, S: { ...g.S, desn: Q.desn < .05 ? 0 : +Q.desn.toFixed(2), bajaA: Q.baja } }) }
const repetidas = () => new Set(S.lote.map(u => u.casa)).size < S.lote.length;
/** Agua, luz y estufa de cada casa puesta: arriba la elegida y las demás en `por`. */
function instalTodas(i: any) {
  const { por, ...arriba } = i ?? {}, us = unis(), r: Record<string, any> = { ...(por ?? {}), ...(i?.casa ? { [i.casa]: arriba } : {}) };
  for (const j of [...us.keys()].filter(j => j != S.act).concat(S.act)) { const u = us[j]; if (!u.c || esBod(u)) continue; const mio = instalDe(u.casa, i), g = { man: [8, 6, 2.5], ...(mio ?? arriba), ...baseDe(u), casa: u.casa } as any; if (u.casa == 'M') g.man = u.man; if (!mio) { ajusta(g, kDe(u)); estufa(g, obraDe(u.casa, kDe(u))); if (!fuenteDe(u.casa)) { g.est = 'no'; g.est0 = true } } delete g.por; r[u.casa] = { ...g, ...paraInstal(j) } }
  const p = esBod(S) ? us.find(u => u.c && !esBod(u))?.casa : S.casa; if (!p) return i; const { [p]: mia, ...resto } = r; return { ...mia, por: resto };
}
function pasaTodo() { const c = lee('confort'), i = lee('instal'); pasaCasa(); const kk = guardadas()[S.casa]; if (c?.el && !esBod(S)) graba('confort', { ...(kk ? cambiaConf(c, S.casa, kk) : c), frente: S.az }); if (!esBod(S)) { ponActual(S.casa); ponHogar(S.casa, { frente: S.az }) } const it = instalTodas(i); if (it) graba('instal', it); toast('Datos pasados a tus calculadoras') }

function render() {
  cuenta(); if (pronto()) zona.pendiente(cae(), S.medi == 'si' ? 'medida' : 'casa'); const v = visible(); if (v == 'medidas') { terrenoHTML(); cercoHTML() } if (v == 'casa') casaHTML(); if (v == 'sol') solHTML(); if (v == 'equipos') equiposHTML(); if (v == 'final') finalHTML(); pintaDes(); pintaOps(); pintaCasa(); pintaEq(); M.pinta(); guarda();
}
function ve(t: string) { para(); M.sale(); $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); const h = $(`#${t} [data-mapa]`), cm = $('#cajamapa'); if (h) h.append(cm); else if (t == 'medidas') $('#medidas').prepend(cm); if (t == 'casa') formCasa(); render(); scrollTo(0, 0); if (cm.offsetParent) encuadra() }

/* ========== EVENTOS ========== */
let reloj = 0; const para = () => { clearInterval(reloj); reloj = 0; $('#anda').textContent = 'Ver el día' };
document.addEventListener('click', e => {
  const g = (e.target as Element).closest<SVGElement>('[data-mes]'); if (g) { S.mes = +g.dataset.mes!; solHTML(); guarda(); return } const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset;
  if (d.t) ve(d.t); else if (b.id == 'atras' || b.id == 'adelante') vuelve(b.id == 'atras'); else if (d.casa) activa(+d.casa); else if (d.fuera) saca(+d.fuera); else if (d.a == 'agrega') agrega(); else if (d.junto) arrima(+d.junto); else if (d.muro) muroUno(d.muro as Cos, !!d.une); else if (d.parea) { const x = pareos()[+d.parea]; if (x) { pega(x); render(); toast(`Pareada con ${x.o.t}`) } } else if (d.capa) { for (const k in CAPA) CAPA[k].remove(); CAPA[capa = d.capa].addTo(mapa); $$('[data-capa]').forEach(x => x.setAttribute('aria-pressed', String(x == b))); rotula() } else if (b.id == 'nombres') { conNom = !conNom; rotula() } else if (d.va) va(+d.va); else if (b.id == 'centra') encuadra();
  else if (d.z) { zoom = d.z; $$('[data-z]').forEach(x => x.setAttribute('aria-pressed', String(x == b))); pinta3() } else if (b.id == 'anda') { if (reloj) { para(); return } if (!pronto()) return; b.textContent = 'Parar'; const h = horasSol(S.lat, DIA[S.mes], () => 0); S.hora = Math.floor(h.desde * 4) / 4; reloj = window.setInterval(() => { S.hora += .25; if (S.hora > h.hasta) { S.hora = 12; para() } solHTML(false) }, 180) }
  else if (b.id == 'gps') navigator.geolocation?.getCurrentPosition(p => { mapa.setView([p.coords.latitude, p.coords.longitude], 18); aqui(p.coords.latitude, p.coords.longitude) }, () => toast('No se pudo leer el GPS'), { enableHighAccuracy: true, timeout: 15000 });
  else if (b.id == 'busca') { cuenta(); const o = mejorLugar(); if (!o.length) { if (grupo().length) toast('No hay otro lugar donde quepan juntas'); else S.c = null; render() } else elige(o[0]) } else if (d.op) elige(mejores()[+d.op])
  else if (d.pon) { const k = d.pon as Eq, q = AUTO.includes(k) ? pone(k) : ponCentro(k); if (q) { donde(k)[k] = q; render(); toast(AUTO.includes(k) ? 'Puesto. Puedes arrastrarlo' : 'Arrástralo hasta su lugar') } else toast(k == 'eol' ? 'No cabe: la torre caería sobre la casa o el vecino' : 'No encontré un lugar que cumpla') }
  else if (d.saca) { delete donde(d.saca as Eq)[d.saca as Eq]; render() }
  else if (d.a == 'cierra') { S.listo = true; S.malla = null; alturas() } else if (d.a == 'quita') { S.des.pop(); S.cotas = renumera(S.cotas, 'd', S.des.length, -1); render() } else if (d.a == 'abre') { S.listo = false; render() } else if (d.a == 'alturas') alturas(); else if (d.a == 'sigue') ve('casa');
  else if (d.a == 'borra') { if (d.ok) { S = { ...S, cotas: [], fijo: false, des: [], listo: false, malla: null, c: null, eq: {}, suyo: [], pro: {}, ops: [], lote: [], act: 0 }; render() } else { d.ok = '1'; b.textContent = 'Toca otra vez para borrar' } }
  else if (d.a == 'alsol' && pronto()) { juntoCon(orienta); render() } else if (d.a == 'cuarto') { juntoCon(() => { S.az = (S.az + 90) % 360 }); render() }
  else if (d.a == 'ubica' || d.a == 'ubicah') { const no: string[] = []; for (const k of (d.a == 'ubicah' ? ['est', 'hue', 'inv', 'gal', 'com', 'len'] : ['pan', 'gen', 'fos']) as Eq[]) { const q = pone(k); if (q) donde(k)[k] = q; else no.push(k) } render(); toast(no.length ? 'Alguno no cabe con esas distancias' : 'Listos. Puedes arrastrarlos') }
  else if (d.a == 'pasa') toast(pasaCasa() ? 'Pendiente pasada a la casa' : 'Guarda primero la casa en su calculadora'); else if (d.a == 'pasatodo') pasaTodo(); else if (d.a == 'imprime') print();
});
const ponCentro = (k: Eq): P => { const c = mapa.getCenter(), p = xy(c); return todosEq().some(x => x.p != donde(k)[k] && dist(x.p, p) < 2) ? [p[0] + 6, p[1] - 6] : p };
document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (t.id == 'mes') { S.mes = +t.value; solHTML(); guarda() } else if (t.id == 'hora') { para(); S.hora = +t.value; solHTML(false); guarda() } else if (t.id == 'azn') { const v = num(t.value, [0, 359.99]); if (v !== null) { juntoCon(() => { S.az = v }); render() } } else if (t.id == 'az') { girando = true; juntoCon(() => { S.az = +t.value }); render(); girando = false }
  else if (d.c) { const v = num(t.value, d.c == 'hcer' ? [.5, 3] : [0, 12]); if (v !== null) { S[d.c as 'hcer'] = v; cercoHTML(); guarda() } }
  else if (d.n) { const v = num(t.value, [d.n == 'ac' ? .1 : 0, 50]); if (v !== null) { (S as any)[d.n] = v; if (d.n != 'ac') S.ops = []; render() } } else if (d.m) { const v = num(t.value, [2, 30]); if (v !== null) { S.man[+d.m] = v; olvida(); K = kDe(S); S.ops = []; render() } } else if (d.e) { const v = num(t.value, [-10, 10]); if (v !== null) { S.esq[+d.e] = v; render() } }
});
document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (d.s == 'casa') { S.casa = t.value; K = kDe(S); S.ops = []; formCasa(); render() } else if (d.s == 'medi') { S.medi = t.value; render() } else if (d.due) { const g = d.due; dueno(g, !!t.value); $<HTMLSelectElement>(`[data-due=${g}]`)?.focus() }
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 'z' && !(e.target as Element).closest('input:not([type=range]),textarea')) { e.preventDefault(); vuelve(!e.shiftKey) } });
girable($<HTMLCanvasElement>('#cerro'), camara, 1.3, pinta3); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { if (visible() == 'sol') solHTML(); else mapa.invalidateSize() }, 120) });
if (!S.des.length) { const t = terreno(); if (t?.lon != null) mapa.setView([t.lat, t.lon], 14); else if (t?.lat) mapa.setView([t.lat, t.lat < -17 && t.lat > -56 ? -72.3 : S.lon], 9) }
zona.arranca(() => S.des.length > 0, (la, lo) => mapa.setView([la, lo], 13), () => { S.ops = []; if (marcado && !pronto() && terreno()?.pend == null) fijaP(); render() });
// un deslinde de antes, sin su punto ni su clima
if (S.arb && !terreno()) ponTerreno({ arboles: 'borde', alto: S.arb }); if (S.listo && terreno()?.lon == null) zona.fija(S.lat, S.lon); $<HTMLInputElement>('#hcer').value = String(S.hcer); $<HTMLInputElement>('#pcer').value = String(S.pcer); formCasa(); render(); if (S.des.length) encuadra(); if (S.listo && !S.malla) alturas(); if (location.hash == '#casa' && S.listo) ve('casa');
