/** Casa container: vista 3D por fuera, por dentro y por etapa. */
import {amuebla,caja as caja0,cajas} from '../comun/muebles';
import {TUBO,anota,calorEn,tubos} from '../comun/calor3d';
import { COLOR_INT } from '../comun/interior';
import { pinta } from '../comun/tres';
import { f } from '../comun/util';
import { M, S } from './estado.js';
import { A, AI, COLOR, GL, TAB, altCub } from './modelo.js';
import { RG, muebles, muro, perfilTecho } from './planos.js';

export const camara={yaw:-.75,pitch:.42};
// modo: 'fuera', 'dentro0', 'dentro1'... o número de etapa (1 a 9)
export function arma3D(modo){
  const num=typeof modo=='number',out=[];let nivel=0;
  const cara=(p,col,hacia)=>{const u=[0,1,2].map(i=>p[1][i]-p[0][i]),w=[0,1,2].map(i=>p[2][i]-p[0][i]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const k=Math.hypot(...n)||1;n=n.map(x=>x/k);if(n[0]*hacia[0]+n[1]*hacia[1]+n[2]*hacia[2]<0){p=[...p].reverse();n=n.map(x=>-x)}const o={p,col,n,ni:nivel};out.push(o);return o};
  const bloque=(x0,x1,y0,y1,z0,z1,col,seg=1.2,lados='xXyYzZ')=>{const nx=Math.max(1,Math.round((x1-x0)/seg)),ny=Math.max(1,Math.round((y1-y0)/seg));
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c=y0+(y1-y0)*j/ny,d=y0+(y1-y0)*(j+1)/ny;
      if(i==0&&lados.includes('x'))cara([[a,c,z0],[a,d,z0],[a,d,z1],[a,c,z1]],col,[-1,0,0]);if(i==nx-1&&lados.includes('X'))cara([[b,c,z0],[b,d,z0],[b,d,z1],[b,c,z1]],col,[1,0,0]);
      if(j==0&&lados.includes('y'))cara([[a,c,z0],[b,c,z0],[b,c,z1],[a,c,z1]],col,[0,-1,0]);if(j==ny-1&&lados.includes('Y'))cara([[a,d,z0],[b,d,z0],[b,d,z1],[a,d,z1]],col,[0,1,0]);
      if(lados.includes('Z'))cara([[a,c,z1],[b,c,z1],[b,d,z1],[a,d,z1]],col,[0,0,1])}};
  const bl=(m,u0,u1,v0,v1,z0,z1,col,seg)=>{const [x,y,w,h]=RG(m,u0,u1,v0,v1);bloque(x,x+w,-y-h,-y,z0,z1,col,seg)};
  const GR=[172,180,184],col=COLOR[S.color][1],osc=col.map(v=>v*.82),bor=col.map(v=>v*.7);
  nivel=-5;if(M.losa)M.mods.filter(m=>!m.n).forEach(m=>bloque(m.x0-.3,m.x1+.3,m.y0-.3,m.y1+.3,-.15,0,GR,3));
  else M.ap.forEach(p=>bloque(p.x-S.dPil/2,p.x+S.dPil/2,p.y-S.dPil/2,p.y+S.dPil/2,-S.hPil-M.lad.baja(p.x,p.y),0,GR,3));
  if(modo===1)return out;
  const NAR=[176,98,38],colu=()=>M.cols.forEach(p=>{nivel=(p.m.n-1)*10;bloque(p.x-.07,p.x+.07,p.y-.07,p.y+.07,0,p.h,NAR,3)});
  const dent=num?(modo==7||modo==8?0:-1):String(modo).startsWith('dentro')?+modo.slice(6):-1;
  if(dent>=0){
    const hc=1.15,cal=calorEn('C'),hechas=[],listo=!cal.p.length;M.mods.filter(m=>m.n<dent).forEach(m=>{nivel=m.n*10;bloque(m.x0,m.x1,m.y0,m.y1,m.z,m.z+m.H,col.map(v=>v*.35+150),1.5)});
    M.mods.filter(m=>m.n==dent).forEach(m=>{const zp=m.z+.165;nivel=dent*10;bloque(m.x0,m.x1,m.y0,m.y1,m.z,zp,bor,1.6);
      nivel=dent*10+1;m.amb.forEach(o=>{const [x,y,w,h]=RG(m,o.u0,o.u1,o.v0,o.v1);cara([[x,-y,zp+.002],[x+w,-y,zp+.002],[x+w,-y-h,zp+.002],[x,-y-h,zp+.002]],o.k=='bano'?[206,220,226]:[222,196,152],[0,0,1])});
      nivel=dent*10+2;const te=(m.L-m.T.li)/2+M.eI,tv=(A-AI)/2+M.eI;
      for(const c of 'IDFP'){const lado='ID'.includes(c),L=lado?m.L:A,es=Math.max(.05,lado?tv:te),W=(a,b,z0,z1,co,e0=0,e1=es)=>{if(b-a<.01||z1-z0<.01)return;const [x,y,w,h]=muro(m,c,a,b,e0,e1);bloque(x,x+w,-y-h,-y,z0,z1,co,.9);if(co===col&&S.lado=='dentro'&&S.int!='tabla'){const [x,y,w,h]=muro(m,c,a,b,e1-.03,e1+.002);bloque(x,x+w,-y-h,-y,z0,z1,COLOR_INT[S.int],1)}};
        let p=lado?0:es;const fi=lado?L:L-es;m.cuts[c].forEach(k=>{W(p,k.a,zp,zp+hc,col);if(k.t=='ventana'&&k.z<hc){W(k.a,k.b,zp,zp+k.z,col);W(k.a,k.b,zp+k.z,zp+hc,[168,200,216],es*.3,es*.5)}else if(k.t=='ventana')W(k.a,k.b,zp,zp+hc,col);p=Math.max(p,k.b)});W(p,fi,zp,zp+hc,col)}
      m.tab.forEach(t=>{const co=S.rtab=='tabla'?[232,232,228]:COLOR_INT[S.rtab];if(t.lon){if(t.p[0]-t.a>.02)bl(m,t.a,t.p[0],t.v,t.v+TAB,zp,zp+hc,co,.9);if(t.b-t.p[1]>.02)bl(m,t.p[1],t.b,t.v,t.v+TAB,zp,zp+hc,co,.9)}else{if(t.p[0]-m.v0>.02)bl(m,t.u,t.u+TAB,m.v0,t.p[0],zp,zp+hc,co,.9);if(m.v1-t.p[1]>.02)bl(m,t.u,t.u+TAB,t.p[1],m.v1,zp,zp+hc,co,.9)}});
      if(!num||modo==8){const CM={cama:[236,236,232],almohada:[250,250,250],ropero:[176,142,100],ducha:[190,214,224],inodoro:[248,248,248],lavamanos:[244,246,246],'mesón':[206,198,184],refrigerador:[214,218,220],lavaplatos:[160,170,176],encimera:[60,66,70],'sofá':[110,132,140],respaldo:[94,116,124],mesa:[186,150,104],silla:[150,120,86],escritorio:[186,150,104],repisa:[186,160,124]};
        m.amb.forEach(o=>{let oc=[];if(o.k=='estar'&&!listo){const cu=[];for(const c of 'IDFP')m.cuts[c].filter(k=>k.t!='ventana').forEach(k=>cu.push(c=='I'?{y0:k.a,y1:k.b,x0:0,x1:o.v0+.75}:c=='D'?{y0:k.a,y1:k.b,x0:o.v1-.75,x1:A}:c=='F'?{x0:k.a,x1:k.b,y0:0,y1:o.u0+.75}:{x0:k.a,x1:k.b,y0:o.u1-.75,y1:m.L}));m.tab.forEach(t=>{if(!t.cie)cu.push(t.lon?{y0:t.p[0],y1:t.p[1],x0:t.v-.7,x1:t.v+.7}:{x0:t.p[0],x1:t.p[1],y0:t.u-.7,y1:t.u+.7})});
          const hu=[...m.cuts.I.map(k=>['I',k]),...m.cuts.D.map(k=>['D',k])].filter(x=>x[1].t=='ventana').map(([l,k])=>({lado:l,a:k.a,b:k.b,z:k.z})),pz=amuebla({x0:o.v0,x1:o.v1,y0:o.u0,y1:o.u1},cal.p.filter(p=>!hechas.some(h=>h.s==p.s)),{pasos:cu,huecos:hu,techo:()=>m.hf??2.3});hechas.push(...pz);oc=pz.filter(q=>q.s!='bomba').map(q=>caja0(q));pz.forEach(q=>cajas(q).forEach(b=>{if(b.z0<1.15)bl(m,b.y0,b.y1,b.x0,b.x1,zp+b.z0,zp+Math.min(b.z1,1.15),b.col,2)}))}
          if(cal.losa){const nv=nivel;nivel=dent*10+1.1;tubos({x0:o.v0,x1:o.v1,y0:o.u0,y1:o.u1},cal.losa,zp+.01).forEach(q=>{const [a,b]=GL(m,q.a[1],q.a[0]),[c,d]=GL(m,q.b[1],q.b[0]);out.push({a:[a,b,q.a[2]],b:[c,d,q.b[2]],col:TUBO,w:.02,ni:nivel})});nivel=nv}
          muebles(m,o).filter(k=>!oc.some(q=>k.v0<q.x1&&k.v1>q.x0&&k.u0<q.y1&&k.u1>q.y0)).forEach(k=>bl(m,k.u0,k.u1,k.v0,k.v1,zp+(['almohada'].includes(k.t)?.5:['lavaplatos','encimera'].includes(k.t)?.9:0),zp+Math.min(k.h,1.15),CM[k.t]||[200,190,170],2))})}});
    M.cubs.filter(c=>c.n==dent).forEach(c=>{const zp=c.z+.165,Y=c.eje=='y',cv=t=>Y?[c.x0,c.x1,t,t+.08]:[t,t+.08,c.y0,c.y1];if(c.uso!='cochera'){nivel=dent*10+.5;bloque(c.x0,c.x1,c.y0,c.y1,c.z,zp,c.uso=='interior'?[222,196,152]:[196,158,112],1)}
      nivel=dent*10+2;if(c.fr!='abierto')bloque(...cv(c.i0),zp,zp+1.15,c.fr=='vidrio'?[168,200,216]:[232,232,228],.9);if(c.fo!='abierto')bloque(...cv(c.i1-.08),zp,zp+1.15,c.fo=='vidrio'?[168,200,216]:[232,232,228],.9);
      if(!num||modo==8){const mx=(c.x0+c.x1)/2,my=(c.y0+c.y1)/2,b=(w,h,dx,dy,z,co)=>Y?bloque(mx+dx-w/2,mx+dx+w/2,my+dy-h/2,my+dy+h/2,zp,zp+z,co,2):bloque(mx+dy-h/2,mx+dy+h/2,my+dx-w/2,my+dx+w/2,zp,zp+z,co,2);
        if(c.uso=='cochera'){if(c.l>4.6&&c.w>2.2){const z0=-S.hPil-M.lad.baja(mx,my),q=(w,h,z1,z2,co)=>Y?bloque(mx-w/2,mx+w/2,my-h/2,my+h/2,z0+z1,z0+z2,co,5):bloque(mx-h/2,mx+h/2,my-w/2,my+w/2,z0+z1,z0+z2,co,5);q(1.75,4.3,.25,.85,[178,70,56]);q(1.5,2.2,.85,1.4,[70,84,92])}}else if(c.w>2.4&&c.l>3){b(1.9,.85,0,-c.l*.2,.42,[110,132,140]);b(.9,.55,0,-c.l*.2+1.2,.38,[186,150,104]);if(c.l>6)b(.9,1.7,0,c.l*.22,.74,[186,150,104])}}});
    anota(cal,hechas);if(dent==0)colu();
    return out;
  }
  const cortes=!num||modo>=4,vid=!num||modo>=5,techo=(!num||modo>=6);
  [...M.mods].sort((a,b)=>a.n-b.n).forEach(m=>{nivel=m.n*10;const z0=m.z,z1=m.z+m.H;
    // paredes en franjas, para que se lea la plancha ondulada
    for(const c of 'IDFP'){const lado='ID'.includes(c),L=lado?m.L:A,n=Math.round(L/.3),hac=[[c=='I'?-1:c=='D'?1:0,c=='F'?-1:c=='P'?1:0]].map(([v,u])=>m.r?[u,v,0]:[v,u,0])[0],pt=(a,z)=>{const [x,y]=muro(m,c,a,a,0,0);return[x,-y,z]};
      if(S.lado!='fuera'||num&&modo<9)for(let i=0;i<n;i++)cara([pt(L*i/n,z0),pt(L*(i+1)/n,z0),pt(L*(i+1)/n,z1),pt(L*i/n,z1)],i==0||i==n-1?bor:i%2?col:osc,hac);
      else for(let i=0;i<Math.ceil(L/1.2);i++){const q=Math.ceil(L/1.2);cara([pt(L*i/q,z0),pt(L*(i+1)/q,z0),pt(L*(i+1)/q,z1),pt(L*i/q,z1)],i%2?[196,158,112]:[188,150,104],hac)}
      if(cortes)m.cuts[c].filter(k=>k.t!='paso'||!vid).forEach(k=>{const zb=z0+.15+k.z,out2=hac.map(v=>v*.03),q=(a,z,e)=>{const p=pt(a,z);return[p[0]+hac[0]*e,p[1]+hac[1]*e,z]};
        for(const [e,d,co] of [[.06,.012,vid?[246,247,246]:[232,176,84]],[0,.022,vid&&k.t!='abierto'?[126,166,186]:[44,50,54]]]){const n2=Math.max(1,Math.round((k.b-k.a)/1.2));for(let i=0;i<n2;i++){const a=k.a-e+(k.b-k.a+2*e)*i/n2,b=k.a-e+(k.b-k.a+2*e)*(i+1)/n2;cara([q(a,zb-(k.z?e:0),d),q(b,zb-(k.z?e:0),d),q(b,zb+k.h+e,d),q(a,zb+k.h+e,d)],co,hac).enc=1+d*20}}});}
    const [x,y,w,h]=RG(m,0,m.L,0,A);const sT=(lado)=>lado;const nq=Math.round(m.L/1.2);for(let i=0;i<nq;i++){const [a,b,c,d]=RG(m,m.L*i/nq,m.L*(i+1)/nq,0,A);cara([[a,-b,z1],[a+c,-b,z1],[a+c,-b-d,z1],[a,-b-d,z1]],i%2?col:osc,[0,0,1])}
    if(techo&&m.techo){const t=perfilTecho(m),P=(u,v,z)=>{const [a,b]=GL(m,u,v);return[a,b,z]};
      m.tt.forEach(([p0,p1])=>{nivel=m.n*10+5;const q=Math.max(1,Math.round(p1-p0));for(let i=0;i<q;i++){const a=p0+(p1-p0)*i/q,b=p0+(p1-p0)*(i+1)/q;cara([P(a,t.lo,z1+t.za),P(b,t.lo,z1+t.za),P(b,t.hi,z1+t.zb),P(a,t.hi,z1+t.zb)],i%2?[142,152,158]:[132,143,149],[0,0,1]).enc=.5;
        for(const [v,z] of [[t.lo,t.za],[t.hi,t.zb]]){const s=(v>A/2)?1:-1,hv=m.r?[0,s,0]:[s,0,0];cara([P(a,v,z1+z-.06),P(b,v,z1+z-.06),P(b,v,z1+z),P(a,v,z1+z)],[96,108,114],hv)}}
      for(const [u,s] of [[p0,-1],[p1,1]])cara([P(u,t.lo,z1+t.za-.06),P(u,t.hi,z1+t.zb-.06),P(u,t.hi,z1+t.zb),P(u,t.lo,z1+t.za)],[96,108,114],m.r?[s,0,0]:[0,s,0])});
      // bajo el techo se ve la cámara ventilada
      nivel=m.n*10+4;for(const [v,z] of [[t.lo>0?A:0,.12],[t.hi>0?A:0,t.zb]]){const s=v>A/2?1:-1;for(const [p0,p1] of m.tt)for(let u=Math.max(.08,p0+.08);u<Math.min(m.L,p1);u+=1.5)cara([P(u,v,z1),P(u+.06,v,z1),P(u+.06,v,z1+z-.05),P(u,v,z1+z-.05)],[90,100,106],m.r?[0,s,0]:[s,0,0])}}
  });
  // espacios techados: van entre los containers de su piso, detrás del que está más cerca
  if(!num||modo>=4)M.cubs.forEach(c=>{const Y=c.eje=='y',z=c.z+c.H,t=altCub(S,c),m=(c.p+c.q)/2,Q=(a,l,h)=>Y?[a,l,h]:[l,a,h],eje=Y?[1,0,0]:[0,1,0];
    nivel=c.n*10;if(c.vip)bloque(c.x0,c.x1,c.y0,c.y1,c.z,c.z+.15,c.cerr?[210,184,140]:[196,158,112],1);
    if(num&&modo==4)return;
    const ci=(l,q,s)=>{if(q=='abierto')return;const n=Math.max(2,Math.round(c.w/1.2)),nn=Y?[0,s,0]:[s,0,0];for(let i=0;i<n;i++)cara([Q(c.p+c.w*i/n+.03,l,c.z+.18),Q(c.p+c.w*(i+1)/n-.03,l,c.z+.18),Q(c.p+c.w*(i+1)/n-.03,l,z),Q(c.p+c.w*i/n+.03,l,z)],q=='vidrio'?[126,166,186]:col,nn)};ci(c.i0+.02,c.fr,-1);ci(c.i1-.02,c.fo,1);
    if(techo&&!(num&&modo<6))c.libre.forEach(([a,b])=>{nivel=c.n*10+5;const n=Math.max(1,Math.round((b-a)/1));for(let i=0;i<n;i++){const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n,cc=i%2?[158,167,172]:[148,158,164];for(const [p,q,s] of [[c.p,m,-1],[m,c.q,1]]){const h1=p==m?t.cum:t.b,h2=q==m?t.cum:t.b;cara([Q(p,u,z+h1),Q(q,u,z+h2),Q(q,v,z+h2),Q(p,v,z+h1)],cc,[0,0,1])}}
      nivel=c.n*10+4;for(const [l,s] of [[a,-1],[b,1]])cara([Q(c.p,l,z),Q(c.q,l,z),Q(c.q,l,z+t.b),Q(m,l,z+t.cum),Q(c.p,l,z+t.b)],[96,108,114],Y?[0,s,0]:[s,0,0])})});
  colu();
  // escalera exterior
  if(!num||modo>=9)M.esc.forEach(e=>{const z=e.m.z+.12,G2=[120,130,136],q=e.des;nivel=(e.n-1)*10;bloque(q.x0,q.x1,q.y0,q.y1,z-.06,z,G2,2);for(let i=1;i<e.np;i++){const t=e.t0+e.d*(i-.5)*e.hu,[a,b]=e.pt(t-.12,.05),[c,d]=e.pt(t+.12,.95);bloque(Math.min(a,c),Math.max(a,c),Math.min(b,d),Math.max(b,d),z-e.alto*i/e.np-.04,z-e.alto*i/e.np,G2,2)}});
  return out;
}
function cotas3D(capa){
  const {yaw}=camara;
  const b=M.bb,z=-S.hPil,cy=Math.cos(yaw),sy=Math.sin(yaw),fr=cy>=0,der=sy<=0,yo=fr?b.y0-.9:b.y1+.9,ye=fr?b.y0:b.y1,xo=der?b.x1+.9:b.x0-.9,xe=der?b.x1:b.x0,xa=der?b.x0-.7:b.x1+.7,xq=der?b.x0:b.x1,o=[],add=(a,c,t,ref)=>o.push({a,b:c,t:f(t),ref});
  if(Math.abs(cy)>.25)add([b.x0,yo,z],[b.x1,yo,z],b.x1-b.x0,[[[b.x0,ye,z],[b.x0,yo,z]],[[b.x1,ye,z],[b.x1,yo,z]]]);
  if(Math.abs(sy)>.25)add([xo,b.y0,z],[xo,b.y1,z],b.y1-b.y0,[[[xe,b.y0,z],[xo,b.y0,z]],[[xe,b.y1,z],[xo,b.y1,z]]]);
  if(!capa.startsWith('dentro')){const h=Math.max(...M.mods.map(m=>m.z+m.H));add([xa,ye,0],[xa,ye,h],h,[[[xq,ye,h],[xa,ye,h]],[[xq,ye,0],[xa,ye,0]]])}
  return o;
}
/** Encuadre del conjunto: caja que lo contiene, sombra del terreno y cotas. */
export function dibuja(cv,caras,conCotas,capa){
  const b=M.bb,pts=[];for(const x of [b.x0-.3,b.x1+.3])for(const y of [b.y0-.3,b.y1+.3])for(const z of [b.z0,b.z1])pts.push([x,y,z]);
  pinta(cv,caras,camara,{cen:[(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2],D:Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)/2*4.2,pts,cot:conCotas?cotas3D(capa):[],margen:conCotas?[30,13]:[10,8],piso:'#d3dce0',velo:[214,221,225],
    sombra:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[p<0?b.x0-.7:b.x1+.7,q<0?b.y0-.7:b.y1+.7]).map(([x,y])=>[x,y,-S.hPil-M.lad.baja(x,y)])});
}
