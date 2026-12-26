/** Maderas y perfiles de acero, comunes a la casa en A y a las cabañas rectangulares. */
import { rectangulo } from './viga';
export const STD: Record<string, { n: string; b: number; h: Record<string, number> }> = {
  cl:{n:'Chile, cepillada seca',b:41,h:{'2x4':90,'2x6':138,'2x8':185,'2x10':230}},
  na:{n:'Norteamérica',b:38,h:{'2x4':89,'2x6':140,'2x8':184,'2x10':235}},
  eu:{n:'Europa',b:45,h:{'2x4':95,'2x6':145,'2x8':195,'2x10':220}}
};
export const SECS=['2x4','2x6','2x8','2x10'];
// Perfiles galvanizados: h en mm, Ix en cm4, Mx admisible en kgf·cm (manual de diseño del fabricante), kg/m
export const ACERO: Record<string, { n: string; h: number; ala: number; kg: number; I: number; Mx: number; u?: number }> = {
  A4:{n:'2x4x0,85',h:90,ala:38,kg:1.23,I:20.2,Mx:7107},A6a:{n:'2x6x0,85',h:150,ala:40,kg:1.64,I:68.8,Mx:13564},A6b:{n:'2x6x1,0',h:150,ala:40,kg:1.94,I:80.3,Mx:16969},
  A6c:{n:'2x6x1,6',h:150,ala:40,kg:3.06,I:124,Mx:28005},A8:{n:'2x8x1,6',h:200,ala:40,kg:3.67,I:250,Mx:42176},A10:{n:'2x10x1,6',h:250,ala:40,kg:4.64,I:495,Mx:66392},
  U4:{n:'2x4x0,85',u:1,h:92,ala:30,kg:1,I:0,Mx:0},U6:{n:'2x6x1,0',u:1,h:153,ala:30,kg:1.65,I:0,Mx:0},U8:{n:'2x8x1,0',u:1,h:203,ala:30,kg:2.04,I:0,Mx:0}};
export const VIGASA=['A4','A6a','A6b','A6c','A8','A10'];
export const CLAVES=[...SECS,...Object.keys(ACERO)];
export const KN_CM=9.80665e-5;
export const ACERO_E=203000;
export const esA=(k: string)=>k in ACERO;
export const NOM=(k: string)=>k=='TR'?'troncos':esA(k)?`${ACERO[k].u?'canal U':'perfil C'} ${ACERO[k].n}`:k;
/** Momento admisible (kN·m) y rigidez (N·mm²) de `n` piezas juntas. */
export const resiste = (k: string, n: number, b: number, h: number, fb: number, E: number) => esA(k) ? { Mr: n * ACERO[k].Mx * KN_CM, EI: ACERO_E * n * ACERO[k].I * 1e4 } : rectangulo(b * 1000 * n, h * 1000, fb, E);
