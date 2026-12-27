/** Casa container: datos, cálculo, materiales y corrección automática. No depende de la pantalla. */
import { compraInt, kgCara } from '../comun/interior';
import { repartir } from '../comun/cortes';
import { CONC, G as G9, admisible, hundimiento, pilote } from '../comun/suelo';
import { CF, FUNDA, KW, avisosLat, coef, giro, lineas, uLat } from '../comun/lateral';
import { FILETE } from '../comun/fijaciones';
import { uViga } from '../comun/viga';
import { apoyosLadera, avisosLadera, corta, ladera, paraMateriales } from '../comun/ladera';
import { clon, f, fp, red, suma } from '../comun/util';

export const A=2.438;
export const AI=2.352;
export const TAB=.075;
// medidas exteriores ISO 668; interiores y tara habituales
export const TC={'20':{n:'20 pies',L:6.058,H:2.591,li:5.898,hi:2.393,tara:2300},'20HC':{n:'20 pies High Cube',L:6.058,H:2.896,li:5.898,hi:2.698,tara:2450},'40':{n:'40 pies',L:12.192,H:2.591,li:12.032,hi:2.393,tara:3750},'40HC':{n:'40 pies High Cube',L:12.192,H:2.896,li:12.032,hi:2.698,tara:3900}};
export const REC={estar:'Estar',comedor:'Comedor',cocina:'Cocina',dorm:'Dormitorio',bano:'Baño',estudio:'Estudio',pasillo:'Pasillo',bodega:'Bodega'};
export const HABIT=['estar','comedor','dorm','estudio'];
export const TUBOS=[[50,50,3],[100,50,3],[100,100,3],[150,50,4],[150,100,4],[200,100,4],[200,100,6]].map(([h,b,t])=>({k:`T${h}x${b}x${t}`,n:`${h} × ${b} × ${t} mm`,h,b,t,I:(b*h**3-(b-2*t)*(h-2*t)**3)/12,kg:2*t*(b+h-2*t)*.00785}));
export const TB=k=>TUBOS.find(t=>t.k==k);
export const PERF={C40:{n:'Perfil C galvanizado 2x2x0,85',kg:.83},U40:{n:'Canal U galvanizado 2x2x0,85',kg:.58},C60:{n:'Perfil C galvanizado 2x3x0,85',kg:.96},U60:{n:'Canal U galvanizado 2x3x0,85',kg:.72},W2:{n:'Madera 2x2',kg:.84},W3:{n:'Madera 2x3',kg:1.35}};
export const NOM=k=>k[0]=='T'?`Tubo ${TB(k).n}`:PERF[k].n;
export const KG=k=>k[0]=='T'?TB(k).kg:PERF[k].kg;
export const GRUPO=k=>k[0]=='T'?'T':k[0]=='W'?'W':'G';
export const DISP={T:['Tubo de acero',[3,6,12]],G:['Perfil galvanizado',[2.4,3,4,6]],W:['Madera 2x2 y 2x3',[2.4,3.2,4,4.8,6]]};
export const AISL={pur:{n:'Poliuretano proyectado',l:.028,d:35},eps:{n:'Poliestireno en planchas',l:.038,d:15},lana:{n:'Lana mineral',l:.042,d:14}};
export const COLOR={azul:['Azul',[70,118,152]],oxido:['Rojo óxido',[150,74,52]],verde:['Verde',[78,108,84]],gris:['Gris',[112,122,126]],arena:['Arena',[202,186,154]],blanco:['Blanco',[222,226,224]]};
export const TIPOS=[['concreto','Pilar de concreto vaciado con base'],['prefab','Pilar prefabricado sobre base'],['losa','Losa de concreto bajo toda la casa']];
export const R=(k,l,x={})=>({k,l,ab:0,pas:0,...x});
// atajos para describir modelos: container, ambiente, puerta, ventana, paso, abertura libre
export const K=(t,x,y,rec,o={})=>({t,x,y,r:0,n:0,cir:'D',pil:0,rec,...o});
export const Pu=(m,c,x,w=.9,h=2.1)=>({m,c,t:'puerta',w,h,z:0,x});
export const Ve=(m,c,x,w=1.2,h=1.1,z=1)=>({m,c,t:'ventana',w,h,z,x});
export const Vb=(m,c,x)=>Ve(m,c,x,.6,.5,1.6);
export const Ab=(m,c,x,w=2)=>({m,c,t:'abierto',w,h:2.1,z:0,x});
export const Pa=(a,b,x,w=.8,p=1)=>({a,b,x,w,p});
export const Cu=(a,b,uso,ini,lar,fr,fo)=>({a,b,uso,ini,lar,fr,fo});
export const MED=A/2;
export const FAM=[['suelo','Un nivel'],['techado','Con espacio techado'],['alto','En altura']];
export const MODELOS=[
 {id:'estudio',f:'suelo',n:'Estudio',d:'Uno de 20 pies',s:{mods:[K('20',0,0,[R('bano',1.7),R('estar',4)])],vanos:[Pu(0,'D',4.2,1.5),Ve(0,'P',MED,1.2,1),Vb(0,'I',1.2)],pasos:[]}},
 {id:'lineal',f:'suelo',n:'Lineal',d:'Uno de 40 pies',s:{mods:[K('40HC',0,0,[R('dorm',3.3),R('bano',2.3,{pas:1}),R('cocina',2.6,{ab:1}),R('estar',4)])],vanos:[Pu(0,'D',9.8,2.4),Ve(0,'F',MED),Vb(0,'I',4.9),Ve(0,'I',7.2,1.2,.7,1.2),Ve(0,'P',MED,1.2,1.4,.7)],pasos:[]}},
 {id:'dos20',f:'suelo',n:'Dos de 20',d:'Dos de 20 unidos',s:{mods:[K('20',0,0,[R('bano',1.8,{ab:2}),R('cocina',3)]),K('20',A,0,[R('dorm',2.6),R('estar',3)],{cir:'I'})],vanos:[Pu(1,'D',4.5,1.5),Vb(0,'I',1),Ve(0,'I',3.6,1,.7,1.2),Ve(1,'F',MED),Ve(0,'P',MED,1.2,1)],pasos:[Pa(0,1,4.1,2.2,0),Pa(0,1,1.4,.7,1)]}},
 {id:'doble',f:'suelo',n:'Doble',d:'Dos de 40 unidos',s:{mods:[K('40HC',0,0,[R('dorm',3.6,{ab:2}),R('bano',2,{ab:2}),R('cocina',3,{ab:1}),R('comedor',3)]),K('40HC',A,0,[R('dorm',2.55),R('pasillo',2.9,{ab:1}),R('estar',6)],{cir:'I'})],
  vanos:[Pu(1,'D',8.6,2.4),Ve(0,'F',MED),Ve(1,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.3,1.2,.7,1.2),Ve(0,'P',MED,1.2,1.2,.9),Ve(1,'P',MED,1.2,1.4,.7)],pasos:[Pa(0,1,3.22),Pa(0,1,4.8),Pa(0,1,8.9,4.4,0)]}},
 {id:'escalon',f:'suelo',n:'Escalonado',d:'Dos de 40 desplazados',s:{mods:[K('40HC',0,0,[R('estar',5.4,{ab:1}),R('comedor',2.6,{ab:1}),R('cocina',3)]),K('40HC',A,5,[R('pasillo',2.2),R('bano',2.3,{pas:1}),R('dorm',3.4),R('dorm',3)],{cir:'I'})],
  vanos:[Pu(0,'D',2.6,2.4),Ve(0,'F',MED,1.5,1.4,.7),Ve(0,'I',6.8,1.5,1.1,1),Ve(0,'I',9.6,1.2,.7,1.2),Vb(1,'D',3.6),Ve(1,'D',6.6),Ve(1,'P',MED),Ve(1,'F',MED,.8,1.1)],pasos:[Pa(0,1,1.2,1.4,0)]}},
 {id:'triple',f:'suelo',n:'Triple',d:'Tres de 40 unidos',s:{mods:[K('40HC',0,0,[R('dorm',3.4,{ab:2}),R('bano',2.2,{ab:2}),R('dorm',3,{ab:2}),R('estudio',3)]),K('40HC',A,0,[R('pasillo',6.2,{ab:1}),R('comedor',5)]),K('40HC',2*A,0,[R('dorm',3.4,{ab:2}),R('bano',2,{ab:2}),R('cocina',2.6,{ab:1}),R('estar',4)],{cir:'I'})],
  vanos:[Pu(2,'D',10,2.2),Pu(1,'F',MED,1),Ve(0,'F',MED),Ve(2,'F',MED),Vb(0,'I',4.7),Ve(0,'I',7.4),Ve(0,'P',MED),Ve(1,'P',MED,1.6,1.4,.7),Ve(2,'P',MED),Vb(2,'D',4.6),Ve(2,'D',7,1.2,.7,1.2)],
  pasos:[Pa(0,1,2.9),Pa(0,1,4.7),Pa(0,1,7),Pa(0,1,10.2),Pa(1,2,2.9),Pa(1,2,4.6),Pa(1,2,9.2,4,0)]}},
 {id:'ele',f:'suelo',n:'En L',d:'Uno de 40 y uno de 20',s:{mods:[K('40HC',0,0,[R('estar',4.4,{ab:1}),R('cocina',2.4),R('bano',2.2,{pas:1}),R('dorm',3)]),K('20HC',A,0,[R('estudio',2.7),R('dorm',3)],{r:1})],
  vanos:[Pu(0,'D',4.4,2),Ve(0,'I',2,1.8,1.3,.8),Ve(0,'I',5.7,1.2,.7,1.2),Vb(0,'I',8),Ve(0,'P',MED),Ve(1,'P',MED),Ve(1,'D',1.6,1)],pasos:[Pa(0,1,1.35,.9,1)]}},
 {id:'te',f:'suelo',n:'En T',d:'Uno de 40 y uno de 20 al medio',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('estar',4.8,{ab:1}),R('cocina',3)]),K('20HC',A,4.9,[R('bano',2,{pas:1}),R('dorm',3)],{r:1})],
  vanos:[Pu(0,'I',5.6,2.2),Ve(0,'F',MED),Ve(0,'P',MED,1.2,.8,1.2),Ve(0,'D',9.4),Vb(1,'I',1.3),Ve(1,'P',MED),Ve(1,'D',4.4)],pasos:[Pa(0,1,1.7,.9,1)]}},
 {id:'u',f:'suelo',n:'En U',d:'Dos de 40 y uno de 20',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('bano',2.3,{pas:1}),R('dorm',3),R('estudio',3)]),K('40HC',A+6.058,0,[R('estar',5,{ab:1}),R('comedor',2.8,{ab:1}),R('cocina',3)],{cir:'I'}),K('20HC',A,12.192-A,[R('pasillo',5)],{r:1,cir:'I'})],
  vanos:[Pu(1,'I',3,2.4),Ve(1,'F',MED,1.5,1.4,.7),Ve(1,'D',6.6,1.5),Ve(1,'D',10,1.2,.7,1.2),Ve(0,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.4),Ve(0,'P',MED),Pu(2,'I',3,2.4)],pasos:[Pa(0,2,1.2,.9,1),Pa(1,2,1.2,1.4,0)]}},
 {id:'terraza',f:'techado',n:'Terraza al medio',d:'Dos de 40 con terraza techada',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('bano',2.3,{pas:1}),R('dorm',3),R('estudio',3)]),K('40HC',A+3.6,0,[R('estar',5,{ab:1}),R('comedor',2.8,{ab:1}),R('cocina',3)],{cir:'I'})],
  vanos:[Pu(0,'D',4.8,.9),Pu(0,'D',10.4,1.5),Ve(0,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.6),Ve(0,'P',MED),Pu(1,'I',3.2,3),Ve(1,'F',MED,1.5,1.4,.7),Ve(1,'D',6.6,1.5),Ve(1,'D',10,1.2,.7,1.2)],pasos:[],cub:[Cu(0,1,'terraza',0,12.19,'abierto','abierto')]}},
 {id:'granestar',f:'techado',n:'Gran estar',d:'Dos de 40 con sala cerrada al medio',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('bano',2.3,{pas:1}),R('dorm',3),R('estudio',3)]),K('40HC',A+4,0,[R('dorm',3.4),R('bano',2.2,{pas:1}),R('cocina',3,{ab:1}),R('comedor',3)],{cir:'I'})],
  vanos:[Ab(0,'D',4.8,.9),Ab(0,'D',10.4,1.2),Ve(0,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.6),Ve(0,'P',MED),Ab(1,'I',8.6,4),Ab(1,'I',4.7,.9),Ve(1,'F',MED),Vb(1,'D',4.6),Ve(1,'D',7.4,1.2,.7,1.2),Ve(1,'D',10.4,1.5)],pasos:[],cub:[Cu(0,1,'interior',3.8,8.39,'vidrio','vidrio')]}},
 {id:'cochera',f:'techado',n:'Cochera al medio',d:'Dos de 20 con auto entre ellos',s:{mods:[K('20',0,0,[R('bano',1.8),R('estar',4)]),K('20',A+3.2,0,[R('dorm',3),R('estudio',2.6)],{cir:'I'})],vanos:[Pu(0,'D',4.4,1.5),Vb(0,'I',1.1),Ve(0,'P',MED,1.2,1),Pu(1,'I',4.6,.9),Ve(1,'F',MED,1.2,1),Ve(1,'D',4.6,1.2,1)],pasos:[],cub:[Cu(0,1,'cochera',0,6.05,'abierto','abierto')]}},
 {id:'patio',f:'techado',n:'U con terraza',d:'Tres unidos y patio techado',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('bano',2.3,{pas:1}),R('dorm',3),R('estudio',3)]),K('40HC',A+6.058,0,[R('estar',5,{ab:1}),R('comedor',2.8,{ab:1}),R('cocina',3)],{cir:'I'}),K('20HC',A,12.192-A,[R('pasillo',5)],{r:1,cir:'I'})],
  vanos:[Pu(1,'I',3,2.4),Ve(1,'F',MED,1.5,1.4,.7),Ve(1,'D',6.6,1.5),Ve(1,'D',10,1.2,.7,1.2),Ve(0,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.4),Ve(0,'P',MED),Pu(2,'I',3,2.4)],pasos:[Pa(0,2,1.2,.9,1),Pa(1,2,1.2,1.4,0)],cub:[Cu(0,1,'terraza',4.7,5,'abierto','abierto')]}},
 {id:'pisos',f:'alto',n:'Dos pisos',d:'Dos de 40 apilados',s:{mods:[K('40HC',0,0,[R('estar',5,{ab:1}),R('comedor',2.6,{ab:1}),R('cocina',2.6),R('bano',1.8)]),K('40HC',0,0,[R('dorm',3.4),R('estudio',2.6),R('bano',2.2,{pas:1}),R('dorm',3.4)],{n:1})],
  vanos:[Pu(0,'D',2.6,2.4),Ve(0,'F',MED,1.2,1.4,.7),Ve(0,'I',9,1.5,.7,1.2),Vb(0,'I',11.1),Ve(1,'F',MED,1.2,1.2,.9),Ve(1,'P',MED,1.2,1.2,.9),Pu(1,'D',4.9,.9,2.05),Ve(1,'I',4.9,1.2,1),Vb(1,'I',7.5)],pasos:[]}},
 {id:'cruzado',f:'alto',n:'Cruzado',d:'Dos abajo y un tercero cruzado',s:{mods:[K('40HC',0,0,[R('dorm',3.4),R('bano',2.3,{pas:1}),R('dorm',3),R('estudio',3)]),K('40HC',A+4.2,0,[R('estar',5,{ab:1}),R('comedor',2.8,{ab:1}),R('cocina',3)],{cir:'I'}),K('40HC',-1.558,12.192-A,[R('estudio',3.2),R('bano',2.2,{pas:1}),R('dorm',3.2),R('dorm',3)],{r:1,n:1,cir:'I'})],
  vanos:[Pu(0,'D',4.8,.9),Ve(0,'F',MED),Vb(0,'I',4.8),Ve(0,'I',7.2),Ve(0,'P',MED),Pu(1,'I',3.2,3),Ve(1,'F',MED,1.2,1.4,.7),Ve(1,'D',6.6,1.5),Ve(1,'D',10.9,1.2,.7,1.2),Pu(2,'F',MED,.9,2.05),Ve(2,'I',2,1.4,1.2,.9),Vb(2,'D',4.5),Ve(2,'I',7.4,1.4,1.2,.9),Ve(2,'P',MED,1.2,1.2,.9)],pasos:[],cub:[Cu(0,1,'terraza',0,9.75,'abierto','abierto')]}},
 {id:'puente',f:'alto',n:'Puente',d:'Uno de 40 sobre dos de 20',s:{mods:[K('20',0,0,[R('bano',1.8),R('cocina',3.6)]),K('20',12.192-A,0,[R('dorm',3),R('estudio',2.6)],{cir:'I'}),K('40HC',0,1.81,[R('estar',5,{ab:1}),R('comedor',2.6),R('dorm',4)],{r:1,n:1,cir:'I'})],
  vanos:[Pu(0,'D',4.4,1.2),Vb(0,'I',1.1),Ve(0,'P',MED,1.2,1),Pu(1,'I',4.6,.9),Ve(1,'F',MED,1.2,1),Ve(1,'P',MED,1.2,1),Pu(2,'F',MED,.9,2.05),Ve(2,'I',3.4,1.4,1.2,.9),Ve(2,'D',6.6,1.4,1.2,.9),Ve(2,'P',MED,1.2,1.2,.9)],pasos:[]}},
 {id:'voladizo',f:'alto',n:'Voladizo',d:'El de arriba sobresale',s:{mods:[K('40HC',0,2.4,[R('estar',5,{ab:1}),R('comedor',2.6,{ab:1}),R('cocina',2.6),R('bano',1.8)]),K('40HC',0,0,[R('dorm',3.4),R('estudio',2.6),R('bano',2.2,{pas:1}),R('dorm',3.4)],{n:1})],
  vanos:[Pu(0,'D',2.9,2.2),Ve(0,'F',MED,1.2,1.4,.7),Ve(0,'I',9,1.5,.7,1.2),Vb(0,'I',11.1),Ve(1,'F',MED,1.2,1.2,.9),Ve(1,'P',MED,1.2,1.2,.9),Pu(1,'D',4.9,.9,2.05),Ve(1,'I',4.9,1.2,1),Vb(1,'I',7.5)],pasos:[]}},
 {id:'torre',f:'alto',n:'Cuatro en dos pisos',d:'Dos abajo y dos arriba',s:{mods:[K('40HC',0,0,[R('bano',2,{ab:2}),R('cocina',3.4,{ab:1}),R('comedor',6)]),K('40HC',A,0,[R('estudio',2.7),R('estar',9)],{cir:'I'}),K('40HC',0,0,[R('dorm',3.6,{ab:2}),R('bano',2.2,{ab:2}),R('dorm',3.4,{ab:2}),R('bodega',2)],{n:1}),K('40HC',A,0,[R('dorm',2.6),R('pasillo',5),R('dorm',4)],{n:1,cir:'I'})],
  vanos:[Pu(1,'D',8.6,2.4),Vb(0,'I',1.2),Ve(0,'I',4,1.2,.7,1.2),Ve(0,'P',MED,1.2,1.4,.7),Ve(1,'F',MED),Ve(1,'P',MED,1.2,1.4,.7),Ve(2,'F',MED),Vb(2,'I',4.9),Ve(2,'I',7.6),Ve(3,'F',MED),Pu(3,'D',5,.9,2.05),Ve(3,'P',MED,1.2,1.2,.9)],pasos:[Pa(0,1,1.4,.7),Pa(0,1,8,4.4,0),Pa(2,3,3.24),Pa(2,3,4.9),Pa(2,3,6.8)]}},
 {id:'pilares',f:'alto',n:'Sobre pilares',d:'Cruzado, con cochera debajo',s:{mods:[K('40HC',0,0,[R('estar',5,{ab:1}),R('cocina',3),R('bano',1.8,{pas:1}),R('estudio',2)]),K('40HC',0,1.5,[R('estudio',3),R('bano',2.2,{pas:1}),R('dorm',3.2),R('dorm',3)],{r:1,n:1,cir:'I',pil:1})],
  vanos:[Pu(0,'I',3.2,2.2),Ve(0,'F',MED,1.2,1.4,.7),Ve(0,'D',6.5,1.2,.7,1.2),Vb(0,'I',9),Ve(0,'P',MED,1.2,1),Pu(1,'F',MED,.9,2.05),Ve(1,'I',1.8,1.4,1.2,.9),Vb(1,'D',4.3),Ve(1,'I',7.2,1.4,1.2,.9),Ve(1,'P',MED,1.2,1.2,.9)],pasos:[]}}
];
export const DEF={nombre:'Mi casa container',cotas:true,cotasPl:true,color:'azul',...JSON.parse(JSON.stringify(MODELOS[1].s)),cub:[],
  lado:'dentro',int:'tabla',rcie:'tabla',rtab:'tabla',eBarro:.03,ais:'pur',eAis:.05,str:'acero',hmin:2.3,
  techo:'sobre',pend:8,alero:.4,
  tipoPil:'concreto',dPil:.3,hPil:.4,ePil:.6,desn:0,bajaA:'P',base:.9,conc:'obra',suelo:'nose',qSuelo:0,viento:.7,nieve:.5,zsis:'3',tsis:'E',arr:'si',qPiso:2,
  disp:{T:[6],G:[6],W:[3.2]},merma:10};
export function completa(x){return{...clon(DEF),...x,cub:x.cub||[],disp:{...clon(DEF.disp),...x.disp}}}
export const CARA={I:'lado izquierdo',D:'lado derecho',F:'extremo frontal',P:'extremo posterior'};
export const CARAR={I:'lado frontal',D:'lado posterior',F:'extremo izquierdo',P:'extremo derecho'};
export const nomC=(m,c)=>(m.r?CARAR:CARA)[c];
export const GL=(m,u,v)=>m.r?[m.x0+u,m.y0+v]:[m.x0+v,m.y0+u];
export function libres(a,b,tap){let o=[[a,b]];tap.forEach(([p,q])=>o=o.flatMap(([x,y])=>[[x,Math.min(y,p)],[Math.max(x,q),y]]).filter(([x,y])=>y-x>.6));return o}
export function toca(a,b){ // lado que comparten dos containers del mismo piso
  const e=.06,ov=(p,q,r,s)=>[Math.max(p,r),Math.min(q,s)];
  for(const [d,eje,ca,cb] of [[a.x1-b.x0,'y',a.r?'P':'D',b.r?'F':'I'],[a.x0-b.x1,'y',a.r?'F':'I',b.r?'P':'D'],[a.y1-b.y0,'x',a.r?'D':'P',b.r?'I':'F'],[a.y0-b.y1,'x',a.r?'I':'F',b.r?'D':'P']]){
    if(Math.abs(d)>e)continue;const [i,j]=eje=='y'?ov(a.y0,a.y1,b.y0,b.y1):ov(a.x0,a.x1,b.x0,b.x1);if(j-i>.5)return{eje,ca,cb,i,j}}
  return null;
}
// espacio libre entre dos caras enfrentadas del mismo piso
export function frente(a,b){
  for(const [d,eje,p,q,ca,cb] of [[b.x0-a.x1,'y',a.x1,b.x0,a.r?'P':'D',b.r?'F':'I'],[a.x0-b.x1,'y',b.x1,a.x0,a.r?'F':'I',b.r?'P':'D'],[b.y0-a.y1,'x',a.y1,b.y0,a.r?'D':'P',b.r?'I':'F'],[a.y0-b.y1,'x',b.y1,a.y0,a.r?'I':'F',b.r?'D':'P']]){
    if(d<.6||d>8)continue;const i=Math.max(a[eje+'0'],b[eje+'0']),j=Math.min(a[eje+'1'],b[eje+'1']);if(j-i>1)return{eje,w:d,p,q,i,j,ca,cb}}
  return null;
}
// reparto de una carga uniforme entre estaciones de apoyo
export function reparte(us,L){const n=us.length;if(n==1)return[1];if(us[n-1]-us[0]<.3)return us.map(()=>1/n);if(n==2){const b=(L/2-us[0])/(us[1]-us[0]);return[1-b,b]}return us.map((u,i)=>((i==n-1?L:(u+us[i+1])/2)-(i?(us[i-1]+u)/2:0))/L)}
export const poste=N=>TB(N<=90?'T100x100x3':N<=170?'T150x100x4':'T200x100x6');
export function dintel(q,w){for(const t of TUBOS)if(uViga(q,w,140*t.I/(t.h/2)/1e6,2e5*t.I,360)<=1)return t;return null}
export const NV=t=>t=='puerta'?'La puerta':t=='ventana'?'La ventana':'La abertura';
export function modelo(S,rapido){
  const av=[],error=t=>av.push({n:'error',t}),aviso=t=>av.push({n:'aviso',t});
  const eI=S.lado=='dentro'?Math.max(.04,S.eAis)+.0125:0,U=1/(.17+S.eAis/AISL[S.ais].l);
  const mods=S.mods.map((m,i)=>{const T=TC[m.t];return{...m,i,T,L:T.L,H:T.H,x0:m.x,y0:m.y,x1:m.x+(m.r?T.L:A),y1:m.y+(m.r?A:T.L),hf:T.hi-eI-.015,cuts:{I:[],D:[],F:[],P:[]},vec:{},carga:[]}});
  const cruza=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>.08&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>.08;
  const N=m=>`el container ${m.i+1}`,NN=m=>`El container ${m.i+1}`;
  [...mods].sort((a,b)=>a.n-b.n).forEach(m=>{m.z=0;m.pts=[];if(!m.n)return;const deb=mods.filter(q=>q.n==m.n-1&&cruza(q,m));m.z=deb.length?Math.max(...deb.map(q=>q.z+q.H)):m.n*2.9;
    const ab=deb.filter(q=>Math.abs(q.z+q.H-m.z)<.02);if(ab.length<deb.length)aviso(`Debajo del container ${m.i+1} hay containers de distinta altura. Solo apoya en los más altos.`);
    const pon=(x,y,q)=>{const z=m.pts.find(p=>Math.hypot(p.x-x,p.y-y)<.3);if(z)return;const e=q&&esquinas(q).some(c=>Math.hypot(c[0]-x,c[1]-y)<.3);const u=m.r?x-m.x0:y-m.y0,v=m.r?y-m.y0:x-m.x0;m.pts.push({x,y,u,v,q,esq:e})};
    const enB=(q,x,y)=>{const e=.13,dx=x>q.x0-e&&x<q.x1+e,dy=y>q.y0-e&&y<q.y1+e;return dx&&dy&&(Math.abs(x-q.x0)<e||Math.abs(x-q.x1)<e||Math.abs(y-q.y0)<e||Math.abs(y-q.y1)<e)};
    for(const q of ab){esquinas(q).forEach(([x,y])=>{if(enB(m,x,y))pon(x,y,q)});esquinas(m).forEach(([x,y])=>{if(enB(q,x,y))pon(x,y,q)});
      const d=(c,a,b)=>c>a+.13&&c<b-.13;for(const x of [q.x0,q.x1])for(const y of [m.y0,m.y1])if(d(x,m.x0,m.x1)&&d(y,q.y0,q.y1))pon(x,y,q);for(const y of [q.y0,q.y1])for(const x of [m.x0,m.x1])if(d(y,m.y0,m.y1)&&d(x,q.x0,q.x1))pon(x,y,q)}
    if(m.pil)esquinas(m).forEach(([x,y])=>{if(!deb.some(q=>x>q.x0-.13&&x<q.x1+.13&&y>q.y0-.13&&y<q.y1+.13)){pon(x,y,null);const p=m.pts[m.pts.length-1];p.col=true}});
    if(!m.pts.length){error(`${NN(m)} está en el aire. Ponlo sobre otro container o actívale los pilares.`);return}
    const U=m.pts.map(p=>p.u),V=m.pts.map(p=>p.v),u0=Math.min(...U),u1=Math.max(...U);m.vol=[u0,m.L-u1];
    if(u0>m.L/2-.3||u1<m.L/2+.3||Math.min(...V)>A/2-.2||Math.max(...V)<A/2+.2)error(`${NN(m)} se vuelca: su centro queda fuera de los apoyos. Céntralo o actívale los pilares.`);
    else if(Math.max(...m.vol)>3.05)aviso(`${NN(m)} sobresale ${f(Math.max(...m.vol))} m sin apoyo. Más de 3 m exige un refuerzo mayor: acórtalo o actívale los pilares.`)});
  mods.forEach((m,i)=>mods.slice(i+1).forEach(q=>{if(q.n==m.n&&cruza(m,q))error(`Los containers ${m.i+1} y ${q.i+1} se superponen. Cambia la posición de uno.`)}));
  const con=[];mods.forEach((a,i)=>mods.slice(i+1).forEach(b=>{if(a.n!=b.n||cruza(a,b))return;const t=toca(a,b);if(t){con.push({a,b,...t});(a.vec[t.ca]=a.vec[t.ca]||[]).push({q:b,i:t.i,j:t.j});(b.vec[t.cb]=b.vec[t.cb]||[]).push({q:a,i:t.i,j:t.j})}}));
  const loc=(m,c,g)=>(['I','D'].includes(c)==!m.r)?g-m.y0:g-m.x0;
  // pasos entre containers
  const pasos=[];S.pasos.forEach((p,i)=>{const c=con.find(c=>c.a.i==Math.min(p.a,p.b)&&c.b.i==Math.max(p.a,p.b));if(!c){aviso(`El paso ${i+1} quedó sin efecto: los containers ${p.a+1} y ${p.b+1} no se tocan.`);return}
    const g=c.i+p.x,h=p.p?2.05:2.1;for(const [m,k] of [[c.a,c.ca],[c.b,c.cb]]){const x=loc(m,k,g);m.cuts[k].push({a:x-p.w/2,b:x+p.w/2,z:0,h,t:'paso',p:p.p,paso:i})}pasos.push({...p,c,g,h,i})});
  const cubs=[];S.cub.forEach((c,i)=>{const a=mods[c.a],b=mods[c.b];if(!a||!b)return;const g=a.n==b.n?frente(a,b):null;if(!g){aviso(`El espacio techado ${i+1} quedó sin efecto: los containers ${c.a+1} y ${c.b+1} no están enfrentados a menos de 8 m.`);return}
    const i0=Math.min(g.j-1,g.i+Math.max(0,c.ini)),i1=Math.min(g.j,i0+c.lar),R0=g.eje=='y'?{x0:g.p,x1:g.q,y0:i0,y1:i1}:{x0:i0,x1:i1,y0:g.p,y1:g.q},o={...c,...g,...R0,i,i0,i1,l:i1-i0,a,b,n:a.n,z:a.z,H:Math.min(a.H,b.H),area:g.w*(i1-i0),cerr:c.uso=='interior'};
    if(mods.some(m=>m.n==a.n&&cruza(m,o)))error(`Hay un container dentro del espacio techado ${i+1}. Acorta el espacio o mueve el container.`);
    if(o.cerr&&(c.fr=='abierto'||c.fo=='abierto'))aviso(`El espacio techado ${i+1} es interior, pero tiene un lado abierto. Ciérralo con vidrio o muro.`);
    // tramos que no quedan cubiertos por un container de arriba
    o.libre=libres(i0,i1,mods.filter(m=>m.n==a.n+1&&cruza(m,o)).map(m=>g.eje=='y'?[m.y0,m.y1]:[m.x0,m.x1]));o.lt=suma(o.libre,t=>t[1]-t[0]);
    (a.jun=a.jun||{})[g.ca]=o;(b.jun=b.jun||{})[g.cb]=o;
    o.viga=dintel((o.cerr?.5:.3)*1.2+S.nieve*1.2,g.w);o.viguP=c.uso=='cochera'?null:dintel((S.qPiso+.4)*.6,g.w);
    if(!o.viga||(c.uso!='cochera'&&!o.viguP))error(`El espacio techado ${i+1} mide ${f(g.w)} m de ancho y supera los tubos considerados. Acerca los containers.`);
    o.vig=o.viga||TUBOS[6];o.vip=c.uso=='cochera'?null:o.viguP||TUBOS[6];cubs.push(o)});
  S.vanos.forEach((v,i)=>{const m=mods[v.m];if(!m)return;const k={a:v.x-v.w/2,b:v.x+v.w/2,z:v.t=='ventana'?v.z:0,h:v.h,t:v.t,vano:i};m.cuts[v.c].push(k);
    const no=`${NV(v.t)} de ${f(v.w)} × ${f(v.h)} m en ${N(m)}, ${nomC(m,v.c)},`;
    if((m.vec[v.c]||[]).some(q=>{const a=loc(m,v.c,q.i),b=loc(m,v.c,q.j);return k.a<b-.02&&k.b>a+.02}))error(`${no} queda tapada por otro container.`)});
  mods.forEach(m=>{for(const c in m.cuts){const l='ID'.includes(c)?m.L:A,cs=m.cuts[c].sort((a,b)=>a.a-b.a);
    cs.forEach((k,i)=>{const n=k.t=='paso'?`El paso ${k.paso+1}`:`${NV(k.t)} de ${f(k.b-k.a)} × ${f(k.h)} m`;
      if(k.a<.2||k.b>l-.2)error(`${n} toca un pilar de esquina del container ${m.i+1} (${nomC(m,c)}). Los pilares no se cortan: déjala a 20 cm o más.`);
      if(k.z+k.h>m.T.hi-.08)error(`${n} corta la viga superior del container ${m.i+1}. Bájala o acórtala.`);
      cs.slice(i+1).forEach(q=>{if(q.a<k.b+.08&&k.z<q.z+q.h+.08&&q.z<k.z+k.h+.08)error(`Hay dos aberturas demasiado juntas en ${N(m)}, ${nomC(m,c)}.`)})});
    const cor=suma(cs,k=>k.b-k.a)/l;m.corte=Math.max(m.corte||0,'ID'.includes(c)?cor:0);if('ID'.includes(c)&&cor>.5)aviso(`En ${N(m)} se abre el ${f(cor*100,0)} % del ${nomC(m,c)}. Sin esa plancha pierde rigidez y necesita un marco rígido calculado.`);
    if('ID'.includes(c)&&m.n>0&&cs.some(k=>k.b-k.a>1.5))aviso(`${NN(m)} está en altura y tiene una abertura de más de 1,50 m. Sus bordes no tienen apoyo debajo y necesitan una viga calculada.`)}});
  // ambientes
  let area=[0,0],aTab=0,nPI=0;const tabs=[];
  mods.forEach(m=>{const e0=(m.L-m.T.li)/2+eI,e1=m.L-e0,v0=(A-AI)/2+eI,v1=A-v0;Object.assign(m,{e0,e1,v0,v1,amb:[],tab:[]});let u=e0;
    m.rec.forEach((r,i)=>{const ult=i==m.rec.length-1,fin=ult?e1:Math.min(e1,u+r.l);if(fin-u<.5){error(`Los ambientes del container ${m.i+1} suman más que su largo interior (${f(e1-e0)} m). Acorta alguno.`);return}
      const o={k:r.k,u0:u,u1:fin,v0,v1,pas:r.pas,i};if(r.pas){const cor=.85;if(m.cir=='D')o.v1=v1-cor-TAB;else o.v0=v0+cor+TAB;const c=(u+fin)/2;m.tab.push({lon:1,v:m.cir=='D'?o.v1:o.v0-TAB,a:u,b:fin,p:[Math.max(u+.05,c-.38),Math.min(fin-.05,c+.38)]});nPI++}
      m.amb.push(o);area[m.n?1:0]+=(fin-u)*(o.v1-o.v0)+(r.pas?(fin-u)*.85:0);u=fin;
      if(!ult&&r.ab==2){m.tab.push({u,p:[v1,v1],cie:1});u+=TAB}else if(!ult&&!r.ab){const p=m.cir=='D'?[v1-.83,v1-.05]:[v0+.05,v0+.83];m.tab.push({u,p});u+=TAB;nPI++}});
    m.tab.forEach(t=>aTab+=(t.lon?t.b-t.a:v1-v0)*m.hf-(t.cie?0:1.6));
    m.amb.forEach(o=>{if(!HABIT.includes(o.k))return;const luz=['I','D'].some(c=>m.cuts[c].some(k=>k.vano!==undefined&&k.a<o.u1&&k.b>o.u0))||(Math.abs(o.u0-e0)<.01&&m.cuts.F.some(k=>k.vano!==undefined))||(Math.abs(o.u1-e1)<.01&&m.cuts.P.some(k=>k.vano!==undefined))||['I','D'].some(c=>m.cuts[c].some(k=>k.t=='paso'&&!k.p&&k.a<o.u1&&k.b>o.u0));
      const ab=m.rec[o.i]?.ab==1||m.rec[o.i-1]?.ab==1;if(!luz&&!ab)aviso(`${REC[o.k]} del container ${m.i+1}: no tiene ventana al exterior.`)});
    for(const c of ['I','D'])m.cuts[c].forEach(k=>{if(m.tab.some(t=>!t.lon&&t.u+TAB>k.a+.02&&t.u<k.b-.02))aviso(`Un tabique del container ${m.i+1} choca con ${k.t=='paso'?`el paso ${k.paso+1}`:k.t=='puerta'?'una puerta':k.t=='ventana'?'una ventana':'una abertura'} del ${nomC(m,c)}. Cambia el largo de un ambiente o mueve la abertura.`)});
  });
  const hfMin=Math.min(...mods.map(m=>m.hf));
  mods.filter(m=>m.hf<S.hmin-.001).forEach(m=>aviso(`${NN(m)} queda con ${f(m.hf)} m de altura libre y se exigen ${f(S.hmin)} m. Usa un High Cube, menos espesor o aislamiento por fuera.`));
  if(!S.vanos.some(v=>v.t=='puerta'&&mods[v.m]&&!mods[v.m].n)&&!cubs.some(c=>c.cerr&&!c.n&&(c.fr=='vidrio'||c.fo=='vidrio')))error('Falta una puerta exterior en el primer piso.');
  const caja={x0:Math.min(...mods.map(m=>m.x0)),x1:Math.max(...mods.map(m=>m.x1)),y0:Math.min(...mods.map(m=>m.y0)),y1:Math.max(...mods.map(m=>m.y1))},plano=S.tipoPil=='losa',sue=ladera(S,caja,[],plano);
  // una escalera exterior por cada piso alto, en su primera puerta
  const esc=[];for(let n=1;n<=Math.max(...mods.map(m=>m.n));n++){const v=S.vanos.find(v=>v.t=='puerta'&&mods[v.m]?.n==n&&!(mods[v.m].vec[v.c]||[]).length);if(!v){aviso(`El piso ${n+1} no tiene una puerta exterior para llegar con la escalera.`);continue}
    const m=mods[v.m],lado='ID'.includes(v.c),L=lado?m.L:A,hu=.25,pt=(t,o)=>{const u=lado?t:(v.c=='F'?-o:m.L+o),w=lado?(v.c=='I'?-o:A+o):t;return GL(m,u,w)},alto=m.z+S.hPil+Math.max(0,sue.baja(...pt(v.x,.5))),np=Math.ceil(alto/.19);
    const caja2=(t0,t1,o0,o1)=>{const [a,b]=pt(t0,o0),[c,d]=pt(t1,o1);return{x0:Math.min(a,c),x1:Math.max(a,c),y0:Math.min(b,d),y1:Math.max(b,d)}};
    let mejor=null;for(const d of v.x>L/2?[1,-1]:[-1,1]){const t0=v.x+d*.6,t1=t0+d*(np-1)*hu,b=caja2(t0,t1,.05,.95),ch=mods.filter(q=>q.n<n&&cruza(q,b)).length+cubs.filter(q=>cruza(q,b)).length;if(!mejor||ch<mejor.ch)mejor={d,t0,t1,b,ch}}
    if(mejor.ch)aviso(`La escalera al piso ${n+1} choca con lo que hay debajo. Mueve la puerta de ese piso a otro lado.`);
    esc.push({m,v,n,np,hu,alto,...mejor,des:caja2(v.x-.6,v.x+.6,0,1),pt})}
  // refuerzos de cada corte
  const refz=[],sup=m=>mods.some(q=>q.n==m.n+1&&cruza(q,m));
  const qT=(S.techo=='sobre'?.5:.35)+S.nieve;
  mods.forEach(m=>{for(const c in m.cuts)m.cuts[c].forEach(k=>{const w=k.b-k.a,q=qT*('ID'.includes(c)?A/2:.6)+.2,t=dintel(q,w+.1);k.tubo=t;refz.push({m,c,k,w,h:k.h,z:k.z,t,q});if(!t)error(`La abertura de ${f(w)} m en ${N(m)} es demasiado ancha para los tubos considerados. Divídela con un pilar.`)})});
  const pz=[],add=(s,nom,n,l,corte='Recto')=>{if(n>0&&l>.05)pz.push({s,nom,n,l:Math.ceil(l*1000-1e-6)/1000,corte})};
  refz.forEach(r=>{const s=(r.t||TUBOS[6]).k,b=(r.t||TUBOS[6]).b/1000;add(s,'Dintel de abertura',1,r.w+2*b);add('T50x50x3','Jamba de abertura',2,r.h,'Unión soldada');add('T50x50x3',r.z>0?'Antepecho de ventana':'Umbral de abertura',1,r.w)});
  cubs.forEach(c=>{if(c.lt>0)add(c.vig.k,'Viga de techo entre containers',suma(c.libre,t=>Math.ceil((t[1]-t[0])/1.2)+1),c.w,'Soldada a las vigas superiores');if(c.vip)add(c.vip.k,'Viga de piso entre containers',Math.ceil(c.l/.6)+1,c.w,'Soldada a las vigas inferiores')});
  // estructura interior
  const mt=S.str=='acero',m2=mt?'C40':'W2',s2=mt?'U40':'W2',m3=mt?'C60':'W3',s3=mt?'U60':'W3';
  let aMur=0,aCie=0;mods.forEach(m=>{const per=2*(m.e1-m.e0)+2*(m.v1-m.v0),cor=suma(Object.values(m.cuts).flat(),k=>(k.b-k.a)*k.h);aMur+=per*m.hf-cor;aCie+=(m.e1-m.e0)*(m.v1-m.v0);
    if(S.lado=='dentro'){add(m2,'Montante de muro',Math.ceil(per/.6)+4,m.hf);add(s2,'Solera de muro',4,m.e1-m.e0);add(s2,'Solera de muro',4,m.v1-m.v0);add(m2,'Travesaño de cielo',Math.ceil((m.e1-m.e0)/.6)+1,m.v1-m.v0)}
    m.tab.forEach(t=>{const l=t.lon?t.b-t.a:m.v1-m.v0;add(m3,'Montante de tabique',Math.ceil(l/.6)+3,m.hf);add(s3,'Solera de tabique',2,l)})});
  const Nest=m=>(m.T.tara+m.L*A*95)*G9+(S.qPiso+S.nieve)*m.L*A,sobreP=m=>Nest(m)+suma(mods.filter(q=>q.n>m.n&&cruza(q,m)),q=>Nest(q)/2);
  mods.filter(m=>m.n&&m.pts.length).forEach(m=>{const N=sobreP(m)*1.4/m.pts.length;m.pts.forEach(p=>{if(p.col)add(poste(N).k,'Pilar libre',1,m.z,'Con placa arriba y abajo');else if(!p.esq)add(poste(N).k,'Pilar dentro del muro',1,p.q.H-.3,'Entre viga superior e inferior')});m.poste=poste(N)});
  const compra={},sin=new Set();let emp=0;const lens=g=>{const a=[...(S.disp[g]||[])].sort((x,y)=>x-y);if(a.length)return a;sin.add(DISP[g][0].toLowerCase());return[g=='W'?3.2:6]};
  pz.forEach(p=>{const max=lens(GRUPO(p.s)).slice(-1)[0];if(p.l>max+1e-6){const q=Math.ceil(p.l/max-1e-6);p.tr=Array(q-1).fill(max);let z=p.l-(q-1)*max;if(z<.4){z=.4;p.tr[q-2]=p.l-(q-2)*max-.4}p.tr.push(z);emp+=(q-1)*p.n}});
  if(!rapido)for(const s of [...new Set(pz.map(p=>p.s))].sort()){const ps=[];pz.filter(p=>p.s==s).forEach(p=>{for(let i=0;i<p.n;i++)(p.tr||[p.l]).forEach(l=>ps.push({l,nom:p.nom+(p.tr?' (tramo)':'')}))});compra[s]=repartir(ps,lens(GRUPO(s)))}
  if(sin.size)error(`No marcaste largos disponibles de ${[...sin].join(' ni ')}.`);
  if(pz.some(p=>p.nom=='Dintel de abertura'&&p.tr))aviso('Un dintel es más largo que el tubo disponible. No conviene unirlo en el medio: consigue un tubo más largo o divide la abertura con un pilar.');
  // techo
  let aTe=0;const cubre=m=>mods.filter(q=>q.n==m.n+1&&cruza(q,m)).map(q=>m.r?[q.x0-m.x0,q.x1-m.x0]:[q.y0-m.y0,q.y1-m.y0]);
  mods.forEach(m=>{const j=m.jun||{};m.baja=j.D&&!j.I?'I':j.I&&!j.D?'D':(m.vec.D&&!m.vec.I)?'I':'D';m.tt=S.techo=='sobre'?libres(0,m.L,cubre(m)).map(([a,b])=>[a<.01&&!m.vec.F?a-S.alero:a,b>m.L-.01&&!m.vec.P?b+S.alero:b]):[];m.techo=m.tt.length>0;m.lt=suma(m.tt,t=>t[1]-t[0]);m.incl=Math.hypot(1,S.pend/100);aTe+=m.lt*(A+S.alero)*m.incl;
    m.tapado=1-Math.min(1,suma(libres(0,m.L,cubre(m)),t=>t[1]-t[0])/m.L)});
  const aTc=suma(cubs,c=>c.lt*c.w*1.02),aDk=suma(cubs.filter(c=>c.uso=='terraza'),c=>c.area),aInt=suma(cubs.filter(c=>c.cerr),c=>c.area),lad=t=>suma(cubs,c=>((c.fr==t)+(c.fo==t))*c.w),aVid=lad('vidrio')*2.4,aMuC=lad('muro')*2.5;
  // pesos, kg
  const kgT=suma(pz.filter(p=>p.s[0]=='T'),p=>p.n*p.l*KG(p.s)),kgE=suma(pz.filter(p=>p.s[0]!='T'),p=>p.n*p.l*KG(p.s)),aVi=suma(S.vanos.filter(v=>v.t!='abierto'),v=>v.w*v.h),aEnv=aMur+aCie,aExt=suma(mods,m=>2*(m.L+A)*m.H);
  const items=[['Containers vacíos',suma(mods,m=>m.T.tara)],['Marcos y refuerzos de acero',kgT],['Estructura interior',kgE],['Aislamiento y revestimientos',aEnv*(S.eAis*AISL[S.ais].d+10)+aTab*(4+2*kgCara(S,S.rtab))+(S.lado=='dentro'?aMur*(kgCara(S,S.int)-8)+aCie*(kgCara(S,S.rcie)-8):0)+(S.lado=='fuera'?aExt*12:0)],['Piso terminado',aCie*10],['Puertas y ventanas',aVi*30+nPI*25],['Sobretecho',aTe*13],['Espacios techados',aTc*12+aDk*16+aInt*38+aVid*32+aMuC*35],['Cocina, baño e instalaciones',aCie*12]];
  // tubos de los espacios techados y de los marcos se reparten entre todos los containers
  const casa=suma(items,x=>x[1]),tara=suma(mods,m=>m.T.tara),kCub=c=>c.lt*c.w*1.02*12+(c.uso=='terraza'?c.area*16:0)+(c.cerr?c.area*38:0)+((c.fr=='vidrio')+(c.fo=='vidrio'))*c.w*2.4*32+((c.fr=='muro')+(c.fo=='muro'))*c.w*2.5*35;
  const fijo=casa-tara-aTe*13-suma(cubs,kCub),Atot=suma(mods,m=>m.L*A);
  mods.forEach(m=>{m.kg=m.T.tara+fijo*m.L*A/Atot+m.lt*(A+S.alero)*m.incl*13;m.uso=S.qPiso*m.L*A/G9;m.nv=S.nieve*m.L*A*(1-m.tapado)/G9});
  cubs.forEach(c=>[c.a,c.b].forEach(m=>{m.kg+=kCub(c)/2;m.nv+=S.nieve*c.lt*c.w/2/G9;if(c.vip)m.uso+=S.qPiso*c.area/2/G9}));
  // bajada de cargas por esquinas y apoyos
  const ap=[],cols=[];
  [...mods].sort((a,b)=>b.n-a.n).forEach(m=>{const D=m.kg*G9,V=(m.uso+m.nv)*G9;
    if(m.n){if(!m.pts.length)return;const est=[];[...m.pts].sort((a,b)=>a.u-b.u).forEach(p=>{const e=est[est.length-1];if(e&&p.u-e.u<.4)e.p.push(p);else est.push({u:p.u,p:[p]})});
      const ru=reparte(est.map(e=>e.u),m.L);est.forEach((e,i)=>{const s=[...e.p].sort((a,b)=>a.v-b.v),rv=s.length>1?reparte(s.map(p=>p.v),A):[1];s.forEach((p,j)=>{p.D=D*ru[i]*rv[j];p.V=V*ru[i]*rv[j]})});
      m.carga.forEach(c=>{const p=m.pts.reduce((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)<Math.hypot(b.x-c.x,b.y-c.y)?a:b);p.D+=c.D;p.V+=c.V});
      m.pts.forEach(p=>{if(p.q){p.q.carga.push({x:p.x,y:p.y,D:p.D,V:p.V,esq:p.esq,de:m});return}cols.push({x:p.x,y:p.y,D:p.D,V:p.V,h:m.z,m});ap.push({x:p.x+(p.x<(m.x0+m.x1)/2?.09:-.09),y:p.y+(p.y<(m.y0+m.y1)/2?.09:-.09),D:p.D,V:p.V,esq:true,col:true})});return}
    const pun=m.carga.map(c=>({...c,u:m.r?c.x-m.x0:c.y-m.y0,v:m.r?c.y-m.y0:c.x-m.x0}));
    for(const [j,c] of [[0,'I'],[1,'D']]){let us=[0,m.L];m.cuts[c].filter(k=>(k.z==0&&k.b-k.a>1.2)||k.b-k.a>2.4).forEach(k=>us.push(k.a,k.b));us.sort((a,b)=>a-b);
      const mias=pun.filter(p=>!p.ok&&(j?p.v>A-.35:p.v<.35));mias.forEach(p=>p.ok=1);const fij=mias.map(p=>p.u<.3?0:p.u>m.L-.3?m.L:p.u);
      us=us.filter(u=>u==0||u==m.L||(u>1.3&&u<m.L-1.3&&!fij.some(q=>Math.abs(q-u)<1)));us=us.filter((u,i,a)=>i==0||u==m.L||u-a[i-1]>.6);
      us=[...new Set([...us,...fij])].sort((a,b)=>a-b);
      us.forEach((u,i)=>{const tr=((us[i+1]??u)-(us[i-1]??u))/2,e=mias.filter((p,q)=>fij[q]==u);const [x,y]=GL(m,Math.min(m.L-.09,Math.max(.09,u)),j?A-.09:.09);ap.push({x,y,D:D*tr/m.L/2+suma(e,p=>p.D),V:V*tr/m.L/2+suma(e,p=>p.V),esq:u==0||u==m.L})})}
    pun.filter(p=>!p.ok).forEach(p=>ap.push({x:p.x,y:p.y,D:p.D,V:p.V,esq:false}))});
  // pilares escondidos en los muros de abajo, donde el de arriba no cae en una esquina
  const pil=[];mods.forEach(m=>m.pts.filter(p=>p.q&&!p.esq).forEach(p=>{const q=p.q,u=q.r?p.x-q.x0:p.y-q.y0,v=q.r?p.y-q.y0:p.x-q.x0,c=v<.2?'I':v>A-.2?'D':u<.2?'F':'P',s='ID'.includes(c)?u:v;pil.push({q,m,c,s,N:p.D+p.V});
    if(q.cuts[c].some(k=>k.a-.12<s&&k.b+.12>s))aviso(`Un pilar que sostiene el container ${m.i+1} cae sobre una abertura del container ${q.i+1}, ${nomC(q,c)}. Mueve la abertura o el container de arriba.`);
    if(q.n)aviso(`El container ${m.i+1} carga fuera de las esquinas del ${q.i+1}, que está en altura. Necesita vigas calculadas.`)}));
  const jun=[];ap.forEach(p=>{const q=jun.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<.45);if(q){q.x=(q.x*q.c+p.x)/(q.c+1);q.y=(q.y*q.c+p.y)/(q.c+1);q.c++;q.D+=p.D;q.V+=p.V;q.esq=q.esq||p.esq}else jun.push({...p,c:1})});
  const ldr=ladera(S,caja,jun,plano),hM=ldr.hMax,Pz=pilote({...S,hPil:hM}),q=admisible(S),losa=plano;
  const uso=suma(mods,m=>m.uso),nieve=suma(mods,m=>m.nv);let per=0;mods.filter(m=>!m.n).forEach(m=>per+=2*(m.L+A));con.filter(c=>!c.a.n).forEach(c=>per-=2*(c.j-c.i));
  const aLo=suma(mods.filter(m=>!m.n),m=>m.L*A)+per*.3,vLo=aLo*.15+per*.3*.25,fund=losa?vLo*CONC:paraMateriales(S,ldr).Pz.kg*jun.length;
  if(losa&&S.desn>.3)aviso(corta(S.desn,'la losa'));if(!losa)avisosLadera(S,ldr).forEach(aviso);
  const kn=(Pz.kg-Pz.vEnt*1600)*G9,Nm=losa?0:Math.max(...jun.map(p=>p.D+p.V))+kn,sg=losa?((casa+uso+nieve)*G9+vLo*(CONC-1000)*G9)/aLo:Nm/Pz.area,bb=losa?A:Pz.B,as=hundimiento(sg,bb,S.suelo);
  if(!q)error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado en «Fundación y suelo».');
  else if(sg>q)aviso(`Suelo: cada apoyo carga con ${f(sg,0)} kPa y el terreno admite ${f(q,0)} kPa. Ensancha la base.`);
  if(q&&as>25)aviso(`El hundimiento estimado llega a ${f(as,0)} mm. Usa bases más anchas o una losa.`);
  if(!losa&&jun.some((p,i)=>jun.slice(i+1).some(o=>Math.abs(o.x-p.x)<Pz.B+.02&&Math.abs(o.y-p.y)<Pz.B+.02)))aviso('Hay bases que se superponen. Únelas en una sola base larga o usa una losa.');
  if(!losa&&Pz.t>S.ePil-.05)error(`La base de ${f(Pz.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los apoyos.`);
  // viento por grupo de containers unidos o apilados
  const gr=mods.map((_,i)=>i),raiz=i=>gr[i]==i?i:raiz(gr[i]);con.forEach(c=>gr[raiz(c.b.i)]=raiz(c.a.i));cubs.forEach(c=>gr[raiz(c.b.i)]=raiz(c.a.i));mods.forEach(m=>m.pts.forEach(p=>{if(p.q)gr[raiz(m.i)]=raiz(p.q.i)}));
  const bbz=a=>Math.max(...a.map(m=>m.z+m.H));let lev=-1e9,levSis=false;[...new Set(mods.map(m=>raiz(m.i)))].forEach(g=>{const ms=mods.filter(m=>raiz(m.i)==g),x0=Math.min(...ms.map(m=>m.x0)),x1=Math.max(...ms.map(m=>m.x1)),y0=Math.min(...ms.map(m=>m.y0)),y1=Math.max(...ms.map(m=>m.y1)),h=Math.max(...ms.map(m=>m.z+m.H))+(S.techo=='sobre'?.35:0),D=suma(ms,m=>m.kg)*G9,na=jun.filter(p=>p.x>x0-.1&&p.x<x1+.1&&p.y>y0-.1&&p.y<y1+.1).length||4;
    for(const [an,la] of [[x1-x0,y1-y0],[y1-y0,x1-x0]]){const mo=S.viento*la*h*(h/2+hM),neto=(.6*mo-.6*D*an/2)/an;lev=Math.max(lev,neto/(na/2))}});
  // empuje lateral: la plancha corrugada hace de muro; el piso y la mitad baja de cada nivel empujan directo abajo. Ensayos ISO 1496-1: 75 kN por costado y 150 kN por extremo, con factor 1,5
  const lat={rev:[],lin:[],tens:0,largoT:0};let peor=null;
  [...new Set(mods.map(m=>raiz(m.i)))].forEach(g=>{const ms=mods.filter(m=>raiz(m.i)==g);
    for(const dir of ['x','y'])for(let nv=0;nv<=Math.max(...ms.map(m=>m.n));nv++){const aca=ms.filter(m=>m.n==nv),sob=ms.filter(m=>m.n>=nv);if(!aca.length)continue;let cap=0,sin=0;const E=[];
      aca.forEach(m=>{const lon=(dir=='y')!=!!m.r;for(const c of lon?'ID':'FP'){const l=lon?m.L:A,cor=suma(m.cuts[c],k=>k.b-k.a)/l;if(cor>.5)sin++;const kk=(lon?75:150)/1.5*(cor>.5?0:1-cor);cap+=kk}for(const c of 'IDFP'){const lo='ID'.includes(c),l=lo?m.L:A,cor=suma(m.cuts[c],k=>k.b-k.a)/l,ex=lo==!m.r,p=ex?c=='D'||c=='P'?m.x1:m.x0:c=='D'||c=='P'?m.y1:m.y0;E.push({d:ex?'y':'x',p,k:(lo?75:150)/1.5*(cor>.5?0:1-cor)})}});
      const pm=m=>m.n>nv?m.kg+.25*m.uso:m.kg/2,Q=coef(S,sin?2:3)*suma(sob,pm)*G9,an=dir=='x'?Math.max(...sob.map(m=>m.y1))-Math.min(...sob.map(m=>m.y0)):Math.max(...sob.map(m=>m.x1))-Math.min(...sob.map(m=>m.x0)),al=Math.max(...sob.map(m=>m.z+m.H))+(S.techo=='sobre'?.35:0)-aca[0].z-aca[0].H/2,F=Math.max(Q,KW*CF*S.viento*an*al),pe=dir=='y'?['x0','x1']:['y0','y1'],mid=m=>(m[pe[0]]+m[pe[1]])/2,b0=Math.min(...sob.map(m=>m[pe[0]])),b1=Math.max(...sob.map(m=>m[pe[1]])),cs=suma(sob,m=>pm(m)*mid(m))/suma(sob,pm),Fw=KW*CF*S.viento*an*al,gS=giro(E,dir,cs,.1*(b1-b0)),gW=giro(E,dir,(b0+b1)/2,0),uG=cap>0?Math.max(...E.map((e,i)=>e.k>0?Math.max(Q*gS[i],Fw*gW[i])/e.k:0)):0,u0=F/Math.max(cap,.01),u=Math.min(9.99,Math.max(u0,uG)),gir=u0>0?u/u0-1:0;
      if(!peor||u>peor.u)peor={u,dir,F,cap,nv,gir,lon:aca.length==1?((dir=='y')!=!!aca[0].r?'a lo largo':'a lo ancho'):dir=='y'?'en el sentido frente a fondo':'de lado a lado',ms:aca}}});
  lat.peor=peor;lat.rev.push({nom:'Plancha de los containers',u:peor.u,det:`Lo más exigido: ${peor.ms.length>1?'containers':'container'} ${peor.ms.map(m=>m.i+1).join(', ')}, ${peor.lon}. Recibe ${f(peor.F,0)} kN y ${peor.cap<1?'todas esas caras están abiertas en más de la mitad de su ancho':`la plancha que queda resiste ${f(peor.cap,0)} kN${peor.gir>.02?`. El giro de la planta le suma ${f(peor.gir*100,0)} %`:''}`}`,con:'Se cortó demasiada plancha: reduce aberturas o agrega un marco rígido calculado.'});
  {const Cs=coef(S,S.arr=='si'&&!losa?3:2),Pt=(casa+.25*uso)*G9,al=bbz(mods)+(S.techo=='sobre'?.35:0),anc=Math.max(Math.max(...mods.map(m=>m.x1))-Math.min(...mods.map(m=>m.x0)),Math.max(...mods.map(m=>m.y1))-Math.min(...mods.map(m=>m.y0))),V={s:Cs*Pt,w:KW*CF*S.viento*anc*al};
   lat.lin=lineas(S,S.arr=='si'&&!losa?3:2,V.s,V.w);
   if(losa){const r=.25*(casa*G9+vLo*CONC*G9);lat.rev.push({nom:'Deslizamiento de la losa',u:Math.max(V.w,coef(S,3)*Pt)/(r+suma(mods.filter(m=>!m.n),()=>A)*.4*.4/2*31.4),det:'Roce bajo la losa y tierra contra su borde',con:'Agrega un diente de anclaje bajo la losa.'})}
   else{const a=apoyosLadera(S,Pz,ldr,A,V,jun.length,casa*G9/jun.length+kn,Math.max(...jun.map(p=>p.D+.25*p.V))+kn);lat.tens=a.tens;lat.largoT=a.largoT;lat.rev.push(...a.rev)}
   // levantamiento por sismo, por grupo de containers
   [...new Set(mods.map(m=>raiz(m.i)))].forEach(g=>{const ms=mods.filter(m=>raiz(m.i)==g),D=suma(ms,m=>m.kg)*G9,mo=Cs*suma(ms,m=>m.kg*G9*(m.z+m.H/2+hM)),x0=Math.min(...ms.map(m=>m.x0)),x1=Math.max(...ms.map(m=>m.x1)),y0=Math.min(...ms.map(m=>m.y0)),y1=Math.max(...ms.map(m=>m.y1)),na=jun.filter(p=>p.x>x0-.1&&p.x<x1+.1&&p.y>y0-.1&&p.y<y1+.1).length||4;
     for(const an of [x1-x0,y1-y0]){const v=(mo-.6*D*an/2)/an/(na/2);if(v>lev){lev=v;levSis=true}}})}
  // uniones soldadas: esquinas a su placa y piso con piso
  const nE=losa?mods.filter(m=>!m.n).length*4:jun.length,Fe=Math.hypot(1.2*Math.max(coef(S,losa?3:2)*(casa+.25*uso)*G9,KW*CF*S.viento*Math.max(Math.max(...mods.map(m=>m.x1))-Math.min(...mods.map(m=>m.x0)),Math.max(...mods.map(m=>m.y1))-Math.min(...mods.map(m=>m.y0)))*bbz(mods))/nE,Math.max(0,lev)),fij={u:0,det:'',esq:[Fe,Math.max(10,Math.ceil(Fe/FILETE))]};
  {const up=mods.filter(m=>m.n>0);if(up.length){const nP=suma(up,m=>m.pts.length),kg=suma(up,m=>m.kg+.25*m.uso)*G9,F=Math.max(coef(S,3)*kg,KW*CF*S.viento*suma(up,m=>m.L*m.H)),T=Math.max(0,F*(up[0].H/2)/A/(nP/2)-.6*suma(up,m=>m.kg)*G9/nP);fij.pis=Math.hypot(1.2*F/nP,T)}}
  av.push(...avisosLat(lat));
  if(lev>0)aviso(`${levSis?'Sismo':'Viento'}: puede levantar cada apoyo del borde con cerca de ${fp(Math.ceil(lev/G9/10)*10)} kg más de lo que retiene el peso de la casa. Ancla las esquinas a la fundación con pernos o placas soldadas, calculados.`);
  const bbx={x0:Math.min(...mods.map(m=>m.x0)),x1:Math.max(...mods.map(m=>m.x1)),y0:Math.min(...mods.map(m=>m.y0)),y1:Math.max(...mods.map(m=>m.y1)),z0:-S.hPil-ldr.desn,z1:Math.max(...mods.map(m=>m.z+m.H+(m.techo?.15+A*S.pend/100:0)),...cubs.map(c=>c.z+c.H+altCub(S,c).cum))};
  return{fij,lat,lad:ldr,av,mods,con,pasos,cubs,esc,cols,pil,aTc,aDk,aInt,aVid,aMuC,eI,U,hfMin,aPiso:area[0]+suma(cubs.filter(c=>c.cerr&&!c.n),c=>c.area),aAlt:area[1]+suma(cubs.filter(c=>c.cerr&&c.n),c=>c.area),aTab,nPI,refz,piezas:pz,compra,emp,aMur,aCie,aTe,aVi,aExt,kgT,kgE,ap:losa?[]:jun,Pz,losa,aLo,vLo,per,bb:bbx,pisos:Math.max(...mods.map(m=>m.n))+1,
    cg:{items,casa,fund,uso,nieve,total:casa+fund+uso+nieve,N:Nm,q,s:sg,u:q?sg/q:null,as,lev,grua:Math.max(...mods.map(m=>m.T.tara)),kgMax:Math.max(...mods.map(m=>m.kg))}};
}
// alturas del techo del espacio: sigue la pendiente de los sobretechos vecinos hasta una cumbrera al medio
export const altCub=(S,c)=>{const b=S.techo=='sobre'?.12+(A+S.alero)*S.pend/100:.12;return{b,cum:b+.06+c.w/2*Math.max(.04,S.pend/100)}};
export const esquinas=m=>[[0,0],[0,A],[m.L,0],[m.L,A]].map(([u,v])=>GL(m,u,v));
export function materiales(S,M){
  const k=1+S.merma/100,g=[],G=t=>{const o={t,i:[]};g.push(o);return(id,nom,c,u,det='')=>{if(c>1e-6)o.i.push({id,nom,c:['un','kg','sacos','L','tubos','planchas'].includes(u)?Math.ceil(c-1e-6):Math.ceil(c*10-1e-6)/10,u,det})}},cm=x=>f(x*100,0);
  let a=G('Containers');for(const t in TC){const n=M.mods.filter(m=>m.t==t).length;a('c'+t,`Container de ${TC[t].n}`,n,'un',`Exterior ${f(TC[t].L)} × ${f(A)} × ${f(TC[t].H)} m, cerca de ${fp(TC[t].tara)} kg vacío`)}
  a('flete','Traslado y montaje con grúa',M.mods.length,'un',`Mayor pieza vacía: ${fp(M.cg.grua)} kg`);
  a=G('Fundación');const {Pz:z}=paraMateriales(S,M.lad),na=M.ap.length,lar=M.lad.desn?`de ${f(z.largo+M.lad.hMin-M.lad.hProm)} a ${f(z.largo+M.lad.hMax-M.lad.hProm)} m, según la lámina de fundación`:'';
  const conc=(v,d)=>{v*=k;if(S.conc=='listo')return a('conc','Concreto premezclado',v,'m³',d);a('cem','Cemento en sacos de 25 kg',v*12,'sacos',`${d}. Para ${f(v,1)} m³ de concreto, a 300 kg por m³`);a('are','Arena',v*.5,'m³');a('gra','Grava',v*.8,'m³')};
  if(M.losa){conc(M.vLo,`Losa de 15 cm con bordes reforzados, ${f(M.aLo,1)} m²`);a('mal','Malla de acero electrosoldada',M.aLo*1.15,'m²');a('fe10','Barra de acero 10 mm',M.per*4*1.1,'m','Refuerzo de bordes');a('pol','Lámina de polietileno',M.aLo*1.1,'m²','Bajo la losa');a('grac','Grava compactada',M.aLo*.1*k,'m³','Capa de 10 cm')}
  else{if(S.tipoPil=='prefab')a('ppre',`Pilar prefabricado de concreto de ${cm(z.d)} × ${cm(z.d)} cm`,na,'un',`Largo ${lar||f(z.largo)+' m'}, cerca de ${fp(z.kgPieza)} kg cada uno`);conc(na*z.vConc,S.tipoPil=='prefab'?`Bases de ${cm(z.B)} × ${cm(z.B)} × ${cm(z.t)} cm`:`Pilares de Ø ${cm(z.d)} cm con base de ${cm(z.B)} × ${cm(z.B)} × ${cm(z.t)} cm`);
    if(S.tipoPil!='prefab'){a('mold',`Tubo de molde Ø ${cm(z.d)} cm`,na*z.largo*1.05,'m',lar);a('fe6','Barra de acero 6 mm para estribos',na*Math.ceil(z.largo/.2)*1,'m')}a('fe10','Barra de acero 10 mm',na*((S.tipoPil=='prefab'?0:4*(z.largo+z.t+.3))+6*z.B)*1.1,'m')}
  a('pla','Placa de acero de apoyo de 250 × 250 × 10 mm, con anclajes',M.losa?M.mods.filter(m=>!m.n).length*4:na,'un',`Cada esquina se suelda a su placa con ${M.fij.esq[1]} cm de cordón de 5 mm o más, o se aperna. Debe resistir ${f(M.fij.esq[0],0)} kN`);
  a=G('Cortes, uniones y refuerzos');
  for(const s in M.compra)if(s[0]=='T')for(const l of [...new Set(M.compra[s].bs.map(q=>q.cap))].sort((x,y)=>x-y))a(`m${s}-${l}`,`${NOM(s)} de ${f(l,1)} m`,M.compra[s].bs.filter(q=>q.cap==l).length,'un',`${f(KG(s),1)} kg/m`);
  const pc=suma(M.refz,r=>r.z>0?2*(r.w+r.h):r.w+2*r.h);a('dis','Disco de corte para metal',pc/3,'un',`${f(pc,1)} m de corte`);a('ele','Soldadura',pc*.35+M.mods.length*1.5,'kg','Estimada');a('zin','Pintura rica en zinc para cortes y soldaduras',pc/25,'L');
  const mc=suma(M.con,c=>c.j-c.i);a('tapj','Tapajuntas metálico entre containers',mc*2*k,'m','Techo y uniones verticales');a('sel','Sello de poliuretano',(mc*4+suma(S.vanos,v=>2*(v.w+v.h)))/6,'un','Cartuchos, 6 m cada uno');
  if(M.lat.tens)a('tens','Tensor de acero de 12 mm con tensor de ajuste y placas',M.lat.tens,'un',`Cerca de ${f(M.lat.largoT+.1)} m cada uno, en cruz entre apoyos`);
  const pu=M.mods.flatMap(m=>m.pts);a('uni','Unión entre pisos',pu.length,'un',`Soldada o con cierre para containers, una por punto de apoyo. Debe resistir ${f(M.fij.pis??0,0)} kN`);a('plp','Placa de 200 × 200 × 10 mm para pilares',pu.filter(p=>p.col||!p.esq).length*2,'un');
  if(M.aTe){a=G('Sobretecho');a('pan','Panel metálico de techo',M.aTe*k,'m²');const mt=M.mods.filter(m=>m.techo);a('cos','Costanera de perfil C 2x4x0,85 de 6 m',suma(mt,m=>4*m.lt)/6*k,'un','4 líneas por container');a('sop','Soporte metálico de sobretecho',suma(mt,m=>4*(Math.ceil(m.lt/1.5)+1)),'un','Soldado a la viga superior, cada 1,50 m');a('tor','Tornillo autoperforante con arandela',M.aTe*8*k,'un');a('can','Canaleta y bajada de agua',suma(mt,m=>m.lt+3),'m')}
  if(M.cubs.length){a=G('Espacios techados');a('panc','Panel metálico de techo entre containers',M.aTc*k,'m²');a('cosc','Costanera de perfil C 2x4x0,85 de 6 m para el espacio',suma(M.cubs,c=>(Math.ceil(c.w/1.1)+1)*c.lt)/6*k,'un');a('cumc','Cumbrera metálica',suma(M.cubs,c=>c.lt)*1.1,'m');a('tapc','Tapajuntas contra los containers',suma(M.cubs,c=>2*c.lt)*1.1,'m');
    a('deck','Tabla para terraza',M.aDk*k,'m²','Con separación de 5 mm entre tablas');a('terc','Tablero estructural de piso 18 mm (1,22 × 2,44 m)',M.aInt*k/2.977,'planchas','Piso del espacio interior');a('pisc','Piso terminado del espacio interior',M.aInt*k,'m²');a('aisc','Aislamiento de techo y piso del espacio interior',M.aInt*2*1.05,'m²',`${AISL[S.ais].n} de ${cm(S.eAis)} cm`);a('ciec','Cielo del espacio interior',M.aInt*k,'m²');
    a('vidc','Ventanal con puerta corredera',M.aVid,'m²','Cierre de frente y fondo');a('murc','Muro liviano aislado y revestido',M.aMuC*k,'m²')}
  a=G('Aislamiento');const aE=S.lado=='dentro'?M.aMur+M.aCie:M.aExt+M.aCie-M.aVi;a('ais',`${AISL[S.ais].n} de ${cm(S.eAis)} cm`,aE*(S.ais=='pur'?1.05:k),'m²','Muros y cielo');a('aisp','Aislamiento bajo el piso, 5 cm',M.mods.filter(m=>!m.n).reduce((s,m)=>s+m.L*A,0)*1.05,'m²','Por debajo, entre las vigas del container');
  if(S.lado=='dentro'&&S.ais!='pur')a('bar','Barrera de vapor',aE*1.1,'m²','Cara interior, con uniones selladas');
  if(S.lado=='fuera')a('rex','Revestimiento exterior con listones',(M.aExt-M.aVi)*k,'m²');
  a=G('Interior');for(const s in M.compra)if(s[0]!='T')for(const l of [...new Set(M.compra[s].bs.map(q=>q.cap))].sort((x,y)=>x-y))a(`m${s}-${l}`,`${NOM(s)} de ${f(l,1)} m`,M.compra[s].bs.filter(q=>q.cap==l).length,'un');
  const nb=M.mods.flatMap(m=>m.amb).filter(o=>o.k=='bano'),nk=M.mods.flatMap(m=>m.amb).filter(o=>o.k=='cocina'),aH=suma(nb,o=>2*(o.u1-o.u0+o.v1-o.v0)*2.3-1.6);
  const us=t=>(S.lado=='dentro'?(S.int==t?M.aMur:0)+(S.rcie==t?M.aCie:0):0)+(S.rtab==t?Math.max(0,M.aTab*2-aH):0),aSe=us('tabla');compraInt(a,S,us('quila'),us('barro'),.6,k);a('yes','Plancha de yeso-cartón de 1,20 × 2,40 m',Math.max(0,aSe)*k/2.88,'planchas','Muros, cielo y tabiques secos');a('yeh','Plancha resistente a la humedad de 1,20 × 2,40 m',aH*k/2.88,'planchas','Muros de baño');
  if(M.aTab>0)a('ait','Lana mineral para tabiques',M.aTab*k,'m²');a('epo','Sellador epóxico para el piso original',M.aCie*2/8,'L','Dos manos. El piso de un container usado puede tener pesticidas');a('pis','Piso terminado',M.aCie*k,'m²');a('gua','Guardapolvo',suma(M.mods,m=>2*(m.e1-m.e0+m.v1-m.v0))*k,'m');a('pin','Pintura interior',(Math.max(0,aSe)+aH)*2/10,'L','Dos manos');
  a=G('Puertas y ventanas');const cu={};S.vanos.filter(v=>v.t!='abierto').forEach(v=>{const id=`${v.t}-${v.w}-${v.h}`;(cu[id]=cu[id]||{v,n:0}).n++});Object.entries(cu).forEach(([id,{v,n}])=>a(id,`${v.t=='puerta'?'Puerta exterior':'Ventana'} de ${f(v.w)} × ${f(v.h)} m`,n,'un'));
  a('pint','Puerta interior',M.nPI+S.pasos.filter(p=>p.p).length,'un');
  a=G('Baño, cocina e instalaciones');a('ban','Juego de baño: inodoro, lavamanos y ducha',nb.length,'un');a('coc','Mueble de cocina con cubierta',suma(nk,o=>Math.min(3,o.u1-o.u0-.1)),'m');a('ele2','Puntos eléctricos',Math.ceil(M.aCie/3),'un','Estimados. Todo el metal debe conectarse a tierra');a('agu','Red de agua y desagüe por baño y cocina',nb.length+nk.length,'un');
  M.esc.forEach(e=>a('esc'+e.n,`Escalera exterior metálica al piso ${e.n+1}`,1,'un',`${e.np} peldaños para subir ${f(e.alto)} m, con descanso y baranda`));
  a=G('Exterior');if(S.lado=='dentro'){a('lij','Lija y limpieza de óxido',M.aExt,'m²');a('ant','Anticorrosivo',M.aExt/9,'L','Una mano');a('pex','Esmalte exterior',M.aExt*2/9,'L','Dos manos')}else a('ant','Anticorrosivo',M.aExt/9,'L','Una mano, antes de cubrir');
  return g.filter(o=>o.i.length);
}
export const DATOS=['nombre','cotas','cotasPl','color','lado','ais','eAis','str','hmin','techo','pend','alero','tipoPil','dPil','hPil','desn','bajaA','conc','suelo','qSuelo','viento','nieve','zsis','tsis','qPiso','disp','merma'];
export function desdeModelo(mo,S){const n=clon(DEF);DATOS.forEach(k=>n[k]=clon(S[k]));Object.assign(n,{base:.5,ePil:.6},clon(mo.s));return corrige(n)}
export const REC0=()=>[R('dorm',3.2),R('bano',2.2,{pas:1}),R('estudio',3)];
export function corrige(S0){
  let S=clon(S0),m=modelo(S,true);
  S.mods.forEach((q,i)=>{if(m.mods[i].hf<S.hmin-.001&&!q.t.endsWith('HC'))q.t+='HC'});m=modelo(S,true);
  const ok=(v,i)=>{const n=modelo(S,true),q=n.mods[v.m],l='ID'.includes(v.c)?q.L:A,a=v.x-v.w/2,b=v.x+v.w/2,z=v.t=='ventana'?v.z:0;
    if(a<.2-1e-6||b>l-.2+1e-6||z+v.h>q.T.hi-.08)return false;
    if(q.cuts[v.c].some(k=>k.vano!==i&&k.a<b+.08&&a<k.b+.08&&z<k.z+k.h+.08&&k.z<z+v.h+.08))return false;
    const loc=g=>('ID'.includes(v.c)==!q.r)?g-q.y0:g-q.x0;if((q.vec[v.c]||[]).some(t=>a<loc(t.j)-.02&&b>loc(t.i)+.02))return false;
    if(n.pil.some(p=>p.q.i==v.m&&p.c==v.c&&a-.13<p.s&&b+.13>p.s))return false;
    return!('ID'.includes(v.c)&&q.tab.some(t=>!t.lon&&t.u+TAB>a+.02&&t.u<b-.02))};
  S.mods.forEach((q,i)=>{const e=m.mods[i];if(q.n&&!q.pil&&m.av.some(a=>a.t.startsWith(`El container ${i+1} `)&&/aire|vuelca|sobresale/.test(a.t)))q.pil=1});m=modelo(S,true);
  // pasos: buscar un lugar sin tabiques ni pilares
  S.pasos.forEach((p,i)=>{const mal=m=>m.av.some(a=>a.t.includes(`paso ${i+1} `)&&!/sin efecto/.test(a.t)),c=m.con.find(c=>c.a.i==Math.min(p.a,p.b)&&c.b.i==Math.max(p.a,p.b));if(!c||!mal(m))return;const o={...p},l=c.j-c.i;
    for(const w of [o.w,o.w*.75,o.w*.5].map(red))for(let k=0;k<=l/.2;k++)for(const s of k?[1,-1]:[1]){p.w=Math.max(.7,Math.min(w,red(l-.45)));p.x=red(o.x+s*k*.2);if(p.x-p.w/2<.2||p.x+p.w/2>l-.2)continue;const q=modelo(S,true);if(!mal(q)){m=q;return}}Object.assign(p,o)});
  S.vanos.forEach((v,i)=>{if(!S.mods[v.m]||ok(v,i))return;const o={...v},q=m.mods[v.m];for(const cara of [o.c,...'DIFP'.replace(o.c,'')]){Object.assign(v,o,{c:cara});const l='ID'.includes(cara)?q.L:A;
    v.w=Math.min(v.w,red(l-.42));if(v.t!='ventana')v.h=Math.min(v.h,red(q.T.hi-.1));else{const mx=red(q.T.hi-.1);v.h=Math.min(v.h,mx-.3);if(v.z+v.h>mx)v.z=red(mx-v.h)}
    for(const w of [v.w,v.w*.85,v.w*.7,v.w*.55].map(red)){if(w<.4)continue;v.w=w;for(let k=0;k<=l/.1;k++)for(const s of k?[1,-1]:[1]){v.x=red(o.x+s*k*.1);if(v.x-w/2>=.2&&v.x+w/2<=l-.2&&ok(v,i))return}}}Object.assign(v,o)});
  m=modelo(S,true);
  if(!m.losa){if(m.Pz.t>S.ePil-.05)S.ePil=red(m.Pz.t+.1);if(m.cg.q)for(let b=S.base;b<=1.5&&m.cg.u>1;b=red(b+.05)){S.base=b;const t=pilote(S).t;S.ePil=Math.max(S.ePil,red(t+.1));m=modelo(S,true)}}
  // plancha: angostar de a poco la ventana más ancha de las caras que frenan el empuje
  for(let i=0;i<25&&m.lat.peor.u>1;i++){const p=m.lat.peor,o=S.vanos.filter(v=>v.t=='ventana'&&v.w>.65&&p.ms.some(q=>q.i==v.m&&((p.dir=='y')!=!!q.r?'ID':'FP').includes(v.c))).sort((a,b)=>b.w-a.w)[0];if(!o)break;o.w=red(Math.max(.6,o.w-.15));m=modelo(S,true)}
  if(!m.losa&&m.cg.q&&uLat(m.lat,FUNDA)>1){let mejor=null;
    for(const arr of S.arr=='si'?['si']:['no','si'])for(const mas of [0,.2,.4])for(let b=S.base;b<=1.5001;b=red(b+.1)){const c={...S,arr,base:b};c.ePil=red(Math.max(S.ePil,pilote(c).t+.1)+mas);const k=modelo(c,true),falta=Math.max(0,uLat(k.lat,FUNDA)-1),t=k.cg.fund*.01+(arr=='si'?20:0)+(falta?1e5+falta*1e3:0);if(!mejor||t<mejor.t)mejor={t,c};if(!falta)break}
    S=mejor.c}
  return modelo(S,true).av.length>modelo(S0,true).av.length?clon(S0):S;
}
export function difiere(a,b){const o=[];b.mods.forEach((m,i)=>{if((a.mods[i].pil||0)!=(m.pil||0))o.push(`Container ${i+1}: con pilares hasta el suelo`);if(a.mods[i].t!=m.t)o.push(`Container ${i+1}: ${TC[a.mods[i].t].n} → ${TC[m.t].n}`)});
  for(const [k,t] of [['base','Base de apoyo'],['ePil','Profundidad']])if(a[k]!=b[k])o.push(`${t}: ${f(a[k])} → ${f(b[k])} m`);
  if(a.arr!=b.arr)o.push('Se agregan tensores entre apoyos');
  b.pasos.forEach((q,i)=>{const p=a.pasos[i];if(p.x!=q.x||p.w!=q.w)o.push(`Paso ${i+1}: ${f(q.w)} m de ancho, reubicado`)});
  b.vanos.forEach((q,i)=>{const p=a.vanos[i],t=q.t=='puerta'?'Puerta':q.t=='ventana'?'Ventana':'Abertura';if(p.w!=q.w||p.h!=q.h)o.push(`${t} del container ${q.m+1}: ${f(p.w)} × ${f(p.h)} → ${f(q.w)} × ${f(q.h)} m`);else if(p.x!=q.x||p.z!=q.z||p.c!=q.c)o.push(`${t} de ${f(q.w)} × ${f(q.h)} m del container ${q.m+1}: reubicada`)});return o}
export const txMods=S=>Object.entries(S.mods.reduce((a,m)=>(a[m.t]=(a[m.t]||0)+1,a),{})).map(([t,n])=>`${n} de ${TC[t].n}`).join(', ');
