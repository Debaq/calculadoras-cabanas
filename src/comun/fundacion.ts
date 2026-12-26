/** Materiales de concreto y de pilotes, comunes a las casas con pilotes de madera, vaciados, prefabricados o dados. */
import type { Lateral } from './lateral';
import type { Pilote } from './suelo';
import { f, fp } from './util';
export type Agrega = (id: string, nom: string, c: number, u: string, det?: string) => void;
export const TIPOS: [string, string][] = [['madera', 'Madera impregnada en concreto'], ['concreto', 'Concreto vaciado en obra (tubo relleno)'], ['prefab', 'Concreto prefabricado sobre base'], ['dado', 'Dado prefabricado superficial']];
const cm = (x: number) => f(x * 100, 0);
/** v: m³ con pérdidas. */
export function matConcreto(a: Agrega, tipo: string, v: number, d: string) {
  if (tipo == 'listo') return a('conc', 'Concreto premezclado', v, 'm³', d);
  a('cem', 'Cemento en sacos de 25 kg', v * 300 / 25, 'sacos', `${d}. Para ${f(v, 1)} m³ de concreto, a 300 kg por m³`); a('are', 'Arena', v * .5, 'm³'); a('gra', 'Grava', v * .8, 'm³');
}
export function matPilotes(a: Agrega, S: { tipoPil: string; conc: string; hPil?: number }, Pz: Pilote, n: number, k: number, lat: Lateral, alt?: { h: number; n: number }[]) {
  // en pendiente cada apoyo tiene su largo: se agrupan de a 10 cm
  const lar = alt ? [...alt.reduce((m, x) => { const l = Math.ceil((x.h - S.hPil! + 1e-6) * 10) / 10; return m.set(l, (m.get(l) ?? 0) + x.n) }, new Map<number, number>())].sort((a, b) => a[0] - b[0]) : null, ran = (base: number) => lar && lar.length > 1 ? `de ${f(base + lar[0][0])} a ${f(base + lar[lar.length - 1][0])} m, según la lámina de fundación` : '';
  const conc = (d: string) => matConcreto(a, S.conc, n * Pz.vConc * k, d);
  if(S.tipoPil=='madera'){const nm=`Pilote de madera impregnada, Ø ${cm(Pz.d)} cm`;if(lar&&lar.length>1)lar.forEach(([x,c])=>a(`pil-${f(Pz.largo+x,1)}`,`${nm}, de ${f(Pz.largo+x,1)} m`,c,'un','En pendiente cada fila tiene su largo'));else a('pil',nm,n,'un',`Largo mínimo ${f(Pz.largo)} m cada uno`);conc(`Relleno de hoyos de ${cm(Pz.B)} cm de diámetro`)}
  else if(S.tipoPil=='concreto'){
    conc(`Pilotes de Ø ${cm(Pz.d)} cm con base de ${cm(Pz.B)} × ${cm(Pz.B)} × ${cm(Pz.t)} cm`);a('mold',`Tubo de molde Ø ${cm(Pz.d)} cm`,n*Pz.largo*1.05,'m',ran(Pz.largo)||`${f(Pz.largo)} m por pilote`);
    a('fe10','Barra de acero 10 mm',n*(4*(Pz.largo+Pz.t+.3)+6*Pz.B)*1.1,'m','4 barras por pilote y parrilla en la base');a('fe6','Barra de acero 6 mm para estribos',n*Math.ceil(Pz.largo/.2)*(Math.PI*Math.max(.08,Pz.d-.1)+.12)*1.1,'m','Estribos cada 20 cm');
  }else if(S.tipoPil=='prefab'){a('ppre',`Pilote prefabricado de concreto de ${cm(Pz.d)} × ${cm(Pz.d)} cm`,n,'un',`Largo ${ran(Pz.largo)||f(Pz.largo)+' m'}, cerca de ${fp(Math.round(Pz.kgPieza))} kg cada uno`);conc(`Bases de ${cm(Pz.B)} × ${cm(Pz.B)} × ${cm(Pz.t)} cm`);a('fe10','Barra de acero 10 mm',n*6*Pz.B*1.1,'m','Parrilla en cada base')}
  else{a('dado',`Dado prefabricado de concreto, base de ${cm(Pz.B)} × ${cm(Pz.B)} cm`,n,'un',`40 cm de alto, cerca de ${fp(Math.round(Pz.kgPieza))} kg cada uno`);a('grac','Grava compactada bajo los dados',n*Math.pow(Pz.B+.2,2)*.1*k,'m³','Capa de 10 cm');if((Pz.post??0)>.05)a('post','Poste de madera impregnada de 9 × 9 cm',n*(Pz.post??0)*k,'m',ran(Pz.post??0)||`${f((Pz.post??0))} m por dado`)}
  a('anc','Anclaje metálico de viga a pilote',n,'un','Debe resistir el levantamiento por viento y sismo');if(lat.tens)a('tens','Tensor de acero de 12 mm con tensor de ajuste y placas',lat.tens,'un',`Cerca de ${f(lat.largoT+.1)} m cada uno, en cruz entre pilotes`);
}
