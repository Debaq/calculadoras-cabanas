/** Casa container: láminas en SVG. */
import { hoja as lienzo } from '../comun/hoja';
import { lineaSuelo } from '../comun/hoja';
import { G as G9 } from '../comun/suelo';
import { f } from '../comun/util';
import { M, S } from './estado.js';
import { A, AI, COLOR, GL, REC, TAB, TUBOS, altCub } from './modelo.js';

export function muebles(m,o){
  const L=o.u1-o.u0,V=o.v1-o.v0,I=m.cir=='D',r=[],p=(u0,u1,a,b,h,t)=>{u0=Math.max(0,u0);u1=Math.min(L,u1);b=Math.min(V,b);if(u1-u0<.1||b-a<.1)return;r.push({u0:o.u0+u0,u1:o.u0+u1,v0:I?o.v0+a:o.v1-b,v1:I?o.v0+b:o.v1-a,h,t})};
  const ini=o.i==0||o.i<m.rec.length-1; // cabecera hacia el comienzo salvo en el último ambiente
  const e=(a,b)=>ini?[a,b]:[L-b,L-a];
  if(o.k=='dorm'&&L>=2){const an=V>1.9?1.4:.9;p(...e(.05,2),.04,.04+an,.5,'cama');p(...e(.05,.5),.12,an-.04,.6,'almohada');if(L>=2.75)p(...e(L-.6,L-.02),.02,Math.min(V-.9,1.35),2,'ropero')}
  if(o.k=='bano'){p(.03,.85,.03,Math.min(.88,V-.03),.12,'ducha');if(L>1.35)p(.98,1.36,.03,.68,.42,'inodoro');if(L>1.95)p(1.5,2,.03,.48,.85,'lavamanos');else p(.98,1.45,V-.45,V-.03,.85,'lavamanos')}
  if(o.k=='cocina'){const n=Math.min(3,L-.1);p(.05,.05+n-.62,.02,.62,.9,'mesón');p(n-.55,n+.05,.02,.64,1.75,'refrigerador');p(.3,.8,.12,.5,.92,'lavaplatos');if(n>2)p(1.1,1.65,.1,.55,.92,'encimera')}
  if(o.k=='estar'){const s=Math.min(2,L-.4),c=(L-s)/2;p(c,c+s,.05,.85,.42,'sofá');p(c,c+s,.05,.25,.8,'respaldo');if(V>1.9)p(L/2-.45,L/2+.45,1.1,1.5,.4,'mesa')}
  if(o.k=='comedor'){const s=Math.min(1.5,L-.8),c=(L-s)/2;p(c,c+s,.45,1.2,.74,'mesa');for(const q of [.25,.75]){p(c+s*q-.2,c+s*q+.2,.03,.4,.45,'silla');p(c+s*q-.2,c+s*q+.2,1.25,1.62,.45,'silla')}}
  if(o.k=='estudio'){p(.1,Math.min(L-.1,1.5),.02,.62,.74,'escritorio');p(.55,1,.68,1.1,.45,'silla')}
  if(o.k=='bodega')p(.02,L-.02,.02,.45,1.8,'repisa');
  return r;
}
export const C={t:'#1c2b33',g:'#8b9ba3',tz:'#1b57c4',p:'#e9b45f',p2:'#a86b12',v:'#cfe3ee',m:'#eef2f4',s:'#c9d3d8',ac:'#5c6f7a',ais:'#f3e2b8'};
/** Lienzo común con los colores de esta casa. */
const hoja = (x0, x1, y0, y1, pad, cw) => lienzo(x0, x1, y0, y1, pad, cw, S.cotasPl, C, false);
export const RG=(m,u0,u1,v0,v1)=>m.r?[m.x0+u0,-(m.y0+v1),u1-u0,v1-v0]:[m.x0+v0,-(m.y0+u1),v1-v0,u1-u0];
export const muro=(m,c,a,b,e0,e1)=>c=='I'?RG(m,a,b,e0,e1):c=='D'?RG(m,a,b,A-e1,A-e0):c=='F'?RG(m,e0,e1,a,b):RG(m,m.L-e1,m.L-e0,a,b);
export const holg=b=>Math.max(0,((b.y1-b.y0)/2.1-(b.x1-b.x0))/2); // para que un container solo no salga gigante
export const NCUB={terraza:'Terraza techada',interior:'Sala',cochera:'Cochera'};
// contorno que incluye las escaleras
export const bbE=()=>{const b={...M.bb};M.esc.forEach(e=>[e.b,e.des].forEach(q=>{b.x0=Math.min(b.x0,q.x0);b.x1=Math.max(b.x1,q.x1);b.y0=Math.min(b.y0,q.y0);b.y1=Math.max(b.y1,q.y1)}));return b};
export function plantaC(n){return cw=>{
  const b=M.pisos>1?bbE():M.bb,al=0,o_=holg(b),g=hoja(b.x0-o_,b.x1+o_,-b.y1,-b.y0,{l:o_>1?2.5:5.4,r:o_>1?1:2.6,t:3.4,b:4.8},cw),ei=M.eI,ext=S.lado=='fuera'?S.eAis+.03:0;
  M.mods.filter(m=>m.n==n-1&&n>0).forEach(m=>g.rc(m.x0,-m.y1,m.x1-m.x0,m.y1-m.y0,'none',C.g,.8,[5,4]));
  M.cubs.filter(c=>c.n==n).forEach(c=>{const w=c.x1-c.x0,h=c.y1-c.y0,Y=c.eje=='y';g.rc(c.x0,-c.y1,w,h,c.uso=='terraza'?'#f4ead6':c.uso=='interior'?'#fff':'#eceff1',C.t,.8);
    if(c.uso=='terraza')for(let t=.3;t<(Y?w:h);t+=.3)Y?g.ln(c.x0+t,-c.y1,c.x0+t,-c.y0,C.s,.5):g.ln(c.x0,-c.y0-t,c.x1,-c.y0-t,C.s,.5);
    c.libre.forEach(([a,b])=>{for(let t=a;t<=b+.01;t+=(b-a)/Math.ceil((b-a)/1.2))Y?g.ln(c.x0,-t,c.x1,-t,C.g,.7,[4,3]):g.ln(t,-c.y0,t,-c.y1,C.g,.7,[4,3])});
    for(const [q,e] of [['fr',0],['fo',1]]){if(c[q]=='abierto')continue;const t=e?c.i1:c.i0,z=.09,vid=c[q]=='vidrio';const R4=Y?[c.x0,-t-(e?0:z),w,z]:[t-(e?z:0),-c.y1,z,h];g.rc(...R4,vid?C.v:C.t,C.t,.9);if(vid)Y?g.ln(c.x0+w/2,R4[1],c.x0+w/2,R4[1]+z,C.t,1.4):g.ln(R4[0],-c.y0-h/2,R4[0]+z,-c.y0-h/2,C.t,1.4)}
    if(c.uso=='cochera'){const aw=1.8,al=4.4,cx=(c.x0+c.x1)/2,cy=-(c.y0+c.y1)/2;if((Y?h:w)>4.6&&(Y?w:h)>2.2)g.rc(cx-(Y?aw:al)/2,cy-(Y?al:aw)/2,Y?aw:al,Y?al:aw,'#fff',C.g,.9)}
    const cx=(c.x0+c.x1)/2,cy=-(c.y0+c.y1)/2;g.tx(cx,cy,NCUB[c.uso],{b:1,dy:-.5});g.tx(cx,cy,f(c.area,1)+' m²',{dy:.6,s:.85})});
  const ms=M.mods.filter(m=>m.n==n);
  ms.forEach(m=>{const l=(c)=>'ID'.includes(c)?m.L:A;
    if(ext)g.rc(m.x0-ext,-m.y1-ext,m.x1-m.x0+2*ext,m.y1-m.y0+2*ext,C.ais,C.g,.6);
    g.rc(m.x0,-m.y1,m.x1-m.x0,m.y1-m.y0,ei?C.ais:'#fff',C.t,1);g.rc(...RG(m,m.e0,m.e1,m.v0,m.v1),'#fff',C.g,.6);
    m.amb.forEach(o=>{if(o.k=='bano')g.rc(...RG(m,o.u0,o.u1,o.v0,o.v1),'#edf5f8',null)});
    for(const c of 'IDFP')g.rc(...muro(m,c,0,l(c),0,.045),C.ac,C.ac,.4)});
  // vanos sobre los muros
  ms.forEach(m=>{const e=(m.L-m.T.li)/2+ei,ev=(A-AI)/2+ei;for(const c of 'IDFP')m.cuts[c].forEach(k=>{const es='ID'.includes(c)?ev:e,[x,y,w,h]=muro(m,c,k.a,k.b,-.012,es+.012);
      g.rc(x,y,w,h,'#fff',null);
      if(k.t=='ventana'){const q=muro(m,c,k.a,k.b,0,Math.max(.07,es*.6));g.rc(...q,C.v,C.t,.8)}
      const P=(a,d)=>{const [x,y]=muro(m,c,a,a,d,d);return[x,y]};
      if(k.t=='abierto')g.rc(x,y,w,h,'#fff',null);if(k.t=='puerta'){const w=k.b-k.a;if(w>1.2){g.ln(...P(k.a,.02),...P((k.a+k.b)/2+.05,.02),C.t,1.4);g.ln(...P((k.a+k.b)/2-.05,.055),...P(k.b,.055),C.t,1.4)}else abre(g,P(k.a,0),P(k.b,0),P(k.a,-w))}
      if(k.t=='paso'&&k.p&&m.i==S.pasos[k.paso].a){abre(g,P(k.a,es),P(k.b,es),P(k.a,es+(k.b-k.a)))}
      for(const s of [k.a,k.b]){const q=muro(m,c,s-.03,s+.03,0,.06);g.rc(...q,C.p2,C.t,.4)}})});
  ms.forEach(m=>{
    m.tab.forEach(t=>{const [p,q]=t.p;if(t.lon){g.rc(...RG(m,t.a,p,t.v,t.v+TAB),C.t,C.t,.4);g.rc(...RG(m,q,t.b,t.v,t.v+TAB),C.t,C.t,.4);const d=m.cir=='D'?-1:1,xy=(u,v)=>{const [x,y]=GL(m,u,v);return[x,-y]};abre(g,xy(p,t.v+TAB/2),xy(q,t.v+TAB/2),xy(p,t.v+TAB/2+d*(q-p)))}
      else if(t.cie)g.rc(...RG(m,t.u,t.u+TAB,m.v0,m.v1),C.t,C.t,.4);else{g.rc(...RG(m,t.u,t.u+TAB,m.v0,p),C.t,C.t,.4);g.rc(...RG(m,t.u,t.u+TAB,q,m.v1),C.t,C.t,.4);const xy=(u,v)=>{const [x,y]=GL(m,u,v);return[x,-y]},I=m.cir=='D';abre(g,xy(t.u+TAB/2,I?q:p),xy(t.u+TAB/2,I?p:q),xy(t.u+TAB/2-(q-p),I?q:p))}});
    m.amb.forEach(o=>{muebles(m,o).forEach(k=>{const q=RG(m,k.u0,k.u1,k.v0,k.v1);if(k.t=='inodoro')g.ci(q[0]+q[2]/2,q[1]+q[3]/2,.19,'#fff',C.g,.9);else g.rc(...q,['almohada','respaldo','refrigerador','encimera'].includes(k.t)?C.m:'#fff',C.g,.8)});
      const [x,y]=GL(m,(o.u0+o.u1)/2,m.r?(m.v0+m.v1)/2:(o.v0+o.v1)/2),ar=(o.u1-o.u0)*(o.v1-o.v0);g.tx(x,-y,REC[o.k],{b:1,s:.92,dy:-.5});g.tx(x,-y,f(ar,1)+' m²',{s:.8,dy:.55})})});
  // lo que queda encima, pilares y escaleras
  M.mods.filter(m=>m.n==n+1&&m.pts.some(p=>!p.esq)).forEach(m=>g.rc(m.x0,-m.y1,m.x1-m.x0,m.y1-m.y0,'none','#b0621b',1.1,[7,4]));
  M.mods.filter(m=>m.n==n+1).forEach(m=>m.pts.filter(p=>p.col||!p.esq).forEach(p=>g.rc(p.x-.08,-p.y-.08,.16,.16,'#b0621b',C.t,.8)));
  M.esc.filter(e=>e.n==n||e.n==n+1&&n==0).forEach(e=>{const R4=q=>[q.x0,-q.y1,q.x1-q.x0,q.y1-q.y0];g.rc(...R4(e.b),'#fff',C.t,.9);if(e.n==n)g.rc(...R4(e.des),'#fff',C.t,.9);const d=e.d*e.hu;for(let i=1;i<e.np-1;i++){const [a,c]=e.pt(e.t0+d*i,.05),[p,q]=e.pt(e.t0+d*i,.95);g.ln(a,-c,p,-q,C.t,.5)}const [x,y]=e.pt(e.t1,.5);g.tx(x,-y,n==0?'Sube':'Baja',{s:.8,dy:0})});
  // cotas
  g.dh(b.x0,b.x1,-b.y0+ext,1.9);const m0=ms[0];if(m0){if(!m0.r){let y=m0.y0;m0.amb.forEach(o=>{g.dv(-(m0.y0+o.u1),-(m0.y0+o.u0),b.x0-ext,-.8)});g.dv(-b.y1,-b.y0,b.x0-ext,-1.9);g.dh(m0.x0+m0.v0,m0.x0+m0.v1,-m0.y0+ext,.8,f(m0.v1-m0.v0)+' int.')}else{m0.amb.forEach(o=>g.dh(m0.x0+o.u0,m0.x0+o.u1,-b.y0+ext,.8));g.dv(-b.y1,-b.y0,b.x0-ext,-1.9)}}
  ms.forEach(m=>{const [x,y]=GL(m,m.r?0:m.L,m.r?A:A/2);g.tx(x,-y,`Container ${m.i+1}`,{a:m.r?'start':'middle',dy:-.9,s:.85,c:C.ac})});
  return g.fin()}}
export function abre(g,o,c,t){ // bisagra, cierre, punta de la hoja abierta
  const r=Math.hypot(c[0]-o[0],c[1]-o[1]),z=(c[0]-o[0])*(t[1]-o[1])-(c[1]-o[1])*(t[0]-o[0]),n=x=>x.toFixed(4);g.ln(...o,...t,C.t,1.1);g.pa(`M ${n(t[0])} ${n(t[1])} A ${n(r)} ${n(r)} 0 0 ${z>0?'0':'0.01'} ${n(c[0])} ${n(c[1])}`,'none',C.t,.7)}
export const HEX=k=>'#'+COLOR[k][1].map(v=>Math.round(v*.45+255*.55).toString(16).padStart(2,'0')).join('');
export function fachadaC(d){return cw=>{ // S: desde el frente, N: desde atrás, E: desde la derecha, O: desde la izquierda
  const b=M.bb,eje=d=='S'||d=='N'?'x':'y',sg=d=='S'||d=='E'?1:-1,h=t=>sg*t,a0=b[eje+'0'],a1=b[eje+'1'],x0=Math.min(h(a0),h(a1)),x1=Math.max(h(a0),h(a1)),zt=S.hPil,oth=eje=='x'?'y':'x',al=S.techo=='sobre'?S.alero:0;
  const pf=M.lad.perfil({S:'F',N:'P',E:'D',O:'I'}[d]),g=hoja(x0-al-.2,x1+al+.2,-b.z1,M.losa?.15:zt+M.lad.desn,{l:5.4,r:2,t:1.8,b:3.6},cw),dist=m=>d=='S'?m.y0:d=='N'?-m.y1:d=='E'?-m.x1:m.x0,ms=[...M.mods,...M.cubs.map(c=>({...c,cubo:1}))].sort((p,q)=>p.n-q.n||dist(q)-dist(p));
  const gz=M.losa?.15:zt;if(M.lad.desn)lineaSuelo(g,x0-al-.2,x1+al+.2,u=>zt+pf(u),C.t,C.g);else g.ln(x0-al-.2,gz,x1+al+.2,gz,C.t,1.8);
  if(M.lad.desn)M.lad.vistos({S:'F',N:'P',E:'D',O:'I'}[d]).forEach(p=>g.rc(p.u-S.dPil/2,0,S.dPil,p.h,'#cfd6d3',C.t,.8));else if(M.losa)g.rc(x0-.3,0,x1-x0+.6,.15,'#cfd6d3',C.t,.8);else M.ap.forEach(p=>g.rc(h(p[eje])-S.dPil/2,0,S.dPil,zt,'#cfd6d3',C.t,.8));
  M.cols.forEach(p=>g.rc(h(p[eje])-.06,-p.h,.12,p.h,'#b0621b',C.t,.7));
  ms.forEach(m=>{if(m.cubo){cubF(g,m,d,h,eje,al);return}const u0=Math.min(h(m[eje+'0']),h(m[eje+'1'])),w=m[eje+'1']-m[eje+'0'],y=-(m.z+m.H),c=d=='S'?(m.r?'I':'F'):d=='N'?(m.r?'D':'P'):d=='E'?(m.r?'P':'D'):(m.r?'F':'I');
    g.rc(u0,y,w,m.H,HEX(S.color),C.t,1.1);for(let x=.28;x<w-.2;x+=.14)g.ln(u0+x,y+.14,u0+x,y+m.H-.16,'#00000022',.6);
    g.rc(u0,y,w,.12,C.ac,C.t,.5);g.rc(u0,y+m.H-.15,w,.15,C.ac,C.t,.5);for(const q of [u0,u0+w-.16])g.rc(q,y,.16,m.H,C.ac,C.t,.6);
    m.cuts[c].filter(k=>k.t!='paso').forEach(k=>{const p=h(m[eje+'0']+(k.a+k.b)/2),wd=k.b-k.a,yb=-(m.z+.15+k.z);g.rc(p-wd/2-.05,yb-k.h-.05,wd+.1,k.h+.05+(k.z?.05:0),'#fff',C.t,.9);g.rc(p-wd/2,yb-k.h,wd,k.h,C.v,C.t,.9);if(wd>1.1)g.ln(p,yb,p,yb-k.h,C.t,1);if(wd<.75)return;g.tx(p,yb-k.h/2,f(wd)+' ×',{c:C.tz,s:.72,dy:-.42});g.tx(p,yb-k.h/2,f(k.h),{c:C.tz,s:.72,dy:.42})});
    if(m.techo){const t=perfilTecho(m),lon='ID'.includes(c);if(lon)m.tt.forEach(([p,q])=>{const a=h(m[eje+'0']+p),b=h(m[eje+'0']+q);g.rc(Math.min(a,b),-(m.z+m.H+t.zb),Math.abs(b-a),t.zb-t.za+.05,'#7b8b93',C.t,.9)});else{const f1=h(m[eje+'0']+t.lo),f2=h(m[eje+'0']+t.hi);g.pl([[f1,-(m.z+m.H+t.za)],[f2,-(m.z+m.H+t.zb)],[f2,-(m.z+m.H+t.zb+.06)],[f1,-(m.z+m.H+t.za+.06)]],'#7b8b93',C.t,.9)}}});
  M.esc.forEach(e=>{const [a]=[e.pt(e.t0,.5)],[b]=[e.pt(e.t1,.5)],i=eje=='x'?0:1,x=h(a[i]),x2=h(b[i]),z=e.m.z+.15;if(Math.abs(x2-x)>1)g.ln(x,-z,x2,e.alto-e.m.z,C.ac,3);else{const w0=Math.min(h(e.b[eje+'0']),h(e.b[eje+'1']));g.rc(w0,-z,e.b[eje+'1']-e.b[eje+'0'],z+e.alto-e.m.z,'none',C.ac,1.6)}});
  const zs=[...new Set(M.mods.map(m=>(m.z+m.H).toFixed(3)))].map(Number).sort((a,b)=>a-b);let z=0;zs.forEach(q=>{if(q-z>1){g.dv(-q,-z,x0-al-.2,-.8);z=q}});g.dv(-b.z1,gz+pf(x0),x0-al-.2,-1.8);g.dh(x0,x1,gz+M.lad.desn,1.1);if(M.lad.desn)g.dv(0,gz+pf(x1),x1+al+.2,.9);
  return g.fin()}}
// espacio techado visto en fachada
export function cubF(g,c,d,h,eje,al){
  const a=h(c[eje+'0']),b=h(c[eje+'1']),x0=Math.min(a,b),w=Math.abs(b-a),z=c.z+c.H,t=altCub(S,c),frontal=eje!=c.eje,cerca=d=='S'||d=='O'?'fr':'fo';
  if(c.vip)g.rc(x0,-(c.z+.15),w,.15,C.p2,C.t,.7);
  if(frontal){const ci=c[cerca];if(ci!='abierto'){const alt=c.H-.15;g.rc(x0,-z,w,alt,ci=='vidrio'?C.v:HEX(S.color),C.t,.9);if(ci=='vidrio'){const n=Math.max(2,Math.round(w/1.2));for(let i=1;i<n;i++)g.ln(x0+w*i/n,-z,x0+w*i/n,-(c.z+.15),C.t,1)}}
    if(c.lt)g.pl([[x0,-(z+t.b)],[x0+w/2,-(z+t.cum)],[x0+w,-(z+t.b)],[x0+w,-(z+t.b-.12)],[x0+w/2,-(z+t.cum-.12)],[x0,-(z+t.b-.12)]],'#7b8b93',C.t,.9)}
  else c.libre.forEach(([p,q])=>{const i=h(p),j=h(q);g.rc(Math.min(i,j),-(z+t.cum),Math.abs(j-i),t.cum,'#8d9ba2',C.t,.8)});
}
// alturas del sobretecho sobre el container: za en el borde bajo, zb en el alto; lo y hi en la coordenada v
export function perfilTecho(m){const p=S.pend/100,D=m.baja=='D';return{za:.12,zb:.12+(A+S.alero)*p,lo:D?A+S.alero:-S.alero,hi:D?0:A}}
export function corteC(cw){
  if(M.cubs.length)return corteCub(cw);
  const m=M.mods.find(q=>!q.n)||M.mods[0],col=M.mods.filter(q=>q.n>=m.n&&Math.abs(q.x0-m.x0)<.1&&Math.abs(q.y0-m.y0)<.1).sort((a,b)=>a.n-b.n),top=col[col.length-1],zt=S.hPil,al=S.techo=='sobre'?S.alero:.1,lb=w=>M.lad.baja(...GL(m,m.L/2,w)),zm=Math.max(lb(0),lb(A));
  const H=top.z+top.H+(top.techo?perfilTecho(top).zb+.06:0),g=hoja(-al-.15,A+al+.15,-H,zt+zm+(M.losa?0:S.ePil),{l:1.6,r:4.8,t:1.6,b:5.2},cw),e=M.eI,gz=M.losa?.15:zt;
  if(M.lad.desn)lineaSuelo(g,-al-.15,A+al+.15,u=>zt+lb(u),C.t,C.g);else g.ln(-al-.15,gz,A+al+.15,gz,C.t,1.8);
  if(M.losa){g.rc(-.3,0,A+.6,.15,'#cfd6d3',C.t,.9)}else for(const x of [.09,A-.09]){const p=M.Pz,zx=zt+lb(x);g.rc(x-p.B/2,zx+S.ePil-p.t,p.B,p.t,'#cfd6d3',C.t,.8);g.rc(x-p.d/2,0,p.d,zx+Math.max(0,S.ePil-p.t),'#cfd6d3',C.t,.8)}
  col.forEach(q=>{const y=-(q.z+q.H),pi=-(q.z+.15);if(S.lado=='fuera')g.rc(-S.eAis-.03,y,A+2*S.eAis+.06,q.H,C.ais,C.g,.7);g.rc(0,y,A,q.H,'#fff',C.t,1.2);
    const x0=(A-AI)/2,yi=pi-q.T.hi;if(e){g.rc(x0,yi,AI,q.T.hi,C.ais,C.g,.6)}g.rc(x0+e,yi+e,AI-2*e,q.hf,'#fff',C.t,.8);g.rc(x0,pi-.015,AI,.015,C.p2,C.t,.5);g.rc(0,pi,A,.028,C.p,C.t,.5);
    for(let x=.15;x<A-.1;x+=.3)g.rc(x,pi+.028,.05,.11,C.ac,null);if(!q.n)g.rc(.05,pi+.045,A-.1,.05,C.ais,C.g,.4);
    for(const s of [0,A-.05]){g.rc(s,y,.05,q.H,C.ac,C.t,.7)}g.rc(0,y,A,.05,C.ac,C.t,.7);for(const s of [0,A-.16])for(const z of [y,y+q.H-.12])g.rc(s,z,.16,.12,C.ac,C.t,.8);
    g.dv(yi+e,pi-.015,x0+e+.35,.001,f(q.hf)+' libre')});
  if(top.techo){const t=perfilTecho(top),z=top.z+top.H;g.pl([[t.lo,-(z+t.za)],[t.hi,-(z+t.zb)],[t.hi,-(z+t.zb+.06)],[t.lo,-(z+t.za+.06)]],'#7b8b93',C.t,1);for(const v of [.1,A-.14]){const zz=t.za+(t.zb-t.za)*Math.abs(v-t.lo)/(A+S.alero);g.rc(v,-(z+zz),.05,zz,C.ac,C.t,.7)}}
  const px=A*.68;const y=-(m.z+.165);g.ci(px,y-1.58,.11,C.g,null);g.pa(`M ${px-.2} ${y-1.38} L ${px+.2} ${y-1.38} L ${px+.15} ${y-.75} L ${px+.12} ${y} L ${px-.12} ${y} L ${px-.15} ${y-.75} Z`,C.g,C.g,.5);
  g.dh((A-AI)/2+e,A-(A-AI)/2-e,zt+zm+(M.losa?0:S.ePil),.9,f(AI-2*e)+' interior');g.dh(0,A,zt+zm+(M.losa?0:S.ePil),2);
  col.forEach(q=>g.dv(-(q.z+q.H),-q.z,A+al+.15,1.1));g.dv(0,gz+lb(A),A+al+.15,1.1);
  return g.fin();
}
// corte a lo ancho por el primer espacio techado
export function corteCub(cw){
  const c=M.cubs[0],o=c.eje=='y'?'x':'y',at=(c.libre[0]||[c.i0,c.i1]),p=(at[0]+at[1])/2,ms=M.mods.filter(m=>m[c.eje+'0']<p&&m[c.eje+'1']>p&&(m[o+'1']-m[o+'0'])<3),x0=Math.min(...ms.map(m=>m[o+'0'])),x1=Math.max(...ms.map(m=>m[o+'1'])),t=altCub(S,c),zt=S.hPil,gz=M.losa?.15:zt,al=S.techo=='sobre'?S.alero:.1,lb=v=>o=='x'?M.lad.baja(v,p):M.lad.baja(p,v),zm=Math.max(lb(x0),lb(x1));
  const H=Math.max(c.z+c.H+t.cum,...ms.map(m=>m.z+m.H+(m.techo?perfilTecho(m).zb+.06:0))),g=hoja(x0-al,x1+al,-H,zt+zm+(M.losa?0:S.ePil),{l:1.6,r:4.8,t:1.6,b:5.2},cw),e=M.eI,P=M.Pz;
  if(M.lad.desn)lineaSuelo(g,x0-al,x1+al,u=>zt+lb(u),C.t,C.g);else g.ln(x0-al,gz,x1+al,gz,C.t,1.8);if(M.losa)g.rc(x0-.3,0,x1-x0+.6,.15,'#cfd6d3',C.t,.9);else ms.filter(m=>!m.n).forEach(m=>{for(const x of [m[o+'0']+.09,m[o+'1']-.09]){const zx=zt+lb(x);g.rc(x-P.B/2,zx+S.ePil-P.t,P.B,P.t,'#cfd6d3',C.t,.7);g.rc(x-P.d/2,0,P.d,zx+Math.max(0,S.ePil-P.t),'#cfd6d3',C.t,.7)}});
  ms.forEach(m=>{const a=m[o+'0'],y=-(m.z+m.H),i=(A-AI)/2;g.rc(a,y,A,m.H,'#fff',C.t,1.2);g.rc(a+i,-(m.z+.15)-m.T.hi,AI,m.T.hi,e?C.ais:'#fff',C.g,.6);g.rc(a+i+e,-(m.z+.15)-m.T.hi+e,AI-2*e,m.hf,'#fff',C.t,.7);g.rc(a,-(m.z+.15),A,.15,C.ac,C.t,.7);g.rc(a,y,A,.05,C.ac,C.t,.6);for(const q of [a,a+A-.05])g.rc(q,y,.05,m.H,C.ac,C.t,.6);
    if(m.techo){const q=perfilTecho(m),z=m.z+m.H;g.pl([[a+q.lo,-(z+q.za)],[a+q.hi,-(z+q.zb)],[a+q.hi,-(z+q.zb+.06)],[a+q.lo,-(z+q.za+.06)]],'#7b8b93',C.t,.9)}g.dh(a+i+e,a+A-i-e,-(m.z+.15)-m.hf*.45,.001,f(AI-2*e))});
  const z=c.z+c.H,m=(c.p+c.q)/2;g.pl([[c.p,-(z+t.b)],[m,-(z+t.cum)],[c.q,-(z+t.b)],[c.q,-(z+t.b-.06)],[m,-(z+t.cum-.06)],[c.p,-(z+t.b-.06)]],'#7b8b93',C.t,.9);g.rc(c.p,-z,c.w,c.vig.h/1000,C.p,C.t,.8);
  if(c.vip){g.rc(c.p,-(c.z+.15),c.w,.03,C.p2,C.t,.6);g.rc(c.p,-(c.z+.12),c.w,c.vip.h/1000,C.p,C.t,.7)}
  const px=c.p+c.w*.7,yb=c.vip?-(c.z+.15):gz+lb(px);g.ci(px,yb-1.58,.11,C.g,null);g.pa(`M ${px-.2} ${yb-1.38} L ${px+.2} ${yb-1.38} L ${px+.15} ${yb-.75} L ${px+.12} ${yb} L ${px-.12} ${yb} L ${px-.15} ${yb-.75} Z`,C.g,C.g,.5);
  g.dv(-z+c.vig.h/1000,yb,c.p+c.w*.3,.001,f(-yb+z-c.vig.h/1000)+' libre');g.dh(c.p,c.q,zt+zm+(M.losa?0:S.ePil),.9);g.dh(x0,x1,zt+zm+(M.losa?0:S.ePil),2);g.dv(-z,-c.z,x1+al,1.1);
  return g.fin();
}
export function fundacionC(cw){
  const b={...M.bb};M.ap.forEach(p=>{b.x0=Math.min(b.x0,p.x);b.x1=Math.max(b.x1,p.x);b.y0=Math.min(b.y0,p.y);b.y1=Math.max(b.y1,p.y)});const o_=holg(b),g=hoja(b.x0-.3-o_,b.x1+.3+o_,-b.y1-.3,-b.y0+.3,{l:o_>1?2.5:5.4,r:4,t:2,b:5},cw),ms=M.mods.filter(m=>!m.n);
  if(M.losa)ms.forEach(m=>g.rc(m.x0-.3,-m.y1-.3,m.x1-m.x0+.6,m.y1-m.y0+.6,'#dfe5e3',null));
  ms.forEach(m=>{g.rc(m.x0,-m.y1,m.x1-m.x0,m.y1-m.y0,M.losa?'#fff8':'#f7f9fa',C.t,1);for(let u=.4;u<m.L-.2;u+=.4)g.ln(...(([x,y,w,h])=>m.r?[x,y,x,y+h]:[x,y,x+w,y])(RG(m,u,u,0,A)),C.s,.5)});
  M.cubs.filter(c=>!c.n).forEach(c=>g.rc(c.x0,-c.y1,c.x1-c.x0,c.y1-c.y0,'none',C.g,.8,[5,4]));
  const u=S.base/2;if(!M.losa)M.ap.forEach((p,i)=>{g.rc(p.x-u,-p.y-u,2*u,2*u,p.col?'#e3b98c':p.esq?'#cfd6d3':'#e6e2d3',C.t,1);if(S.tipoPil=='prefab')g.rc(p.x-S.dPil/2,-p.y-S.dPil/2,S.dPil,S.dPil,C.t,null);else g.ci(p.x,-p.y,S.dPil/2,C.t,null);g.tx(p.x+u,-p.y,f((p.D+p.V)/G9/1000,1)+' t',{a:'start',s:.82,dy:0})});
  if(M.lad.desn)M.lad.p.forEach(p=>g.tx(p.x,-p.y-u,f(p.h),{dy:-.7,s:.9,b:1}));
  const xs=[...new Set(M.ap.map(p=>p.x.toFixed(1)))].map(Number).sort((a,b)=>a-b),ys=[...new Set(M.ap.map(p=>p.y.toFixed(1)))].map(Number).sort((a,b)=>a-b),jun=a=>a.filter((x,i)=>!i||x-a[i-1]>.5);
  const X=jun(xs),Y=jun(ys);Y.forEach((y,i)=>{if(i)g.dv(-y,-Y[i-1],b.x0-.3,-.8)});X.forEach((x,i)=>{if(i)g.dh(X[i-1],x,-b.y0+.3,.9)});g.dv(-b.y1,-b.y0,b.x0-.3,-1.9);g.dh(b.x0,b.x1,-b.y0+.3,2);
  return g.fin();
}
export function detalleC(cw){
  const r=[...M.refz].sort((a,b)=>b.w-a.w)[0],t=r.t||TUBOS[6],hb=t.h/1000,bb=t.b/1000,g=hoja(-.6,r.w+.6,-(r.z+r.h+hb+.35),.2,{l:3.6,r:1.4,t:3.2,b:3.6},cw);
  g.rc(-.6,-(r.z+r.h+hb+.35),r.w+1.2,r.z+r.h+hb+.35,HEX(S.color),null);for(let x=-.55;x<r.w+.6;x+=.14)g.ln(x,-(r.z+r.h+hb+.23),x,0,'#00000022',.6);
  g.rc(-.6,-(r.z+r.h+hb+.35),r.w+1.2,.12,C.ac,C.t,.7);g.rc(-.6,0,r.w+1.2,.15,C.ac,C.t,.7);
  g.rc(0,-(r.z+r.h),r.w,r.h,'#fff',C.t,.8);g.rc(-bb,-(r.z+r.h+hb),r.w+2*bb,hb,C.p,C.t,1);for(const x of [-.05,r.w])g.rc(x,-(r.z+r.h),.05,r.h,C.p,C.t,1);g.rc(0,-r.z,r.w,.05,C.p,C.t,1);
  g.tx(r.w/2,-(r.z+r.h*.62),'Dintel',{b:1,dy:-.6});g.tx(r.w/2,-(r.z+r.h*.62),t.n,{dy:.6,s:.95});g.tx(r.w/2,-(r.z+r.h*.25),'Jambas y borde inferior',{b:1,dy:-.6,s:.9});g.tx(r.w/2,-(r.z+r.h*.25),'50 × 50 × 3 mm',{dy:.6,s:.9});
  g.dh(0,r.w,-(r.z+r.h+hb+.35),-1);g.dv(-(r.z+r.h),-r.z,-.6,-1);
  return g.fin();
}
export const LAM=()=>{const l=[];for(let n=0;n<M.pisos;n++)l.push([M.pisos==1?'Planta':n==0?'Planta primer piso':n==1?'Planta segundo piso':'Planta tercer piso',plantaC(n),'El frente está abajo.']);
  return[...l,['Fachada frontal',fachadaC('S')],['Fachada derecha',fachadaC('E')],['Fachada posterior',fachadaC('N')],['Fachada izquierda',fachadaC('O')],[M.cubs.length?'Corte por el espacio techado':'Corte transversal',corteC,`Aislante de ${f(S.eAis*100,0)} cm. La figura mide 1,70 m.`],['Fundación',fundacionC,M.losa?`Losa de ${f(M.aLo,1)} m².`:`${M.ap.length} apoyos. El número${M.lad.desn?' con t':''} es la carga en toneladas.${M.lad.desn?' En negrita, cuánto sobresale cada apoyo del suelo, en metros.':''}`],...(M.refz.length?[['Refuerzo de la abertura mayor',detalleC,'Medidas preliminares.']]:[])]};
export const laminas=()=>LAM().map(([t,d,nota])=>({t,d,nota}));
