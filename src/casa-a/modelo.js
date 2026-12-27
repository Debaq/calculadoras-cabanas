/** Casa en A: datos, cálculo, materiales y corrección automática. No depende de la pantalla. */
import { compraInt, kgCara } from '../comun/interior';
import { conPropias } from '../comun/tengo';
import { empalma, repartir } from '../comun/cortes';
import { G as G9, admisible, hundimiento, pilote } from '../comun/suelo';
import { ARR, CF, CLAV, FUNDA, KW, avisosLat, coef, corteTablero, giro, lineas, uLat } from '../comun/lateral';
import { CORTA, corte, cuantos, fijas, revFijas } from '../comun/fijaciones';
import { uViga } from '../comun/viga';
import { ACERO, CLAVES, NOM, SECS, STD, VIGASA, esA, resiste } from '../comun/secciones';
import { TIPOS, matPilotes } from '../comun/fundacion';
import { apoyosLadera, avisosLadera, ladera, pandeoPoste, paraMateriales } from '../comun/ladera';
import { clon, f, fp, red, suma } from '../comun/util';

export { ACERO, CLAVES, NOM, SECS, STD, VIGASA, esA };
export const uDe=k=>!esA(k)?k:k=='A4'?'U4':k=='A8'?'U8':k=='A10'?'A10':'U6';
export const LARGOS={m:[2.4,3.2,4,4.8,6,7.2],a:[3,4,6]};
export const JUEGOS={madera:{n:'Madera',s:{secPar:'2x10',secAlt:'2x8',secPan:'2x4',secPiso:'2x6',secMae:'2x10'}},mixta:{n:'Mixta',s:{secPar:'A6c',secAlt:'A6b',secPan:'A4',secPiso:'2x6',secMae:'2x10'}},acero:{n:'Acero',s:{secPar:'A6c',secAlt:'A6b',secPan:'A4',secPiso:'A6b',secMae:'A8'}}};
export const alto=(S,k)=>(esA(k)?ACERO[k].h:STD[S.std].h[k])/1000;
export const hay=(S,k)=>(S.disp[k]||[]).length>0||S.stock.some(x=>x.s==k&&x.n>0);
export { TIPOS };
export const TABLERO=1.22*2.44;
export const ESP_PISO=0.018;
export const DEF={
  nombre:'Mi casa en A',cotas:true,cotasPl:true,W:6,H:5.2,L:8,hl:2.4,La:4,dist:'dorm',Dz:2.6,wb:2.2,xEsc:-0.35,
  std:'cl',secPar:'2x10',capas:1,sep:0.6,secPiso:'2x6',secAlt:'2x8',secMae:'2x10',secPan:'2x4',capasAlt:1,nb:4,sepPil:1.6,
  disp:{'2x2':[3.2],'2x4':[3.2],'2x6':[3.2],'2x8':[3.2],'2x10':[3.2],A4:[6],A6a:[6],A6b:[6],A6c:[6],A8:[6],A10:[],U4:[3,6],U6:[6],U8:[6]},stock:[],otros:[],
  dPil:0.25,base:0.65,suelo:'nose',qSuelo:0,viento:0.7,nieve:0.5,zsis:'3',tsis:'E',arr:'si',clav:'150',
  tipoPil:'concreto',hPil:0.5,ePil:0.6,desn:0,bajaA:'P',conc:'obra',largos:'3.2, 4.0, 4.8, 6.0',
  T:1.5,af:0.6,at:0.3,cub:'metal',anchoPanel:0.9,
  qPiso:2.5,qAlt:2,qTecho:1.2,E:8000,fb:7,
  merma:10,hm:1.5,rollo:30,paq:10,caja:3,clar:[],int:'tabla',rcie:'tabla',rtab:'tabla',eBarro:.04,
  vanos:[
    {c:'F',t:'puerta',w:1.8,h:2.1,z:0,x:0},
    {c:'F',t:'ventana',w:0.9,h:0.9,z:2.75,x:0},
    {c:'P',t:'ventana',w:1,h:1,z:1,x:0.9},
    {c:'P',t:'ventana',w:0.5,h:0.5,z:1.5,x:-1.1},
    {c:'P',t:'ventana',w:0.8,h:0.8,z:2.8,x:0}
  ]
};
export const VT=(y,z,lados='ID')=>[...lados].map(lado=>({lado,w:.5,h:1,z,y}));
export const MODELOS=[
 {id:'refugio',n:'Refugio',d:'Un ambiente',s:{W:4.5,H:3.9,L:5,La:0,dist:'libre',T:1.2,af:.5,at:.2,secPar:'2x8',nb:3,base:.5,clar:[],
  vanos:[{c:'F',t:'puerta',w:.9,h:2.05,z:0,x:0},{c:'P',t:'ventana',w:1.2,h:1,z:.9,x:0}]}},
 {id:'pareja',n:'Pareja',d:'Dormitorio y altillo',s:{}},
 {id:'familiar',n:'Familiar',d:'Dormitorio y altillo grande',s:{W:7,H:6.3,L:10,hl:2.5,La:6,Dz:3.4,wb:2.6,xEsc:-.4,T:2,secPiso:'2x6',nb:4,clar:VT(7.5,3.3),
  vanos:[{c:'F',t:'puerta',w:1.8,h:2.1,z:0,x:0},{c:'F',t:'ventana',w:.6,h:1.1,z:.9,x:-1.45},{c:'F',t:'ventana',w:.6,h:1.1,z:.9,x:1.45},{c:'F',t:'ventana',w:1.2,h:1.1,z:2.8,x:0},
   {c:'P',t:'ventana',w:1.2,h:1,z:1,x:1.1},{c:'P',t:'ventana',w:.5,h:.5,z:1.5,x:-1.5},{c:'P',t:'ventana',w:1,h:1,z:3,x:0}]}},
 {id:'grande',n:'Grande',d:'Altillo completo',s:{W:8,H:7.2,L:12,hl:2.55,La:12,Dz:4,wb:3,xEsc:-.4,T:2.5,nb:5,clar:[...VT(4,3.4),...VT(9.5,3.4)],
  vanos:[{c:'F',t:'puerta',w:1.8,h:2.1,z:0,x:.6},{c:'F',t:'ventana',w:.7,h:1.1,z:.9,x:-1.6},{c:'F',t:'ventana',w:1.4,h:1.2,z:3.1,x:0},
   {c:'P',t:'ventana',w:1.4,h:1,z:1,x:1.3},{c:'P',t:'ventana',w:.5,h:.5,z:1.45,x:-1.6},{c:'P',t:'ventana',w:1.2,h:1.1,z:3.1,x:0}]}}
];
export function completa(x){const o={...clon(DEF),...x,clar:x.clar||[],stock:x.stock||[],otros:x.otros||[]};if(!x.disp&&x.largos&&x.largos!=DEF.largos){const l=String(x.largos).split(/[,;]\s+|;|\s+/).map(t=>parseFloat(t.replace(',','.'))).filter(v=>v>=1&&v<=15).sort((a,b)=>a-b);if(l.length)SECS.forEach(k=>o.disp[k]=[...l])}o.disp={...clon(DEF.disp),...o.disp};return o}
export const MAD=500;
export function cargas(S,m){
  const hM=m.lad.hMax,P=pilote({...S,hPil:hM}),vol=k=>suma(m.piezas.filter(p=>k.includes(p.nom)),p=>p.n*p.l*m.kgm(p.s));
  const piso=['Viga maestra (doble)','Viga de piso','Borde lateral de piso','Bloqueo entre vigas de piso','Zanca de escalera','Peldaño'],fach=['Solera inferior','Solera inclinada','Pie derecho','Jamba de vano','Dintel de vano (doble)','Alféizar','Pie derecho de tabique','Solera de tabique'];
  const mad=suma(m.piezas,p=>p.n*p.l*m.kgm(p.s)),mp=vol(piso),mf=vol(fach),mt=mad-mp-mf;
  const aT=m.aTecho-m.aClar,aV=suma(S.vanos,v=>v.w*v.h),aF=Math.max(0,S.W*S.H-aV),aFi=Math.max(0,m.Wi*m.Hi-aV),aTi=Math.max(0,m.Wi/m.cos*S.L-m.aClar),A=S.W*S.L;
  const kI=kgCara(S,S.int)+3,kT=kgCara(S,S.rcie)+3,kB=2*kgCara(S,S.rtab),lis=aT/(S.cub=='metal'?.6:S.cub=='paja'?.3:.4)*m.b*m.b*MAD,cub=aT*({metal:6,teja:12,madera:18,paja:40}[S.cub]+.3)+lis,inst=m.aPiso*15;
  // kg por zona: techo, altillo, piso y fachadas
  const techo=mt*1.03+aT*7.2+cub+aTi*kT+m.aClar*35,alt=m.aAlt*20,suelo=mp*1.03+A*(11.7+3)+m.aPiso*8+S.W*S.T*14,fac=mf*1.03+aF*(7.2+11)+aV*30+aFi*kI+m.tabArea*kB+inst;
  const items=[['Estructura de madera y acero',mad*1.03],['Tableros de techo, fachadas y pisos',aT*7.2+aF*7.2+A*11.7+m.aAlt*11.7],['Cubierta y listones',cub],['Aislamiento y revestimiento interior',aTi*kT+aFi*kI+A*3+m.tabArea*kB],['Fachadas, puertas y ventanas',aF*11+aV*30+m.aClar*35],['Piso terminado y terraza',(m.aPiso+m.aAlt)*8+S.W*S.T*14+m.aAlt*.3],['Cocina, baño e instalaciones',inst]];
  const casa=techo+alt+suelo+fac,fund=paraMateriales(S,m.lad).Pz.kg*m.npil,qp=Math.max(0,S.qPiso-.5),qa=Math.max(0,S.qAlt-.5);
  const uso=(qp*S.W*m.Lpl+qa*m.aAlt)/G9,nieve=S.nieve*S.W*m.LR/G9;
  // carga por metro de viga maestra, kN/m
  const qD=(suelo/(S.W*m.Lpl)+fac/A)*G9,tr=m.sepMae,lz=m.luzPil,kp=P.kg*G9,kn=(P.kg-P.vEnt*1600)*G9; // kn: descuenta la tierra que el concreto reemplaza
  const dT=(techo/2/S.L+(m.La?alt/2/m.La:0))*G9,dB=dT+qD*tr/2,vB=qp*tr/2+(m.La?qa*m.wl/2:0),nB=S.nieve*S.W*m.LR/S.L/2;
  const Fv=S.viento*S.H*m.LR,wB=Fv*(S.H/2+ESP_PISO+m.h(S.secPiso)+m.h(S.secMae)+hM)/S.W/m.Lpl;
  const borde=Math.max(dB+vB,dB+nB,dB+.75*(vB+nB+wB))*lz+kn,centro=S.nb>2?(qD+qp)*tr*lz+kn:0;
  const N=Math.max(borde,centro),q=admisible(S),s=N/P.area,B=Math.sqrt(P.area),as=x=>hundimiento(x/P.area,B,S.suelo); // mm
  const base1=q>0?Math.ceil(Math.sqrt(N/q*(S.tipoPil=='madera'?4/Math.PI:1))*20-1e-6)/20:null;
  // sismo: el tramo sobre pilotes sueltos (R = 2) o con tensores (R = 3) mueve toda la casa más un cuarto del uso
  const C=coef(S,S.arr=='si'?3:2),pesoS=casa+.25*uso,hp=ESP_PISO+m.h(S.secPiso)+m.h(S.secMae)+hM,vol2=C*G9*(techo*(S.H*.42+hp)+(alt+.25*qa*m.aAlt/G9)*(S.hl+hp)+fac*(S.H/3+hp)+(suelo+.25*qp*S.W*m.Lpl/G9)*hp),wBs=vol2/S.W/m.Lpl;
  const levW=.6*wB*lz-.6*(dB*lz+kp),levS=wBs*lz-.6*(dB*lz+kp),lev=Math.max(levW,levS);
  return{P,items,casa,fund,uso,nieve,total:casa+fund+uso+nieve,borde,centro,N,q,s,u:q>0?s/q:null,as:as(N),dif:Math.abs(as(borde)-as(centro||borde)),base1,lev,porSismo:levS>levW,empuje:Fv,Vs:C*pesoS*G9,Nper:casa*G9/m.npil+kn,Nsis:(dB+.25*vB+wBs)*lz+kn,arriba:(techo+alt+fac+.25*qa*m.aAlt/G9)*G9};
}
export function comparaPilotes(S,m){return TIPOS.map(([k,n])=>{let c=null,ok=false,B=.3;for(;B<=(k=='dado'?.6:1.2)+.001;B+=.05){c=cargas({...S,tipoPil:k,base:B},m);if(c.u!==null&&c.u<=1){ok=true;break}}return{k,n,B,ok,c}})}
export const UNIR=new Set(['Par','Par de alero','Refuerzo de par','Viga de altillo','Tirante superior','Zanca de escalera','Pie derecho','Pie derecho de tabique','Jamba de vano','Viga de piso','Viga maestra (doble)','Cabezal de ventana de techo','Dintel de vano (doble)']);
export function modelo(S,rapido){
  const st=STD[S.std],b=st.b/1000,h=k=>alto(S,k),kgm=k=>esA(k)?ACERO[k].kg:b*h(k)*MAD,av=[];
  const error=t=>av.push({n:'error',t}),aviso=t=>av.push({n:'aviso',t});
  const th=Math.atan2(2*S.H,S.W),sin=Math.sin(th),cos=Math.cos(th),tan=Math.tan(th),grados=th*180/Math.PI;
  const d=h(S.secPar),Wi=S.W-2*d/sin,Hi=S.H-d/cos;
  const anchoInt=z=>Math.max(0,Wi*(1-z/Hi)), anchoExt=z=>Math.max(0,S.W*(1-z/S.H)), altInt=x=>Math.max(0,(Wi/2-Math.abs(x))*tan);
  const Lp=(S.W/2-b/2)/cos;                       // borde exterior del par
  const n=Math.ceil((S.L-b)/S.sep-1e-6)+1,sep=(S.L-b)/(n-1),ys=Array.from({length:n},(_,i)=>i*sep);
  // altillo
  const cabe=Hi-S.hl>=.6,y0a=S.L-Math.min(S.La,S.L),yAlt=S.La>0&&cabe?ys.reduce((a,y)=>Math.abs(y-y0a)<Math.abs(a-y0a)?y:a,0):S.L,La=S.L-yAlt,dj=h(S.secAlt),zbAlt=S.hl-ESP_PISO-dj,wl=La?anchoInt(S.hl):0;
  const ysAlt=La?ys.filter(y=>y>=yAlt-.02):[];
  if(S.La>0&&!cabe)error('El altillo queda demasiado cerca de la cumbrera y se omitió del cálculo. Bájalo o aumenta la altura de la casa.');
  // tirante superior
  const zt=La?Math.min(S.hl+2,Hi-.35):Hi*.66;
  // piso
  const kj=Math.ceil(sep/.61-1e-6),sj=sep/kj,Lpl=S.L+S.T,nj=(n-1)*kj+1,njT=S.T>0?Math.ceil(S.T/Math.min(sj,.5)-1e-6):0;
  const yj=[...Array.from({length:njT},(_,i)=>-S.T+i*S.T/njT),...Array.from({length:nj},(_,i)=>i*sj)];
  const npl=Math.ceil(Lpl/S.sepPil-1e-6)+1,npil=npl*S.nb,luzPil=Lpl/(npl-1),sepMae=S.W/(S.nb-1);
  // escalera
  const run=S.hl/Math.tan(55*Math.PI/180),yTop=Math.max(yAlt,Math.min(run+1.1,S.L)),pel=Math.ceil(S.hl/.21),anEsc=.7,hueco=yTop>yAlt+.01;
  const zonas=S.dist!='libre',Dz=zonas?Math.min(S.Dz,S.L-1):0,hTab=La?zbAlt:Math.min(2.4,Hi*.8),xdiv=-Wi/2+S.wb;
  // áreas
  const sTir=esA(S.secPar)?'A6a':'2x6',sTab=esA(S.secPan)?'A4':'2x4';
  const m={st,b,h,kgm,sTir,sTab,th,sin,cos,tan,grados,d,Wi,Hi,anchoInt,anchoExt,altInt,Lp,n,sep,ys,La,dj,zbAlt,wl,yAlt,ysAlt,zt,kj,sj,Lpl,yj,npl,npil,luzPil,sepMae,run,yTop,pel,anEsc,hueco,zonas,Dz,hTab,xdiv,av};
  m.lad=ladera(S,{x0:-S.W/2,x1:S.W/2,y0:-S.T,y1:S.L},Array.from({length:npil},(_,i)=>({x:-S.W/2+.08+Math.floor(i/npl)*(S.W-.16)/(S.nb-1),y:-S.T+.08+i%npl*(Lpl-.16)/(npl-1)})));
  m.aPiso=Wi*S.L; m.aPisoUtil=anchoInt(S.hm)*S.L; m.aAlt=La?wl*La-(hueco?anEsc*run:0):0; m.aAltUtil=La?anchoInt(S.hl+S.hm)*La:0;
  m.LR=S.L+S.af+S.at; m.aTecho=2*(S.W/2/cos)*m.LR;
  // entramado de fachadas
  m.entr={};
  for(const c of ['F','P']){
    const vs=S.vanos.filter(v=>v.c==c),pz=[];
    const alto=x=>altInt(x)-b-b/cos;
    const poner=(x,z0,z1,k,propio)=>{let tr=[[z0,z1]];
      for(const v of vs)if(v!==propio&&Math.abs(x-v.x)<v.w/2+b){const a=v.z-b,z=v.z+v.h+h(S.secPan);
        tr=tr.flatMap(([p,q])=>[[p,Math.min(q,a)],[Math.max(p,z),q]]).filter(([p,q])=>q-p>.1)}
      tr.forEach(([p,q])=>pz.push({x,z0:p,z1:q,k}))};
    const paso=.6,k=Math.floor((Wi/2-.1)/paso);
    for(let i=-k;i<=k;i++){
      const x=i*paso,H=alto(x);if(H<.15)continue;
      if(vs.some(v=>Math.abs(Math.abs(x-v.x)-v.w/2)<b*1.6))continue;      // lo reemplaza la jamba
      poner(x,b,b+H,'Pie derecho');
    }
    vs.forEach(v=>{for(const s of [-1,1]){
      const x=v.x+s*(v.w/2+b*1.5),H=alto(x);if(H>.15)poner(x,b,b+H,'Pie derecho',v);
      poner(v.x+s*(v.w/2+b*.5),b,Math.max(v.z+v.h,b+.1),'Jamba de vano',v)}});
    m.entr[c]=pz;
    // validación de vanos
    vs.forEach(v=>{
      const lado=Math.max(Math.abs(v.x-v.w/2),Math.abs(v.x+v.w/2)),nom=`${v.t=='puerta'?'La puerta':'La ventana'} de ${f(v.w)} × ${f(v.h)} m de la fachada ${c=='F'?'frontal':'posterior'}`;
      if(altInt(lado)<v.z+v.h+.04)error(`${nom} no cabe bajo la inclinación del techo. Redúcela, bájala o acércala al centro.`);
      else if(La&&(c=='P'||La>=S.L-.05)&&v.z<S.hl&&v.z+v.h>zbAlt)aviso(`${nom} cruza el piso del altillo.`);
    });
    for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++){const a=vs[i],e=vs[j];
      if(Math.abs(a.x-e.x)<(a.w+e.w)/2&&a.z<e.z+e.h&&e.z<a.z+a.h)error(`Hay dos aberturas superpuestas en la fachada ${c=='F'?'frontal':'posterior'}.`)}
  }
  // ventanas de techo
  const bp=b*S.capas,libre=sep-bp;m.libre=libre;
  m.clar=S.clar.map(c=>{
    const o={...c,u0:c.z/sin,cort:[]};o.u1=o.u0+c.h;o.zt=o.u1*sin;
    if(c.w<=libre+.001){let i=Math.round((c.y-bp/2)/sep-.5);i=Math.max(0,Math.min(n-2,i));o.y0=ys[i]+bp;o.y1=ys[i+1];o.y=(o.y0+o.y1)/2}
    else{o.cort=ys.map((y,i)=>i).filter(i=>ys[i]<c.y+c.w/2+.02&&ys[i]+bp>c.y-c.w/2-.02);const a=o.cort[0]??1,z=o.cort[o.cort.length-1]??1;o.y0=ys[Math.max(0,a-1)]+bp;o.y1=ys[Math.min(n-1,z+1)]}
    return o});
  m.clar.forEach((c,i)=>{const nom=`La ventana de techo ${i+1}`;
    if(c.cort.includes(0)||c.cort.includes(n-1)||c.y-c.w/2<0||c.y+c.w/2>S.L)error(`${nom} queda muy cerca de una fachada. Muévela hacia el centro.`);
    else if(c.cort.length)aviso(`${nom} corta ${c.cort.length} ${c.cort.length==1?'par':'pares'}. El refuerzo necesita diseño estructural. Hasta ${f(Math.floor(libre*100)/100)} m de ancho cabe entre pares sin cortar.`);
    if(c.zt>S.H-d/cos-.1)error(`${nom} llega demasiado cerca de la cumbrera. Bájala o acórtala.`);
    if(La&&c.y>yAlt&&c.z<S.hl&&c.zt>zbAlt)aviso(`${nom} cruza el piso del altillo.`);
    if(m.clar.some((e,j)=>j>i&&e.lado==c.lado&&Math.abs(e.y-c.y)<(e.w+c.w)/2&&e.u0<c.u1&&c.u0<e.u1))error('Hay dos ventanas de techo superpuestas.')});
  m.aClar=suma(m.clar,c=>c.w*c.h);
  // piezas de madera
  const pz=[],add=(s,nom,c,l,corte='Recto',x={})=>{if(c>0&&l>.05)pz.push({s,nom,n:c,l:Math.ceil(l*1000-1e-6)/1000,corte,...x})};
  add(S.secPar,'Par',2*n*S.capas,Lp,`${f(grados,1)}° arriba, ${f(90-grados,1)}° abajo`);
  const vol=(S.af>.15)+(S.at>.15); add(sTir,'Par de alero',2*vol,Lp,`${f(grados,1)}° arriba, ${f(90-grados,1)}° abajo`);
  add(S.secPar,'Cumbrera',1,m.LR);
  add(sTir,'Tirante superior',n,anchoExt(zt),`${f(90-grados,1)}° en ambos extremos`);
  m.clar.forEach(c=>{add(S.secPar,'Cabezal de ventana de techo',c.cort.length?4:2,c.y1-c.y0);if(c.cort.length)add(S.secPar,'Refuerzo de par',2,Lp,`${f(grados,1)}° arriba, ${f(90-grados,1)}° abajo`)});
  add(S.secMae,'Viga maestra (doble)',S.nb,Lpl,'Recto',{paso:luzPil});add(S.secMae,'Viga maestra (doble)',S.nb,Lpl,'Recto',{paso:luzPil,alt:1});
  add(S.secPiso,'Viga de piso',Math.ceil(yj.length/2),S.W-2*b,'Recto',{paso:sepMae});add(S.secPiso,'Viga de piso',Math.floor(yj.length/2),S.W-2*b,'Recto',{paso:sepMae,alt:1});
  add(uDe(S.secPiso),'Borde lateral de piso',2,Lpl);
  add(S.secPiso,'Bloqueo entre vigas de piso',Math.max(0,S.nb-2)*(nj-1),sj-b);
  if(La){add(S.secAlt,'Viga de altillo',ysAlt.length*S.capasAlt,anchoExt(zbAlt),`${f(90-grados,1)}° en ambos extremos`);
    add('2x8','Zanca de escalera',2,Math.hypot(S.hl,run),'Según pendiente de 55°');add('2x8','Peldaño',pel-1,anEsc-2*b)}
  for(const c of ['F','P']){
    const cu={};m.entr[c].forEach(p=>{const k=p.k+'|'+f(p.z1-p.z0);cu[k]=cu[k]||{p,n:0};cu[k].n++});
    Object.values(cu).forEach(({p,n})=>add(S.secPan,p.k,n,p.z1-p.z0,p.k=='Pie derecho'?'Bisel superior según techo':'Recto'));
    add(uDe(S.secPan),'Solera inferior',1,Wi);add(uDe(S.secPan),'Solera inclinada',2,Wi/2/cos);
    S.vanos.filter(v=>v.c==c).forEach(v=>{add(S.secPan,'Dintel de vano (doble)',2,v.w+2*b);if(v.z>0)add(S.secPan,'Alféizar',1,v.w)});
  }
  m.tabArea=0;
  if(zonas){
    const med=Math.min(Wi/2,(Hi-hTab)/tan),aT=Wi*hTab-Math.pow(Wi/2-Math.max(0,(Hi-hTab)/tan),2)*tan;
    const hD=Math.min(hTab,altInt(xdiv));m.tabArea=Math.max(0,aT)+hD*Dz;
    const cu={};for(let x=-Math.floor(Wi/2/.6)*.6;x<Wi/2;x+=.6){const a=Math.min(hTab,altInt(x))-2*b;if(a>.15){const k=f(a);cu[k]=cu[k]||[a,0];cu[k][1]++}}
    Object.values(cu).forEach(([a,n])=>add(sTab,'Pie derecho de tabique',n,a));
    add(sTab,'Pie derecho de tabique',Math.ceil(Dz/.6)+4,hD-2*b);add(uDe(sTab),'Solera de tabique',2,Wi);add(uDe(sTab),'Solera de tabique',2,Dz);
    const zona=altInt(xdiv-.92)<2.03||altInt(xdiv+.92)<2.03;
    if(xdiv>Wi/2-.8||xdiv<-Wi/2+1)error('El ancho del baño no deja espacio para la otra habitación.');
    else if(zona)aviso('Las puertas interiores quedan en una zona con menos de 2,00 m de altura. Cambia el ancho del baño.');
    if(La&&yTop>S.L-Dz+.05)error('La escalera invade la zona posterior. Reduce su profundidad o acorta el altillo.');
  }
  // disponibilidad, empalmes y reparto en los largos que hay
  const sinLargo=new Set();
  m.lens=k=>{const a=[...(S.disp[k]||[])].sort((x,y)=>x-y);if(a.length)return a;const t=S.stock.filter(x=>x.s==k&&x.n>0).map(x=>x.l);if(t.length&&Math.max(...t)>=2)return[Math.max(...t)];sinLargo.add(k);return[esA(k)?6:3.2]};
  m.empalmes=0;m.empEst=0;m.empA=0;const cub=[];
  const libreSt={};S.stock.forEach(x=>{(libreSt[x.s]=libreSt[x.s]||[]).push(...Array(Math.max(0,x.n|0)).fill(x.l))});Object.values(libreSt).forEach(a=>a.sort((x,y)=>x-y));
  const resv=clon(libreSt);
  for(const p of [...pz].sort((a,b)=>b.l-a.l)){
    const ls=m.lens(p.s),max=ls[ls.length-1];p.ent=p.n;if(p.l<=max+1e-6)continue;
    let q=p.n;const a=resv[p.s]||[];while(q>0){const i=a.findIndex(l=>l>=p.l-1e-6);if(i<0)break;a.splice(i,1);q--} // piezas propias que alcanzan enteras
    p.ent=p.n-q;if(!q)continue;
    const lc=Math.max(.6,Math.ceil(h(p.s)*6*20-1e-6)/20);p.min=UNIR.has(p.nom)?lc/2:.6;p.tr=empalma(p,max);const jt=(p.tr.length-1)*q;m.empalmes+=jt;p.emp=p.tr.length;
    if(!p.tr.apoyo&&UNIR.has(p.nom)){m.empEst+=jt;if(esA(p.s))m.empA+=jt;m.lc=m.lc||{};m.lc[p.nom]=lc;cub.push([p.s,esA(p.s)?'Refuerzo de empalme':'Cubrejunta',jt*(esA(p.s)?1:2),Math.min(lc,max),`Para ${p.nom.toLowerCase()}`])}
  }
  cub.forEach(c=>add(...c));pz.forEach(p=>{if(p.ent===undefined)p.ent=p.n});
  m.piezas=pz;m.compra={};
  if(!rapido)for(const s of CLAVES){
    const ps=[];pz.filter(p=>p.s==s).forEach(p=>{for(let i=0;i<p.ent;i++)ps.push({l:p.l,nom:p.nom});for(let i=p.ent;i<p.n;i++)p.tr.forEach(l=>ps.push({l,nom:p.nom+' (tramo)'}))});
    if(ps.length)m.compra[s]=repartir(ps,m.lens(s),libreSt[s]||[]);
  }
  if(!rapido)for(const s in m.compra){const q=m.compra[s].bs.filter(b=>!b.own).length;if(q&&!(S.disp[s]||[]).length&&!sinLargo.has(s))error(`Lo que ya tienes en ${NOM(s)} no alcanza: faltan ${q} piezas de ${f(m.lens(s)[0])} m. Marca un largo que puedas comprar o elige otra medida.`)}
  m.lens('2x2');if(sinLargo.size)error(`No marcaste ningún largo para ${[...sinLargo].map(NOM).join(', ')}. Elige otra medida o márcalo en «Qué tienes disponible».`);
  const vk=(ac,g)=>rapido?suma(pz.filter(p=>esA(p.s)==ac),p=>p.n*p.l*g(p.s)):suma(Object.entries(m.compra).filter(([s])=>esA(s)==ac),([s,c])=>c.tot*g(s));
  m.volumen=vk(false,s=>b*h(s));m.kgAcero=vk(true,s=>ACERO[s].kg);m.vEq=m.volumen+m.kgAcero*.003;
  const pPar=pz.find(p=>p.nom=='Par'),pAlt=pz.find(p=>p.nom=='Viga de altillo'),wPar=S.qTecho*sep;
  if(pPar.tr){const lu=(La&&yAlt<.05?Math.max(S.hl,zt-S.hl):zt)/sin,mo=u=>u<lu?wPar*u*(lu-u)/2:0;let u=0,mm=0;pPar.tr.slice(0,-1).forEach(l=>{u+=l;mm=Math.max(mm,mo(u),mo(Lp-u))});
    aviso(`Cada par mide ${f(Lp)} m y el largo máximo que marcaste en ${NOM(S.secPar)} es ${f(m.lens(S.secPar).slice(-1)[0],1)} m. Se arma con ${pPar.tr.length} tramos (${pPar.tr.map(l=>f(l)).join(' + ')} m) con ${esA(S.secPar)?'un perfil de refuerzo':'cubrejuntas'}. Esa unión debe resistir cerca de ${f(Math.max(mm,.1),1)} kN·m y necesita diseño estructural.${!esA(S.secPar)&&VIGASA.some(k=>Math.max(0,...(S.disp[k]||[]))>=Lp)?' Con perfiles de acero sale en una sola pieza.':''}`)}
  if(pAlt&&pAlt.tr)aviso(`Las vigas del altillo miden ${f(pAlt.l)} m y también quedan empalmadas (${pAlt.tr.map(l=>f(l)).join(' + ')} m). No tienen apoyo en el medio, así que esa unión necesita diseño estructural.`);
  // revisión preliminar
  const rev=(id,nom,w,l,k,c,lim)=>{const s=resiste(k,c,b,h(k),S.fb,S.E);return{id,nom,l,u:uViga(w,l,s.Mr,s.EI,lim)}};
  m.rev=[rev('piso','Vigas de piso',S.qPiso*sj,sepMae,S.secPiso,1,360)];
  if(La)m.rev.push(rev('alt','Vigas del altillo',S.qAlt*sep,anchoInt(S.hl-dj/2),S.secAlt,S.capasAlt,360));
  const lz=(La&&yAlt<.05?Math.max(S.hl,zt-S.hl):zt)/sin;
  m.rev.push(rev('par','Pares del techo',S.qTecho*sep,lz,S.secPar,S.capas,240));
  const wB=S.qPiso*sepMae/2+(La?S.qAlt*wl/2:0)+.4*Lp,wC=S.nb>2?S.qPiso*sepMae:0;
  m.rev.push(rev('mae','Vigas maestras',Math.max(wB,wC),luzPil,S.secMae,2,300));
  m.rev.filter(r=>r.u>1).forEach(r=>aviso(`${r.nom}: la sección elegida queda corta para una luz de ${f(r.l)} m (uso ${f(r.u*100,0)} %). Aumenta la sección o reduce la separación.`));
  // peso y suelo
  const cg=m.cg=cargas(S,m);
  if(cg.u===null)error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado en «Suelo, viento, nieve y sismo».');
  else if(cg.u>1)aviso(`Suelo: cada pilote apoya con ${f(cg.s,0)} kPa y el terreno admite ${f(cg.q,0)} kPa. Ensancha la base de apoyo, agrega pilotes o acércalos.`);
  if(cg.u!==null&&(cg.as>25||cg.dif>12))aviso(`El hundimiento estimado llega a ${f(cg.as,0)} mm. Reparte la carga en más pilotes o en bases más anchas.`);
  if(cg.P.t>S.ePil-.05&&S.tipoPil!='dado')error(`La base de ${f(cg.P.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los pilotes.`);
  if(cg.lev>0)aviso(`${cg.porSismo?'Sismo':'Viento'}: puede levantar cada pilote del borde con cerca de ${fp(Math.ceil(cg.lev/G9/10)*10)} kg más de lo que lo retiene el peso. Necesitas anclajes calculados${S.tipoPil=='dado'?', y un dado superficial no los ofrece':' o pilotes más pesados y profundos'}.`);
  avisosLadera(S,m.lad).forEach(aviso);
  if(S.tipoPil=='dado'&&m.lad.hMax>.8)aviso('Los dados superficiales no son adecuados para una casa tan elevada: no resisten bien el empuje lateral.');
  // viento lateral y sismo
  {const R=esA(S.secPar)?3:5.5,ct=corteTablero(S.clav),sano=l=>Math.max(.5,S.L-suma(S.clar.filter(c=>c.lado==l),c=>c.w)),Q=coef(S,R)*cg.arriba,Wl=KW*CF*S.viento*S.W*S.H/2,Wt=KW*CF*S.viento*S.H*m.LR,EA=[{d:'y',p:-S.W/4,k:sano('I')},{d:'y',p:S.W/4,k:sano('D')}],gs=giro(EA,'y',0,.1*S.W),gw=giro(EA,'y',0,0),u=Math.max(...EA.map((e,i)=>Math.max(Q*gs[i]/ct.s,Wl*gw[i]/ct.w)/e.k));
   // uniones: el marco del extremo recibe 1,6 veces el promedio en un sismo (10 % de excentricidad accidental); el pie suma el empuje del techo cargado
   const Fm=Math.max(1.6*Q/n,Wt/(n-1)),He=S.qTecho*sep*S.W*S.W/8/S.H,mad=!esA(S.secPar),z65=corte(3.1,11,41)*CORTA,zP=corte(12,41,41,{perp:true}),Va=La?S.qAlt*sep*wl/2:0,pls=Math.max(1,S.capasAlt)*(esA(S.secPar)||esA(S.secAlt)?0:1);
   m.pie={h:.75*He+Fm/2,t:Math.max(0,Fm*S.H*.45/S.W-.6*cg.arriba/n/2)};
   m.fij=fijas({V:0,nCab:0,v:0,losa:false,sol:false,Vp:Math.max(coef(S,R)*cg.casa*G9,Wt),nVig:esA(S.secPiso)||esA(S.secMae)?0:yj.length*S.nb,Va:Math.max(cg.Vs,Wt),nAnc:esA(S.secMae)?0:npil});
   const mayor=(t,x)=>{if(x>m.fij.u){m.fij.u=x;m.fij.det=t}};if(mad){m.fij.pcu=cuantos(Fm/2/2,z65,4,14);mayor('la punta del marco',Fm/4/z65/14)}
   if(pls&&Va){m.fij.tip=cuantos(Va/pls,zP,2,4);mayor('viga de altillo a par',Va/pls/zP/4)}
   const a=apoyosLadera(S,cg.P,m.lad,luzPil,{s:cg.Vs,w:Wt},npil,cg.Nper,cg.Nsis);a.rev.push(...pandeoPoste(S,m.lad,cg.N));
   m.lat={...a,lin:lineas(S,S.arr=='si'?3:2,cg.Vs,Wt),rev:[{nom:'Techo como muro, a lo largo',u,det:`Los dos faldones reciben ${f(Math.max(Q,Wl),1)} kN. El tablero clavado cada ${S.clav=='75'?'7,5':S.clav/10} cm resiste ${f(ct.s,1)} kN por metro ante sismo`,con:'Clava el tablero más junto o reduce las ventanas de techo.'},...a.rev,revFijas(m.fij)]};
   m.lat.lin.push(['Empuje en la base de cada marco',`${f(Math.max(Q,Wt)/n/2,1)} kN por lado`]);av.push(...avisosLat(m.lat))}
  // otros avisos
  if(Hi<2.2)error('La altura interior es insuficiente para habitar la planta baja.');
  if(S.cub=='paja'&&grados<45)aviso('Un techo de paja necesita al menos 45° para botar el agua.');
  if(grados<45)aviso(`El techo tiene ${f(grados,0)}° de inclinación. Una casa en A suele estar entre 50° y 65°.`);
  if(grados>70)aviso(`El techo tiene ${f(grados,0)}° de inclinación. Tan empinado, se pierde mucho espacio interior.`);
  if(La){
    if(zbAlt<2.05)aviso(`Bajo las vigas del altillo quedan ${f(zbAlt)} m libres. Sube el altillo para tener al menos 2,10 m.`);
    if(Hi-S.hl<1.4)aviso(`El altillo tiene solo ${f(Math.max(0,Hi-S.hl))} m de altura en el centro.`);
    const hE=altInt(S.xEsc)-S.hl;m.hEsc=hE;
    if(hE<1.6)aviso(`Al llegar al altillo por la escalera hay ${f(Math.max(0,hE))} m de altura. Acércala al eje central.`);
    if(sep>.62)aviso('Con marcos a más de 0,61 m, el piso del altillo necesita un tablero más grueso o vigas intermedias.');
  }
  return m;
}
export function materiales(S,M){
  const k=1+S.merma/100,aT=M.aTecho-M.aClar,g=[],G=t=>{const o={t,i:[]};g.push(o);return(id,nom,c,u,det='')=>{if(c>0)o.i.push({id,nom,c:u=='un'||u=='kg'||u=='rollos'||u=='paquetes'||u=='sacos'?Math.ceil(c-1e-6):Math.ceil(c*10-1e-6)/10,u,det})}};
  let a=G('Fundación');const pm=paraMateriales(S,M.lad);matPilotes(a,pm.S,pm.Pz,M.npil,k,M.lat,pm.alt);
  const largo=l=>f(l,Math.abs(l*10-Math.round(l*10))>1e-6?2:1);
  a=G('Estructura');
  for(const s of CLAVES){const c=M.compra[s];if(!c)continue;const A=ACERO[s],cs=[...new Set(c.bs.map(q=>q.cap))].sort((x,y)=>x-y),nom=A?`${A.u?'Canal U':'Perfil C'} galvanizado ${A.n}`:`Madera ${s}`,det=A?`${A.h} × ${A.ala} mm, ${f(A.kg)} kg/m`:`Sección real ${M.st.b} × ${M.st.h[s]} mm`;
    for(const l of cs){const q=c.bs.filter(q=>q.cap==l&&!q.own).length,o=c.bs.filter(q=>q.cap==l&&q.own).length;
      a(`m${s}-${l}`,`${nom} de ${largo(l)} m`,q,'un',det);if(o)g[g.length-1].i.push({id:`o${s}-${l}`,nom:`${nom} de ${largo(l)} m`,c:o,u:'un',det:'Ya lo tienes, no se compra',own:true})}}
  const l2=M.lens('2x2').slice(-1)[0];
  a('lis2-'+l2,'Listón 2x2 de '+largo(l2)+' m',M.aTecho/(S.cub=='metal'?.6:S.cub=='paja'?.3:.4)*k/l2,'un',S.cub=='metal'?'Apoyo de cubierta cada 60 cm':S.cub=='paja'?'Amarre de la paja cada 30 cm':'Ventilación bajo cubierta cada 40 cm');
  const aV=suma(S.vanos,v=>v.w*v.h),aF=Math.max(0,S.W*S.H-aV),aFi=Math.max(0,M.Wi*M.Hi-aV);
  a=G('Tableros');
  a('osbt','Tablero estructural 11 mm (1,22 × 2,44 m), techo',aT*k/TABLERO,'un',`${f(aT,1)} m² de techo`);
  a('osbf','Tablero estructural 11 mm (1,22 × 2,44 m), fachadas',aF*k/TABLERO,'un',`${f(aF,1)} m² sin aberturas`);
  a('ter','Tablero de piso 18 mm (1,22 × 2,44 m)',(S.W*S.L+M.aAlt)*k/TABLERO,'un','Planta baja y altillo');
  a=G('Cubierta');
  a('mem','Membrana impermeable transpirable',(M.aTecho+aF)*1.1/S.rollo,'rollos',`Techo y fachadas, rollos de ${f(S.rollo,0)} m² útiles, 10 % de traslape`);
  const lc=S.W/2/M.cos;
  if(S.cub=='metal'){a('pan','Panel metálico',2*Math.ceil(M.LR/S.anchoPanel-1e-6),'un',`Largo ${f(lc+.05)} m, ancho útil ${f(S.anchoPanel)} m`);a('tor','Tornillo autoperforante con arandela',M.aTecho*8*k,'un','8 por m²')}
  else if(S.cub=='teja'){a('tej','Teja asfáltica',aT*k/S.caja,'paquetes',`${f(aT,1)} m² más pérdidas. Revisa el límite de pendiente del fabricante.`);a('cla','Clavo para teja',M.aTecho*.15,'kg','Con pendiente fuerte se usan 6 clavos por teja')}
  else if(S.cub=='paja'){a('paj','Paja, junquillo, totora u hojas en atados',aT*k,'m²','Capa de 30 cm, seca. Separa el cañón de la estufa según su fabricante');a('ama','Alambre o cordel para amarrar los atados',aT*12,'m','Amarre a cada listón, cada 30 cm')}
  else{a('tejm','Tejuela de madera',aT*k,'m²','Superficie a cubrir más pérdidas');a('clm','Clavo inoxidable para tejuela',M.aTecho*.12,'kg')}
  a('cum',S.cub=='paja'?'Caballete de paja o tapa de cumbrera':'Remate de cumbrera',M.LR*1.1,'m');if(S.cub!='paja')a('rem','Remate lateral de techo',4*lc*1.1,'m');a('got','Cortagotera inferior',2*M.LR*1.1,'m');
  a=G('Fachadas y aberturas');a('sid','Revestimiento exterior',aF*k,'m²','Fachadas frontal y posterior');
  const cu={};S.vanos.forEach(v=>{const id=`${v.t}-${v.w}-${v.h}`;(cu[id]=cu[id]||{v,n:0}).n++});
  Object.entries(cu).forEach(([id,{v,n}])=>a(id,`${v.t=='puerta'?'Puerta exterior':'Ventana'} de ${f(v.w)} × ${f(v.h)} m`,n,'un'));
  const ct={};M.clar.forEach(v=>{const id=`vt-${v.w}-${v.h}`;(ct[id]=ct[id]||{v,n:0}).n++});
  Object.entries(ct).forEach(([id,{v,n}])=>a(id,`Ventana de techo de ${f(v.w)} × ${f(v.h)} m`,n,'un'));a('tap','Kit de tapajuntas para ventana de techo',M.clar.length,'un','Del mismo fabricante de la ventana y compatible con la cubierta y su inclinación');
  a('mol','Marco y sello perimetral de aberturas',suma(S.vanos,v=>2*(v.w+v.h))*k,'m');
  a=G('Aislamiento');const pk=(id,nom,ar)=>a(id,nom,ar*1.05/S.paq,'paquetes',`${f(ar,1)} m², paquetes de ${f(S.paq,1)} m²`);
  const aTi=2*(M.Wi/2/M.cos)*S.L-M.aClar;pk('ait','Aislamiento de techo',aTi);pk('aif','Aislamiento de fachadas',aFi);pk('aip','Aislamiento de piso',S.W*S.L);
  if(esA(S.secPar))a('rig','Aislamiento rígido continuo de 30 mm',M.aTecho*1.05,'m²','Sobre los perfiles, bajo la cubierta: corta el paso del frío por el acero y evita condensación');
  a('bar','Barrera de vapor',(aTi+aFi)*1.1,'m²','Cara interior de techo y fachadas');
  a=G('Interior');a('rev',`Revestimiento interior de ${S.int!='tabla'?'techo':S.rcie!='tabla'?'fachadas':'techo y fachadas'}`,((S.rcie=='tabla'?aTi:0)+(S.int=='tabla'?aFi:0))*k,'m²');{const us=t=>(S.rcie==t?aTi:0)+(S.int==t?aFi:0)+(S.rtab==t?M.tabArea*2:0);compraInt(a,S,us('quila'),us('barro'),S.sep,k)}
  a('tab','Revestimiento de tabiques, dos caras',S.rtab=='tabla'?M.tabArea*2*k:0,'m²');if(M.zonas)a('pint','Puerta interior de 0,80 × 2,00 m',2,'un');
  a('pis','Piso terminado',(M.aPiso+M.aAlt)*k,'m²','Planta baja y altillo');if(M.La)a('bara','Baranda de altillo',(M.yAlt>.05?M.wl:0)+(M.hueco?2*M.run+M.anEsc:0),'m');
  if(S.T>0){a=G('Terraza');a('dec','Tabla para terraza',S.W*S.T*k,'m²');if(S.hPil+S.desn>.6)a('bart','Baranda de terraza',S.W+2*S.T,'m','Descuenta el acceso')}
  a=G('Uniones y fijaciones (estimado)');
  a('pcu',esA(S.secPar)?'Placa de acero de unión en cumbrera':'Placa de unión en cumbrera',M.n*2,'un','Una por cara de cada marco');a('ppi','Conector de par a piso',M.n*2,'un',`Debe resistir ${f(M.pie.h,1)} kN de costado y ${f(Math.max(.5,M.pie.t),1)} kN hacia arriba`);
  if(!esA(S.secPar))a('per','Perno M12 con tuerca y arandelas',M.n*4+M.ysAlt.length*2*(M.fij.tip||2)+(M.empEst-M.empA)*8,'un',`2 por extremo en tirantes${M.ysAlt.length?` y ${M.fij.tip||2} en vigas de altillo`:''}${M.empEst>M.empA?', 8 por empalme con cubrejuntas':''}`);
  a('esq','Soporte metálico para viga de piso',M.yj.length*2,'un');
  const empS=M.empalmes-M.empEst;a('emp','Placa para empalme sobre apoyo',empS*2,'un',`${empS} empalmes sobre pilote, viga o solera. Altérnalos entre piezas vecinas.`);
  const pA=suma(M.piezas.filter(p=>esA(p.s)),p=>p.n),aA=esA(S.secPar)?M.aTecho:0,aFA=esA(S.secPan)?aF:0;
  a('autop','Tornillo autoperforante N° 10 para unir perfiles',pA*8+M.empA*24,'un','8 por pieza y 24 por empalme');a('tbro','Tornillo punta broca para tablero sobre perfil',(aA+aFA)*20,'un','20 por m²');
  a('clv','Clavo estructural',(M.aTecho-aA+aF-aFA+S.W*S.L+M.aAlt)*.12*(.5+75/S.clav)+M.volumen*5,'kg',`Tableros y armado. Clavo de 3,3 × 64 mm cada ${S.clav=='75'?'7,5':S.clav/10} cm en los bordes`);a('torn','Tornillo para piso y revestimiento',(M.aPiso+M.aAlt+aTi+aFi)*14,'un','14 por m² aproximado');
  return conPropias(g,null,S.otros);
}
export const DATOS=['nombre','cotas','cotasPl','std','largos','disp','stock','otros','merma','rollo','paq','caja','qPiso','qAlt','qTecho','E','fb','cub','anchoPanel','tipoPil','conc','dPil','suelo','qSuelo','viento','nieve','zsis','tsis','desn','bajaA'];
export function desdeModelo(mo,S){const n=clon(DEF);DATOS.forEach(k=>n[k]=clon(S[k]));Object.assign(n,clon(mo.s));const j=juegoDe(S);if(j&&j!='madera')Object.assign(n,JUEGOS[j].s);return corrige(n).S}
export function juegoDe(S){const a=['secPar','secAlt','secPan'].filter(k=>k!='secAlt'||S.La>0).map(k=>esA(S[k])),c=['secPiso','secMae'].map(k=>esA(S[k])),t=x=>x.every(v=>v),n=x=>x.every(v=>!v);return n(a)&&n(c)?'madera':t(a)&&n(c)?'mixta':t(a)&&t(c)?'acero':null}
export function conJuego(S,j){return corrige({...clon(S),...JUEGOS[j].s,capas:1,capasAlt:1}).S}
export function vanoMal(v,S,m){
  if(m.altInt(Math.max(Math.abs(v.x-v.w/2),Math.abs(v.x+v.w/2)))<v.z+v.h+.04)return true;
  if(v.t!='puerta'&&m.La&&(v.c=='P'||m.La>=S.L-.05)&&v.z<S.hl&&v.z+v.h>m.zbAlt)return true;
  return S.vanos.some(e=>e!==v&&e.c==v.c&&Math.abs(e.x-v.x)<(e.w+v.w)/2&&v.z<e.z+e.h&&e.z<v.z+v.h);
}
export function corrige(S0){
  let S=clon(S0),m=modelo(S,true);
  const mal=(m,ids)=>m.rev.some(r=>ids.includes(r.id)&&r.u>1),desde=(k,c=S)=>{const L=esA(c[k])?VIGASA:SECS,o=(hay(c,c[k])?L.slice(L.indexOf(c[k])):L).filter(x=>hay(c,x));return o.length?o:[c[k]]},nohay=ks=>ks.some(k=>!hay(S,S[k])),baja=m=>m.La&&m.zbAlt<2.05;
  // 1. pares, altillo y separación entre marcos: solo se refuerza, nunca se debilita lo elegido
  if(!hay(S,S.secPan)){const L=esA(S.secPan)?['A4','A6a']:['2x4','2x6'],o=L.find(x=>hay(S,x));if(o){S.secPan=o;m=modelo(S,true)}}
  if(mal(m,['alt','par'])||baja(m)||nohay(m.La?['secPar','secAlt']:['secPar'])){
    let mejor=null;const conA=m.La>0;
    for(const sep of [S.sep,...[.6,.5,.45,.4,.35,.3].filter(x=>x<S.sep-.01)])for(const capas of S.capas==1?[1,2]:[2])for(const secPar of desde('secPar'))for(const secAlt of conA?desde('secAlt'):[S.secAlt])for(const capasAlt of conA&&S.capasAlt==1?[1,2]:[S.capasAlt]){
      const c={...S,sep,capas,secPar,secAlt,capasAlt};
      if(conA)c.hl=Math.max(S.hl,Math.ceil((2.1+alto(S,secAlt)+ESP_PISO)*20-1e-6)/20);
      const k=modelo(c,true);if(mal(k,['alt','par'])||baja(k)||conA&&!k.La)continue;
      const t=k.vEq+k.n*.03+(c.hl-S.hl)*2;if(!mejor||t<mejor.t)mejor={t,c};
    }
    if(mejor)S=mejor.c;m=modelo(S,true);
  }
  // 2. piso y fundación
  if(mal(m,['piso','mae'])||nohay(['secPiso','secMae'])){
    let mejor=null;
    for(let nb=S.nb;nb<=7;nb++)for(const secPiso of desde('secPiso'))for(const secMae of desde('secMae'))for(const sepPil of [S.sepPil,...[2,1.8,1.6,1.4,1.2,1].filter(x=>x<S.sepPil-.01)]){
      const c={...S,nb,secPiso,secMae,sepPil},k=modelo(c,true);if(mal(k,['piso','mae']))continue;
      const t=k.vEq+k.npil*.06;if(!mejor||t<mejor.t)mejor={t,c};
    }
    if(mejor)S=mejor.c;m=modelo(S,true);
  }
  // 2b. apoyo en el suelo: primero ensanchar la base, después acercar pilotes
  if(m.cg.u>1){const mx=S.tipoPil=='dado'?.6:1;let ok=null;
    for(const sepPil of [S.sepPil,...[2,1.8,1.6,1.4,1.2,1].filter(x=>x<S.sepPil-.01)]){for(let B=Math.min(mx,S.base);B<=mx+.001&&!ok;B=red(B+.05)){const c={...S,sepPil,base:B};c.ePil=S.tipoPil=='dado'?S.ePil:Math.max(S.ePil,red(pilote(c).t+.1));if(modelo(c,true).cg.u<=1)ok=c}if(ok)break}
    if(ok){S=ok;m=modelo(S,true)}}
  // 2c. viento y sismo: clavado del tablero, tensores y bases
  for(const c of ['100','75'])if(uLat(m.lat,/^Techo/)>1&&+c<+S.clav){S.clav=c;m=modelo(S,true)}
  if(uLat(m.lat,FUNDA)>1||m.cg.lev>0){const mx=S.tipoPil=='dado'?.6:1.2;let mejor=null;
    for(const arr of S.arr=='si'?['si']:['no','si'])for(const sepPil of [S.sepPil,...[2,1.6,1.2,1].filter(x=>x<S.sepPil-.01)])for(const mas of S.tipoPil=='dado'?[0]:[0,.2,.4])for(let B=Math.min(mx,S.base);B<=mx+.001;B=red(B+.05)){
      const c={...S,arr,sepPil,base:B};if(S.tipoPil!='dado')c.ePil=red(Math.max(S.ePil,pilote(c).t+.1)+mas);const k=modelo(c,true),falta=Math.max(0,uLat(k.lat,FUNDA)-1,(k.cg.u||0)-1)*100+Math.max(0,k.cg.lev),t=k.cg.fund*.01+k.npil*4+(arr=='si'?20:0)+(falta>1e-6?1e5+falta*1e3:0);
      if(!mejor||t<mejor.t)mejor={t,c};if(falta<=1e-6)break}
    if(mejor){S=mejor.c;m=modelo(S,true)}}
  // 3. aberturas: el cambio más pequeño que las hace caber
  S.vanos=clon(S.vanos);
  S.vanos.forEach((v,i)=>{if(!vanoMal(v,S,m))return;const o={...v},pu=v.t=='puerta';let mejor=null;
    for(let ih=0;ih<=12;ih++)for(let iw=0;iw<=12;iw++){const h=red(o.h-ih*.05),w=red(o.w-iw*.05);if(h<(pu?1.95:.4)||w<(pu?.8:.4))continue;
      for(let ix=0;ix<=14;ix++)for(let iz=pu?0:-10;iz<=(pu?0:10);iz++){const x=red(o.x-Math.sign(o.x)*Math.min(Math.abs(o.x),ix*.1)),z=red(o.z+iz*.05);if(z<0)continue;
        const t=Math.abs(x-o.x)+Math.abs(z-o.z)+2*(o.h-h)+2*(o.w-w);if(mejor&&t>=mejor.t)continue;Object.assign(v,{h,w,x,z});if(!vanoMal(v,S,m))mejor={t,h,w,x,z}}}
    Object.assign(v,mejor?{h:mejor.h,w:mejor.w,x:mejor.x,z:mejor.z}:o)});
  // 4. ventanas de techo dentro del faldón
  S.clar=clon(S.clar);S.clar.forEach(c=>{const zt=S.H-m.d/m.cos-.15;if(c.z+c.h*m.sin>zt)c.z=red(Math.max(0,zt-c.h*m.sin-.005));const mg=m.sep+c.w/2+.1;c.y=red(Math.min(S.L-mg,Math.max(mg,c.y)))});
  const fin=modelo(S,true);
  return fin.av.length>modelo(S0,true).av.length?{S:clon(S0),m:modelo(S0,true)}:{S,m:fin};
}
export const ETQ={};
export function difiere(a,b){
  const o=[],v=x=>typeof x=='number'?x.toLocaleString('es'):([...ARR,...CLAV].find(o=>o[0]==x)||[0,NOM(x)])[1];
  for(const k of ['secPar','capas','sep','secAlt','capasAlt','hl','secPan','secPiso','nb','secMae','sepPil','base','ePil','arr','clav'])if(a[k]!==b[k])o.push(`${ETQ[k].replace(/ \(.*/,'')}: ${v(a[k])} → ${v(b[k])}`);
  b.vanos.forEach((q,i)=>{const p=a.vanos[i];if(['w','h','x','z'].some(k=>p[k]!==q[k]))o.push(`${q.t=='puerta'?'Puerta':'Ventana'} ${q.c=='F'?'frontal':'posterior'}: ${p.w!==q.w||p.h!==q.h?`${f(p.w)} × ${f(p.h)} → ${f(q.w)} × ${f(q.h)} m${p.x!==q.x||p.z!==q.z?', reubicada':''}`:`${f(q.w)} × ${f(q.h)} m, reubicada`}`)});
  b.clar.forEach((q,i)=>{if(q.z!==a.clar[i].z||q.y!==a.clar[i].y)o.push(`Ventana de techo ${i+1}: reubicada`)});
  return o;
}
