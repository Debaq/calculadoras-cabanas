/** Casa en A: vista 3D y etapas de armado. */
import {amuebla,caja as caja0,caras as carasM} from '../comun/muebles';
import {TUBO,anota,calorEn,tubos} from '../comun/calor3d';
import { COLOR_INT } from '../comun/interior';
import { pinta } from '../comun/tres';
import { f } from '../comun/util';
import { M, S } from './estado.js';
import { ESP_PISO, esA } from './modelo.js';
import { ZT, parPoly } from './planos.js';

export const camara={yaw:-.62,pitch:.2};
// modo: 'estructura', 'cubierta', 'dentro' o número de etapa de armado (1 a 10)
export function arma3D(modo){
  const m=M,{W,L,H,T}=S,out=[],dentro=modo=='dentro';let nivel=0,et=0,tras;
  const num=typeof modo=='number',ver=(e,est,cub)=>num?modo>=e:modo=='estructura'?est:cub;
  const cara=(p,col,hacia)=>{const u=[0,1,2].map(i=>p[1][i]-p[0][i]),w=[0,1,2].map(i=>p[2][i]-p[0][i]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const k=Math.hypot(...n)||1;n=n.map(x=>x/k);
    if(hacia&&n[0]*hacia[0]+n[1]*hacia[1]+n[2]*hacia[2]<0){p=[...p].reverse();n=n.map(x=>-x)}if(num&&et==modo&&(et==5||et==6))col=[240,158,46];const o={p,col,n,ni:nivel,tras,fino:num||dentro,dim:num&&et<modo};out.push(o);return o};
  const prisma=(poly,y0,y1,col)=>{let ar=0;poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length];ar+=a[0]*b[1]-b[0]*a[1]});if(ar<0)poly=[...poly].reverse();
    cara(poly.map(p=>[p[0],y0,p[1]]),col);cara([...poly].reverse().map(p=>[p[0],y1,p[1]]),col);
    poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length];cara([[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[b[0],y0,b[1]]],col)})};
  const caja=(x0,x1,y0,y1,z0,z1,col,seg)=>{const k=seg?Math.max(1,Math.round((y1-y0)/seg)):1;for(let i=0;i<k;i++)prisma([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0+(y1-y0)*i/k,y0+(y1-y0)*(i+1)/k,col)};
  const G1=[190,202,208],G2=[164,178,186],PI=[226,187,116],P2=[196,152,82],PC=[238,214,168],cP=esA(S.secPar)?G1:PI,cP2=esA(S.secPar)?G2:P2,cA=esA(S.secAlt)?G2:P2,cF=esA(S.secPan)?G1:PC,cPi=esA(S.secPiso)?G2:P2,cM=esA(S.secMae)?G2:P2,PL=S.tipoPil=='madera'?[158,124,78]:[165,172,168],hp=m.h(S.secPiso),hm=m.h(S.secMae),z1=-ESP_PISO,z2=z1-hp,z3=z2-hm;
  const cerrada=num?modo>=8:modo=='cubierta';
  for(let i=0;i<S.nb;i++){const x=-W/2+.08+i*(W-.16)/(S.nb-1);
    nivel=0;et=1;for(let j=0;j<m.npl;j++){const y=-T+.08+j*(m.Lpl-.16)/(m.npl-1);const r=S.tipoPil=='dado'?.045:m.cg.P.d/2,zb=z3-S.hPil-m.lad.baja(x,y);if(S.tipoPil=='dado'){const b=m.cg.P.B/2,zz=Math.min(z3,zb+.25);prisma([[x-b*.85,zb],[x+b*.85,zb],[x+.1,zz],[x-.1,zz]],y-b*.7,y+b*.7,[165,172,168]);if(zz<z3-.02)caja(x-r,x+r,y-r,y+r,zz,z3,[158,124,78])}else caja(x-r,x+r,y-r,y+r,zb,z3,PL)}
    nivel=1;et=2;if(ver(2,1,1))caja(x-m.b,x+m.b,-T,L,z3,z2,cM,1)}
  nivel=2;et=3;
  if(ver(3,1,0)){m.yj.forEach(y=>caja(-W/2,W/2,y,y+m.b,z2,z1,cPi));if(num){nivel=2.3;caja(-W/2,W/2,0,L,z1,0,PC,1)}}
  else if(modo=='cubierta')caja(-W/2,W/2,0,L,z2,0,P2,1);
  else if(dentro){nivel=1.4;caja(-W/2,W/2,0,L,z2,0,[222,196,150])}
  et=10;if(ver(10,0,1)){nivel=2.3;tras=dentro?1.2:undefined;caja(-W/2,W/2,-T,0,num?z1:z2,.002,[205,170,112],.5);tras=undefined}
  // marcos
  nivel=3;et=4;
  if(ver(4,1,0)&&!cerrada){
    const enU=(s,u,dd)=>[s*(W/2-u*m.cos-dd*m.sin),u*m.sin-dd*m.cos];
    m.ys.forEach((y,i)=>{for(const [s,l] of [[-1,'I'],[1,'D']]){
        const co=m.clar.filter(c=>c.lado==l&&c.cort.includes(i)).sort((a,b)=>a.u0-b.u0),pp=parPoly(s).map(p=>[p[0],-p[1]]);
        if(!co.length)prisma(pp,y,y+m.b*S.capas,cP);
        else{let ini=[pp[0],pp[3]];co.forEach(c=>{prisma([ini[0],enU(s,c.u0,0),enU(s,c.u0,m.d),ini[1]],y,y+m.b*S.capas,cP);ini=[enU(s,c.u1,0),enU(s,c.u1,m.d)]});prisma([ini[0],pp[1],pp[2],ini[1]],y,y+m.b*S.capas,cP)}}
      const z=m.zt,h=m.h(m.sTir),a=m.anchoExt(z)/2,b=m.anchoExt(z+h)/2;prisma([[-a,z],[a,z],[b,z+h],[-b,z+h]],y+m.b,y+2*m.b,cP2)});
    m.clar.forEach(c=>{const s=c.lado=='D'?1:-1;for(const [a,b] of [[c.u0-m.b,c.u0],[c.u1,c.u1+m.b]])prisma([enU(s,a,0),enU(s,b,0),enU(s,b,m.d),enU(s,a,m.d)],c.y0,c.y1,cP2)});
    m.ysAlt.forEach(y=>{const z=m.zbAlt,a=m.anchoExt(z)/2,b=m.anchoExt(z+m.dj)/2;prisma([[-a,z],[a,z],[b,z+m.dj],[-b,z+m.dj]],y+m.b,y+(1+S.capasAlt)*m.b,cA)});
    caja(-m.b/2,m.b/2,-S.af,L+S.at,H-m.d,H,cP2,.8);
  }
  et=5;if(num&&modo>=5&&m.La&&!cerrada){
    const ya=m.ys.filter(y=>y>=m.yAlt-.01),w=m.wl/2,e0=S.xEsc-m.anEsc/2,e1=S.xEsc+m.anEsc/2;
    ya.forEach((y,i)=>{const y1=ya[i+1]??L;if(y1-y<.05)return;const hu=m.hueco&&y<m.yTop-.05&&y1>m.yTop-m.run+.05;for(const [a,b] of hu?[[-w,e0],[e1,w]]:[[-w,e0],[e0,e1],[e1,w]])if(b-a>.05)caja(a,b,y,y1,S.hl-ESP_PISO,S.hl,PC)});
    for(let i=1;i<m.pel;i++){const q=i/m.pel,y=m.yTop-m.run*(1-q);caja(e0,e1,y-.1,y+.1,S.hl*q-.04,S.hl*q,PC)}
  }
  et=6;if(ver(6,1,0)&&!cerrada)for(const [c,y] of [['F',0],['P',L-m.h(S.secPan)]])m.entr[c].forEach(p=>caja(p.x-m.b/2,p.x+m.b/2,y,y+m.h(S.secPan),p.z0,p.z1,cF));
  // techo: caras exteriores siempre delante, interiores siempre detrás de los marcos
  et=7;if(!dentro&&ver(7,0,1)){
    const n=S.cub=='metal'?Math.ceil(m.LR/S.anchoPanel):8,ex=.09,paja=S.cub=='paja',c1=paja?[204,176,110]:[66,92,86],c2=paja?[192,162,96]:[58,82,77],Ya=-S.af,Yb=L+S.at;
    for(const s of [-1,1]){const o0=[s*(W/2+ex/m.sin),0],o1=[0,H+ex/m.cos],i0=[s*W/2,0],i1=[0,H],q=(a,b,y0,y1)=>[[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[b[0],y0,b[1]]],fue=[s*m.sin,0,m.cos];
      for(let i=0;i<n;i++){const y0=Ya+m.LR*i/n,y1=Ya+m.LR*(i+1)/n;nivel=5;cara(q(o0,o1,y0,y1),i%2?c1:c2,fue);nivel=2.8;cara(q(i0,i1,y0,y1),S.rcie=='quila'?[190,164,96]:[120,104,78],fue.map(x=>-x));cara(q(o0,i0,y0,y1),c2,[0,0,-1])}
      nivel=4.5;for(const [y,d] of [[Ya,-1],[Yb,1]])cara([[...o0],[...o1],[...i1],[...i0]].map(p=>[p[0],y,p[1]]),c1,[0,d,0]);
      nivel=6;m.clar.filter(c=>(c.lado=='D'?1:-1)==s).forEach(c=>{for(const [e,h,col] of [[.06,ex+.05,[240,242,240]],[0,ex+.06,[126,170,190]]]){
        const P=(u,y)=>[s*(W/2-u*m.cos+h*m.sin),y,u*m.sin+h*m.cos];cara([P(c.u0-e,c.y-c.w/2-e),P(c.u0-e,c.y+c.w/2+e),P(c.u1+e,c.y+c.w/2+e),P(c.u1+e,c.y-c.w/2-e)],col,fue).enc=e?0:1}});
    }
  }
  et=8;if(cerrada){nivel=3;for(const [c,y,dy] of [['F',0,-1],['P',L,1]]){
    cara([[-W/2,0],[W/2,0],[0,H]].map(p=>[p[0],y,p[1]]),[232,205,152],[0,dy,0]);
    S.vanos.filter(v=>v.c==c).forEach(v=>{for(const [e,q,col] of [[.06,.01,[250,250,248]],[0,.02,[126,170,190]]]){
      const b=v.z>0?e:0;cara([[v.x-v.w/2-e,v.z-b],[v.x+v.w/2+e,v.z-b],[v.x+v.w/2+e,v.z+v.h+e],[v.x-v.w/2-e,v.z+v.h+e]].map(p=>[p[0],y+dy*q,p[1]]),col,[0,dy,0]).enc=1+q*10}})}}
  if(dentro)interior();
  return out;
  // solo se ven las caras interiores que miran a la cámara; `tras` ordena la pieza de atrás y la de adelante
  function interior(){
    const e=m.h(S.secPan),wi=m.Wi/2,Hi=m.Hi,cI=COLOR_INT[S.int],cT=S.rcie=='quila'?[196,172,104]:[232,220,198],V=[126,170,190],B=[250,250,248],yz=L-m.Dz,t=.11,ancho=z=>Math.max(0,wi*(1-z/Hi)),pon=(a,b)=>{nivel=a;tras=b};
    pon(1.6,1.6);for(const s of [-1,1]){const n=6;for(let i=0;i<n;i++){const y0=e+(L-2*e)*i/n,y1=e+(L-2*e)*(i+1)/n;cara([[s*wi,y0,0],[s*wi,y1,0],[0,y1,Hi],[0,y0,Hi]],cT,[-s*m.sin,0,-m.cos])}}
    for(const [c,y,d] of [['F',e,1],['P',L-e,-1]]){pon(1.6,1.6);cara([[-wi,y,0],[wi,y,0],[0,y,Hi]],cI,[0,d,0]);pon(1.7,1.7);S.vanos.filter(v=>v.c==c).forEach(v=>{for(const [k,q,co] of [[.05,.005,B],[0,.01,v.t=='puerta'&&v.w<1.4?[150,98,56]:V]]){const b=v.z>0?k:0;cara([[v.x-v.w/2-k,y+d*q,v.z-b],[v.x+v.w/2+k,y+d*q,v.z-b],[v.x+v.w/2+k,y+d*q,v.z+v.h+k],[v.x-v.w/2-k,y+d*q,v.z+v.h+k]],co,[0,d,0]).enc=1+q*100}})}
    m.clar.forEach(c=>{const s=c.lado=='D'?1:-1,k=m.d+.01,P=(u,y)=>[s*(W/2-u*m.cos-k*m.sin),y,u*m.sin-k*m.cos];cara([P(c.u0,c.y-c.w/2),P(c.u0,c.y+c.w/2),P(c.u1,c.y+c.w/2),P(c.u1,c.y-c.w/2)],V,[-s*m.sin,0,-m.cos])});
    // calefacción elegida: se ubica primero y los muebles de ejemplo le dejan el lugar
    const cal=calorEn('A'),yf=m.zonas?yz-t/2:L-e,pasos=[...S.vanos.filter(v=>v.t=='puerta').map(v=>({x0:v.x-v.w/2,x1:v.x+v.w/2,y0:v.c=='F'?0:L-.9,y1:v.c=='F'?e+.9:L})),...(m.zonas?[{x0:m.xdiv-.95,x1:m.xdiv+.95,y0:yf-.8,y1:yf}]:[]),...(m.La?[{x0:S.xEsc-m.anEsc/2-.05,x1:S.xEsc+m.anEsc/2+.05,y0:m.yTop-m.run-.5,y1:m.yTop+.1}]:[])],
      hu=S.vanos.filter(v=>v.t!='puerta'&&(v.c=='F'||!m.zonas)).map(v=>({lado:v.c,a:v.x-v.w/2,b:v.x+v.w/2,z:v.z})),pz=cal.p.length?amuebla({x0:-wi,x1:wi,y0:e,y1:yf},cal.p,{pasos,huecos:hu,puerta:[0,0],techo:(x,y)=>m.La&&y>m.yAlt-.1?Math.min(m.zbAlt,m.altInt(x)):m.altInt(x)}):[],puestas=pz.filter(q=>q.s!='bomba').map(q=>caja0(q));anota(cal,pz);
    if(cal.losa)tubos({x0:-wi,x1:wi,y0:e,y1:L-e},cal.losa,.01).forEach(q=>out.push({...q,col:TUBO,w:.02,ni:1.45,tras:1.45}));pon(2.6,2);carasM(pz).forEach(q=>cara(q.p,q.col,q.n));
    // un mueble no pasa del techo inclinado
    const mu=(x,yt,w,d,h,co,z=0)=>{const x1=x+w,al=Math.min(m.altInt(x),m.altInt(x1))-.02;if(al-z>.12&&w>0&&!puestas.some(q=>x<q.x1&&x1>q.x0&&yt-d<q.y1&&yt>q.y0))caja(x,x1,yt-d,yt,z,Math.min(h,al),co)};
    if(m.zonas){const xd=m.xdiv,cb=COLOR_INT[S.rtab],yb=L-e-.03;pon(2,2.6);
      const sx=xd-t/2-.82;mu(sx,yb,.8,.8,.08,[190,214,224]);const xi=Math.max(-wi+.62,sx-.35);if(sx-xi>.25)mu(xi-.19,yb,.38,.62,.42,B);if(m.Dz>1.7)mu(xi-.28,yz+t/2+.44,.5,.4,.85,[244,246,246]);
      if(S.dist=='dorm'){const lb=1.9,wb=1.4,xb=wi-.3-lb;if(xb>xd+.15&&m.Dz>1.8){const yt=L-e-Math.max(.05,(m.Dz-e-wb)/2-.15);mu(xb,yt,lb,wb,.45,[236,236,232]);mu(xb+lb*.79,yt-.1,lb*.16,wb-.2,.56,B)}}
      const hd=Math.min(m.hTab,m.altInt(xd));caja(xd-t/2,xd+t/2,yz,L-e,0,hd,cb,.5);
      pon(2.3,2.3);const h=m.hTab;prisma([[-ancho(0),0],[ancho(0),0],[ancho(h),h],[-ancho(h),h]],yz-t/2,yz+t/2,cb);
      for(const p of [xd-.9,xd+.1])for(const [y,d] of [[yz-t/2-.005,-1],[yz+t/2+.005,1]]){const z=Math.min(2,m.altInt(p),m.altInt(p+.8));if(z>.5)cara([[p,y,0],[p+.8,y,0],[p+.8,y,z],[p,y,z]],[150,98,56],[0,d,0]).enc=1}}
    pon(2.6,2);const co=m.zonas?m.xdiv+1.05:.3,ct=m.zonas?yz-t/2:L-e,cf=wi-.9/m.tan;if(cf-co>1.1){mu(co,ct-.01,cf-co,.6,.86,[206,198,184]);mu(co,ct-.01,cf-co,.6,.9,[60,66,70],.86)}
    if((m.La?Math.min(m.yAlt,L-m.Dz):L-m.Dz)>2.3){const xs=wi-.85;mu(xs-.5,e+2.3,.63,1.8,.42,[110,132,140]);mu(xs+.13,e+2.3,.22,1.8,.8,[94,116,124]);mu(xs-1.25,e+1.85,.45,.9,.4,[186,150,104])}
    if(m.La){const e0=S.xEsc-m.anEsc/2,e1=S.xEsc+m.anEsc/2,w=m.wl/2,PA=[204,164,104];
      for(let i=1;i<m.pel;i++){const q=i/m.pel,y=m.yTop-m.run*(1-q);caja(e0,e1,y-.1,y+.1,S.hl*q-.04,S.hl*q,PA)}
      pon(3,3);const y1=L-e,hu=m.hueco&&m.yTop>m.yAlt+.05;if(hu){caja(-w,e0,m.yAlt,m.yTop,m.zbAlt,S.hl,PA);caja(e1,w,m.yAlt,m.yTop,m.zbAlt,S.hl,PA)}caja(-w,w,hu?m.yTop:m.yAlt,y1,m.zbAlt,S.hl,PA);
      pon(3.2,3.2);if(m.wl>1.7&&y1-m.yAlt-(hu?m.yTop-m.yAlt:0)>2.2){caja(-.7,.7,y1-2.05,y1-.15,S.hl,S.hl+.22,[236,236,232]);caja(-.6,.6,y1-.5,y1-.2,S.hl+.22,S.hl+.3,B)}
      const zb=S.hl+.95,a=Math.max(0,m.anchoInt(zb)/2-.05);pon(3.4,2.9);for(const [p,q] of hu||m.yTop>m.yAlt+.05?[[-a,a]]:[[-a,Math.min(a,e0)],[Math.max(-a,e1),a]])if(q-p>.1){caja(p,q,m.yAlt,m.yAlt+.05,zb-.05,zb,cP2);for(let x=p;x<q;x+=.25)caja(x,x+.03,m.yAlt+.01,m.yAlt+.04,S.hl,zb-.05,cP2)}}
    tras=undefined;
  }
}
// cotas del lado más cercano a quien mira; las alturas van en el borde opuesto
function cotas3D(zt){
  const yaw=camara.yaw;
  const {W,L,H,T}=S,m=M,fr=Math.cos(yaw)>=0,sx=Math.sin(yaw)<=0?1:-1,ye=fr?0:L,yo=fr?-Math.max(T,S.af)-.7:L+S.at+.7,xl=sx*(W/2+.8),out=[];
  const add=(a,b,t,ref)=>out.push({a,b,t,ref}),yb=fr?-T:L,lado=Math.abs(Math.cos(yaw))<.3,frente=Math.abs(Math.sin(yaw))<.2; // de perfil o de frente se omiten las cotas que no se leen
  if(!lado)add([-W/2,yo,-zt],[W/2,yo,-zt],f(W),[[[-W/2,yb,-zt],[-W/2,yo,-zt]],[[W/2,yb,-zt],[W/2,yo,-zt]]]);
  if(!frente)add([xl,0,-zt],[xl,L,-zt],f(L),[[[sx*W/2,0,-zt],[xl,0,-zt]],[[sx*W/2,L,-zt],[xl,L,-zt]]]);
  if(T>0&&!frente)add([xl,-T,-zt],[xl,0,-zt],f(T),[[[sx*W/2,-T,-zt],[xl,-T,-zt]]]);
  const x1=-sx*(W/2+(m.La?1.5:.7)),x2=-sx*(W/2+.5);
  if(lado)add([0,yo,0],[0,yo,H],f(H),[[[0,ye,H],[0,yo,H]],[[0,ye,0],[0,yo,0]]]);
  else add([x1,ye,0],[x1,ye,H],f(H),[[[0,ye,H],[x1,ye,H]],[[-sx*W/2,ye,0],[x1,ye,0]]]);
  if(m.La&&!lado)add([x2,ye,0],[x2,ye,S.hl],f(S.hl),[[[-sx*m.anchoExt(S.hl)/2,ye,S.hl],[x2,ye,S.hl]]]);
  const e=.4,nx=sx*m.sin*e,nz=m.cos*e,yp=fr?-S.af:L+S.at;
  if(!lado)add([sx*W/2+nx,yp,nz],[nx,yp,H+nz],f(m.Lp));
  return out;
}
/** Encuadre de la casa: qué debe caber, sombra del terreno y cotas. */
export function dibuja(cv,caras,conCotas){
  const zt=ZT(),pts=[];for(const x of [-S.W/2,S.W/2])for(const y of [-Math.max(S.T,S.af),S.L+S.at])for(const z of [-zt-M.lad.baja(x,y),0])pts.push([x,y,z]);
  for(const y of [-S.af,S.L+S.at])pts.push([0,y,S.H+.1]);
  pinta(cv,caras,camara,{cen:[0,(S.L-S.T)/2,(S.H-zt)/2],D:Math.hypot(S.W,S.L+S.T,S.H+zt)/2*4.2,pts,cot:conCotas?cotas3D(zt):[],margen:conCotas?[30,13]:[10,8],piso:'#d2dcd8',
    sombra:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[a*(S.W/2+.5),b<0?-S.T-.5:S.L+.5]).map(([x,y])=>[x,y,-zt-M.lad.baja(x,y)])});
}
