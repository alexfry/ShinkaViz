/* ShinkaViz train models: the shared builder and each family's spec. Shape data (profile tables, creases, outlines) lives in
   data/models/<family>.js as window.MODELS.<family>; editor.html edits it. Used by index.html and editor.html (needs three.js).
   Add ?draft to the app's URL to build from the editor's unsaved working copies (kept in this browser's localStorage). */
const MD=window.MODELS=window.MODELS||{};
try{if(/[?&]draft\b/.test(location.search))for(const k in MD){const j=localStorage.getItem('shinkaviz.model.'+k);if(j)MD[k]={...MD[k],...JSON.parse(j)};}}catch(_){}
class Seg{constructor(){this.p=[];this.c=[];this.w=[];this.win=0;}
 add(a,b,c){this.p.push(a[0],a[1],a[2],b[0],b[1],b[2]);this.c.push(c[0],c[1],c[2],c[0],c[1],c[2]);this.w.push(this.win,this.win);}
 add2(a,b,c,d){this.p.push(a[0],a[1],a[2],b[0],b[1],b[2]);this.c.push(c[0],c[1],c[2],d[0],d[1],d[2]);this.w.push(this.win,this.win);}
 /* geometry is stored relative to each chunk's centre (the object's position), so float32 vertices stay precise anywhere in Japan */
 mesh(mat,layer){const n=this.p.length/6,one=(idx)=>{let x0=1e30,x1=-1e30,y0=1e30,y1=-1e30,z0=1e30,z1=-1e30;for(const i of idx){for(const o of[0,3]){const x=this.p[i*6+o],y=this.p[i*6+o+1],z=this.p[i*6+o+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}}
   const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2,P=new Float32Array(idx.length*6),C=new Float32Array(idx.length*6),Wn=this.w.some(v=>v)?new Float32Array(idx.length*2):null;let j=0,jw=0;
   for(const i of idx){for(let o=0;o<6;o+=3){P[j]=this.p[i*6+o]-cx;P[j+1]=this.p[i*6+o+1]-cy;P[j+2]=this.p[i*6+o+2]-cz;C[j]=this.c[i*6+o];C[j+1]=this.c[i*6+o+1];C[j+2]=this.c[i*6+o+2];j+=3;if(Wn)Wn[jw++]=this.w[i*2+(o?1:0)];}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('col',new THREE.BufferAttribute(C,3));if(Wn)g.setAttribute('win',new THREE.BufferAttribute(Wn,1));const l=new THREE.LineSegments(g,mat);l.position.set(cx,cy,cz);l.frustumCulled=false;l.layers.set(layer||0);return l;};
  if(n<=20000){const idx=new Array(n);for(let i=0;i<n;i++)idx[i]=i;return one(idx);}
  const B=new Map();for(let i=0;i<n;i++){const k=Math.floor((this.p[i*6]+this.p[i*6+3])/40000)+','+Math.floor((this.p[i*6+2]+this.p[i*6+5])/40000);let a=B.get(k);if(!a)B.set(k,a=[]);a.push(i);}
  const G=new THREE.Group();for(const idx of B.values())G.add(one(idx));G.layers.set(layer||0);return G;}}
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
/* ---------- train models: a shared builder; each model is a spec (section tables + livery/cab decoration) ----------
   d = metres back from the nose tip. Tables: half-width, top of nose (without canopy), canopy rise, underside. */
function tab(T,d){if(d<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(d<=T[i][0]){const [d0,v0]=T[i-1],[d1,v1]=T[i];return v0+(v1-v0)*(d-d0)/(d1-d0);}return T[T.length-1][1];}
function catmull(P,K){const SUB=K<0?-K:8;/* centripetal Catmull-Rom through P, resampled to K points by arc length */
 const D=[P[0],...P,P[P.length-1]],out=[];for(let i=1;i<D.length-2;i++){const [p0,p1,p2,p3]=[D[i-1],D[i],D[i+1],D[i+2]];
  for(let k=0;k<SUB;k++){const t=k/SUB,t2=t*t,t3=t2*t;out.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}
 out.push(P[P.length-1]);if(K<0)return out;const L=[0];for(let i=1;i<out.length;i++)L.push(L[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1]));
 const R=[];let j=0;for(let k=0;k<K;k++){const t=L[L.length-1]*k/(K-1);while(j<L.length-2&&L[j+1]<t)j++;const f=(t-L[j])/((L[j+1]-L[j])||1);R.push([out[j][0]+(out[j+1][0]-out[j][0])*f,out[j][1]+(out[j+1][1]-out[j][1])*f]);}return R;}
function buildModel(SP){const {LN,TAB_W,TAB_T,TAB_C,TAB_B}=SP,NUf=typeof SP.NU==='function'?SP.NU:()=>SP.NU,BUMP=SP.bump||14,CUS=!!SP.section,KH=SP.KH||24,MR=CUS?2*KH-2:SP.MR;
 /* custom sections: half polyline from top centre, down the right side, to bottom centre */
 const hwAt=(H,y)=>{let m=-1;for(let i=0;i<H.length-1;i++){const [z0,y0]=H[i],[z1,y1]=H[i+1];if((y-y0)*(y-y1)<=0&&y0!==y1){const z=z0+(z1-z0)*(y-y0)/(y1-y0);if(z>m)m=z;}}return m;};
 const ringOf=p=>{if(!p.half){const r=[];for(let m=0;m<MR;m++){const q=sec(m/MR*Math.PI*2,p,0);r.push([q[0],q[1]]);}return r;}
  const H=p.half,L=H.map(([z,h])=>[-z,h]),Ru=H.slice().reverse();return L.concat(Ru.slice(1,-1));};
function bogiesOf(len,nf,nr){const b=SP.bog;return nf?[len/2-b[0],len/2-b[1]]:nr?[-len/2+b[0],-len/2+b[1]]:[-(SP.midBog||8.75),SP.midBog||8.75];}
function frontPoint(len,nf,nr,z,y){for(let d=0;d<=LN;d+=.02){const x=nf?len/2-d:-len/2+d,p=prof(x,len,nf,nr);if(y<p[1])continue;
  let inside;if(p.half)inside=Math.abs(z)<=hwAt(p.half,y);else if(y>=p[5])inside=y<=topAt(p,z,0)&&Math.abs(z)<=p[0]/2;else{const q=(p[5]-y)/(p[5]-p[1]);inside=q<1&&Math.abs(z)<=p[0]/2*Math.pow(1-Math.pow(q,p[6]),1/p[6]);}
  if(inside)return [x,y,z];}return null;}
function noseD(x,len,nf,nr){if(nf&&x>len/2-LN)return len/2-x;if(nr&&x<-len/2+LN)return x+len/2;return LN;}
/* section params: [full width, underside, top (no canopy), canopy rise, d, waist height, lower exponent] */
function prof(x,len,nf,nr){const d=Math.max(0,noseD(x,len,nf,nr)),yb0=tab(TAB_B,d),yt=tab(TAB_T,d);let yb=yb0;
 for(const xb of bogiesOf(len,nf,nr)){if(SP.cut){const u=(SP.cut[0]-Math.abs(x-xb))/.12;if(u>0)yb=Math.max(yb,yb0+(SP.cut[1]-yb0)*Math.min(1,u));}else{const u=Math.abs(x-xb)/2.1;if(u<1)yb=Math.max(yb,SP.skirt+.48*Math.sqrt(1-u*u));}}
 const p=[2*tab(TAB_W,d),yb,yt,d<LN?tab(TAB_C,d):0,d,yb0+SP.waist*(yt-yb0),SP.nl(d),NUf(d)];
 if(CUS){const H=catmull(SP.section(Math.min(d,LN),yb),SP.sub?-SP.sub:KH);p.half=H;let mz=0,wi=0;for(let i=0;i<H.length;i++)if(H[i][0]>mz){mz=H[i][0];wi=i;}p[0]=2*mz;p[5]=H[wi][1];p.wi=wi;}
 return p;}
function sec(th,p,gr){if(p.half){const r=ringOf(p),n=r.length,f=(((th-Math.PI/2)/(2*Math.PI))%1+1)%1*n,i=Math.floor(f)%n,j=(i+1)%n,u=f-Math.floor(f),z=r[i][0]+(r[j][0]-r[i][0])*u,y=r[i][1]+(r[j][1]-r[i][1])*u,cy=p[5];const k=Math.hypot(z,y-cy)||1;return [z+z/k*gr,y+(y-cy)/k*gr];}
 const c=Math.cos(th),s=Math.sin(th),a=p[0]/2+gr,yc=p[5],up=s>=0,n=up?p[7]:p[6],b=(up?p[2]-yc:yc-p[1])+gr;let y=yc+b*Math.sign(s)*Math.pow(Math.abs(s),2/n);if(up)y+=p[3]*Math.pow(s,BUMP);return [a*Math.sign(c)*Math.pow(Math.abs(c),2/n),y];}
/* point on the upper surface at lateral offset z (canopy included) */
function topAt(p,z,gr){if(p.half){const H=p.half,a=Math.abs(z);for(let i=0;i<p.wi;i++){const [z0,y0]=H[i],[z1,y1]=H[i+1];if(a>=z0&&a<=z1)return y0+(y1-y0)*(a-z0)/((z1-z0)||1)+gr;}return H[p.wi][1]+gr;}
 const NU=p[7],a=p[0]/2+gr,q=Math.min(.999,Math.abs(z)/a),u=Math.pow(1-Math.pow(q,NU),1/NU),b=p[2]-p[5]+gr,s=Math.pow(u,NU/2);return p[5]+b*u+p[3]*Math.pow(s,BUMP);}
function carGeo(len,nf,nr){const xs=[],NK=48;
 if(nr)for(let k=0;k<=NK;k++)xs.push(-len/2+LN*Math.pow(k/NK,1.6));else xs.push(-len/2);
 if(nf)for(let k=NK;k>=0;k--)xs.push(len/2-LN*Math.pow(k/NK,1.6));else xs.push(len/2);
 for(const xb of bogiesOf(len,nf,nr))for(let k=-9;k<=9;k++)xs.push(xb+k*.25);
 xs.sort((a,b)=>a-b);for(let i=xs.length-1;i>0;i--)if(xs[i]-xs[i-1]<.05)xs.splice(i,1);
 const pos=[],idx=[];for(const x of xs){const r=ringOf(prof(x,len,nf,nr));for(const q of r)pos.push(x,q[1],q[0]);}
 const R=xs.length;for(let r=0;r<R-1;r++)for(let m=0;m<MR;m++){const a=r*MR+m,b=r*MR+(m+1)%MR,c=(r+1)*MR+(m+1)%MR,d=(r+1)*MR+m;idx.push(a,d,c,a,c,b);}
 const p0=prof(xs[0],len,nf,nr),p1=prof(xs[R-1],len,nf,nr),c0=pos.length/3;pos.push(xs[0],(p0[1]+p0[2])/2,0,xs[R-1],(p1[1]+p1[2])/2,0);
 for(let m=0;m<MR;m++){idx.push(c0,m,(m+1)%MR,c0+1,(R-1)*MR+(m+1)%MR,(R-1)*MR+m);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const HB=[.45,.62,.95],HS=[.1,.3,1.0],HC=[.8,.9,1.0],HG=[.25,.4,.6],HPn=[.6,.8,1.0];
function carLines(len,nf,nr,px){const S=new Seg(),P=x=>prof(x,len,nf,nr);
 /* x for a distance d back from this car's nose; dOf for the reverse */
 const xAt=d=>nf?len/2-d:nr?-len/2+d:null,dOf=x=>nf?len/2-x:nr?x+len/2:1e9;
 const zOn=(x,y)=>{const p=P(x);if(p.half){const m=hwAt(p.half,y);return m<0?null:m+.03;}const yc=p[5];let q,n;if(y>=yc){q=(y-yc)/(p[2]-yc);n=p[7];}else{q=(yc-y)/(yc-p[1]);n=p[6];}if(q>=.999)return null;return (p[0]/2+.03)*Math.pow(1-Math.pow(q,n),1/n);};
 const xs=[];for(let x=-len/2;x<=len/2+1e-6;x+=.5)xs.push(x);
 const lon=(y,c,dMin=0)=>{for(const sd of[-1,1]){let p=null;for(const x of xs){const z=dOf(x)>=dMin?zOn(x,y):null;if(z===null){p=null;continue;}const q=[x,y,sd*z];if(p)S.add(p,q,c);p=q;}}};
 const along=(th,c)=>{let p=null;for(const x of xs){const q=sec(th,P(x),.03),v=[x,q[1],q[0]];if(p)S.add(p,v,c);p=v;}};
 const rect=(x0,x1,y0,y1,c)=>{S.win=(y1-y0)<.8&&Math.abs(x1-x0)<.95&&y0>1.7?1:0;for(const sd of[-1,1]){for(const x of[x0,x1]){let p=null;for(let k=0;k<=6;k++){const y=y0+(y1-y0)*k/6,z=zOn(x,y);if(z===null){p=null;continue;}const q=[x,y,sd*z];if(p)S.add(p,q,c);p=q;}}
  for(const y of[y0,y1]){const za=zOn(x0,y),zb=zOn(x1,y);if(za!==null&&zb!==null)S.add([x0,y,sd*za],[x1,y,sd*zb],c);}}S.win=0;};
 const pt=(d,z,gr)=>{const x=xAt(d);return [x,topAt(P(x),z,gr),z];};
 const pf=(z,y,gr=.04)=>{const q=frontPoint(len,nf,nr,z,y);return q?[q[0]+(nf?gr:-gr),q[1],q[2]]:null;};
 SP.decorate({S,P,len,nf,nr,xAt,dOf,zOn,lon,along,rect,pt,sec,pf,tab});
 const ring=x=>{const r=ringOf(P(x));let q0=null;for(let m=0;m<=r.length;m++){const q=r[m%r.length],v=[x,q[1]+.02*Math.sign(q[1]-P(x)[5]),q[0]*1.01];if(q0)S.add(q0,v,mul(HB,.7));q0=v;}};
 if(!nr)ring(-len/2+.05);if(!nf)ring(len/2-.05);
 along(0,mul(HB,.5));along(Math.PI,mul(HB,.5));                  /* waist */
 /* bogies: 2.5 m wheelbase; end cars 5.7 m and 23.2 m from the tip, others 17.5 m centres. Wheels show through skirt cut-outs. */
 for(const xb of bogiesOf(len,nf,nr))for(const sd of[-1,1]){const zs=sd*(P(xb)[0]/2+.02),c=mul(HG,1.4);
  if(SP.fair){const sg=nr?1:-1,zf=sd*(P(xb)[0]/2*.96);for(const F of SP.fair){let p=null,f=null;for(const [dd,h] of F){const q=[xb+sg*dd,Math.max(.04,h),zf];if(p)S.add(p,q,mul(HB,.8));else f=q;p=q;}S.add(p,f,mul(HB,.8));}}
  else{let p=null;for(let k=0;k<=16;k++){const an=Math.PI*k/16,q=[xb-2.1*Math.cos(an),SP.skirt+.48*Math.sin(an),zs];if(p)S.add(p,q,mul(HB,.6));p=q;}}
  for(const ax of[-1.25,1.25]){let p=null;for(let k=0;k<=20;k++){const an=k/20*Math.PI*2,q=[xb+ax+Math.cos(an)*.43,.43+Math.sin(an)*.43,sd*.75];if(p)S.add(p,q,c);p=q;}
   S.add([xb+ax,.43,sd*.75],[xb+ax,.43,sd*1.05],mul(HG,.8));}
  const fz=sd*1.05,fc=mul(HG,.9);S.add([xb-1.55,.3,fz],[xb+1.55,.3,fz],fc);S.add([xb-1.55,.62,fz],[xb+1.55,.62,fz],fc);S.add([xb-1.55,.3,fz],[xb-1.55,.62,fz],fc);S.add([xb+1.55,.3,fz],[xb+1.55,.62,fz],fc);}
 if(px!==null){const c=mul(HPn,1.4),y0=3.76;for(const sd of[-1,1])S.add([px-.8,y0,sd*.5],[px+.8,y0,sd*.5],c);S.add([px-.8,y0,-.5],[px-.8,y0,.5],c);S.add([px+.8,y0,-.5],[px+.8,y0,.5],c);
  for(const sd of[-.12,.12]){S.add([px+.7,y0+.05,sd],[px-.9,4.4,sd],c);S.add([px-.9,4.4,sd],[px+.25,4.97,sd],c);}
  S.add([px+.25,4.97,-.8],[px+.25,4.97,.8],mul(HPn,2));S.add([px+.25,4.97,.8],[px+.25,4.84,1.02],c);S.add([px+.25,4.97,-.8],[px+.25,4.84,-1.02],c);}
 return S;}
return {prof,sec,topAt,carGeo,carLines,bogiesOf,frontPoint,SP};}
const HB=[.45,.62,.95],HS=[.1,.3,1.0],HC=[.8,.9,1.0],HG=[.25,.4,.6],HPn=[.6,.8,1.0];
/* ---------- detail layers: a family's DETAILS list (data/models/<family>.js), edited in editor.html's Details mode ----------
   stripe {h, from}: a line at height h along every car (on the end cars from d = from back)
   ring {a, mirror}: a line at angle a round the section, along every car (mirror: also at pi - a)
   rects {r: [[d, half-width, bottom, top]]}: openings on the end car's sides, d back from the nose tip
   openings {ds: [d], hw, y0, y1}: a run of same-sized openings (windows) on the end car's sides
   line {view, pts, closed, mirror, smooth}, ellipse {view, c: [u, v], r: [a, b], mirror, n}: on the nose, where view is
     side [d, h]: laid sideways onto the body side (both sides); plan [d, z]: laid down onto the upper surface;
     front [z, h]: laid back onto the nose from the front; top [z, h]: laid back onto the upper surface where it reaches h
     (searching d over range); mirror: also at -z
   loop {d0, d1, hw, peak, pow, n}: a teardrop outline on the nose top (both sides)
   every layer: col [r, g, b] (above 1 glows), g (lift off the surface), win (glazing: lit in tunnels), liv (only on these
   liveries), cols {livery: colour}. */
function drawDetails(DET,c,liv,LN){if(!DET)return;const {S,nf,nr,xAt,zOn,lon,along,rect,pt,pf}=c,end=nf||nr;
 const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
 const yAt=(d,z)=>pt(d,z,0)[1],dFor=(z,h,d0,d1)=>{let lo=d0,hi=d1;if(yAt(hi,z)<h)return null;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(yAt(m,z)<h)lo=m;else hi=m;}return hi;};
 const place=(L,q,s)=>{const g=L.g!==undefined?L.g:L.view==='front'?.03:.05;
  if(L.view==='side'){const x=xAt(q[0]),z=zOn(x,q[1]);return z===null?null:[x,q[1],s*(z-.01)];}
  if(L.view==='plan')return pt(q[0],s*q[1],g);
  if(L.view==='front')return pf(s*q[0],q[1],g);
  const r=L.range||[.3,LN],d=dFor(s*q[0],q[1],r[0],r[1]);return d===null?null:pt(d,s*q[0],g);};
 for(const L of DET){if(L.liv&&!L.liv.includes(liv))continue;const col=(L.cols&&L.cols[liv])||L.col;
  if(L.type==='stripe'){lon(L.h,col,L.from||0);continue;}
  if(L.type==='ring'){along(L.a,col);if(L.mirror)along(Math.PI-L.a,col);continue;}
  if(!end)continue;
  if(L.type==='rects'||L.type==='openings'){for(const r of L.type==='rects'?L.r:L.ds.map(d=>[d,L.hw,L.y0,L.y1])){const a=xAt(r[0]-r[1]),b=xAt(r[0]+r[1]);rect(Math.min(a,b),Math.max(a,b),r[2],r[3],col);}continue;}
  if(L.type==='loop'){const n=L.n||32;for(const sd of[-1,1]){const o=[];for(let k=0;k<=n;k++){const u=k/n,f=u<L.peak?Math.sin(Math.PI/2*u/L.peak):Math.cos(Math.PI/2*(u-L.peak)/(1-L.peak));
     o.push(pt(L.d0+(L.d1-L.d0)*u,sd*L.hw*Math.pow(Math.max(0,f),L.pow||.5),L.g!==undefined?L.g:.04));}poly(o,col);}continue;}
  let B,closed=!!L.closed;
  if(L.type==='ellipse'){const n=L.n||64;B=[];for(let k=0;k<n;k++){const t=k/n*Math.PI*2;B.push([L.c[0]+L.r[0]*Math.cos(t),L.c[1]+L.r[1]*Math.sin(t)]);}closed=true;}
  else{B=L.pts;if(L.smooth){B=catmull(closed?[...B,B[0]]:B,-6);if(closed)B=B.slice(0,-1);}B=densify(B,closed,.06);}
  S.win=L.win?1:0;for(const sd of L.view==='side'||L.mirror?[1,-1]:[1])poly(B.map(q=>place(L,q,sd)),col,closed);S.win=0;}}
/* a polyline resampled every step (in its own units), so lines laid onto the body follow its curve */
function densify(T,closed,step){const o=[],n=T.length;for(let i=0;i<(closed?n:n-1);i++){const a=T[i],b=T[(i+1)%n],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let j=0;j<k;j++)o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);}if(!closed&&n)o.push(T[n-1]);return o;}
/* 500 series, fitted to a JR West V-set elevation drawing (end car, 27 m; measured at 55.7 px/m). */
function spec500(){const D=MD.s500;return {LN:15,MR:40,NU:2.3,skirt:.32,waist:.43,bog:[5.7,23.23],nl:d=>3+6*(d>=8?1:(d/8)*(d/8)*(3-2*d/8)),
 TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
 decorate(c){const {S,len,nf,nr,rect,pt}=c;
 /* livery, doors and windows, the canopy fairing: detail layers in the data file */
 drawDetails(D.DETAILS,c,'s500',15);
 if(!nf&&!nr){const doors=[-len/2+1.6,len/2-1.6];for(const d of doors)rect(d-.385,d+.385,1.3,3.2,mul(HB,1.3));   /* intermediate cars */
  for(let x=doors[0]+1.4;x<=doors[1]-1.4;x+=1.03)rect(x-.36,x+.36,2.21,2.69,mul(HB,.85));return;}
 /* glazing traced from the plan view: [d, z] outlines, z>0 = right-hand side. Note the off-centre frame and unequal rear panes. */
 S.win=1;for(const pane of D.GLASS){const sm=catmull([...pane,pane[0]],-4);let p=null;for(const [d,z] of sm){const q=pt(d,z,.05);if(p)S.add(p,q,mul(HC,2.4));p=q;}}S.win=0;
 for(const arm of D.WIPERS){let p=null;for(const [d,z] of arm){const q=pt(d,z,.09);if(p)S.add(p,q,mul(HB,.8));p=q;}}}};}
const M500=buildModel(spec500());
/* N700 family (N700A on Nozomi, 7000/8000 series on Sakura and Kodama). Fitted to an N700 Sakura design drawing
   (27.35 m end car: 6.1 m tip to bogie, 17.5 m bogie centres, 2.5 m wheelbase, 3.36 x 3.6 m section; measured at 38.3 px/m).
   Nose contours are traced in the front view and projected back onto the nose surface. */
/* Nose features traced from the drawing. Creases as 3D curves [d, z, height], made by matching the side view (d, height) and
   front view (z, height) at equal heights: B the cab hump's base (a U under the windscreen), A1/A2 the double wing creases from the
   roof corners to the chin, C the outer side crease, L the crease over the headlights. Side-view lines [d, height]: the headlight
   slot, the line running back from it, and the accent line below. Front-view lines [z, height]: the nose-cone outline (from each
   headlight down and under the chin), the arc joining the headlights, the inner oval, and the windscreen outline. */
const col3=(T,k)=>T.map(r=>[r[0],r[k]]);
const N7at=(T,d)=>[tab(col3(T,1),d),tab(col3(T,2),d)];
function specN700(liv){const D=MD.n700;return {LN:10.7,KH:57,sub:4,NU:4,skirt:.21,waist:.41,bog:[6.1,23.6],nl:()=>4,cut:[1.8,.43],fair:[D.FAIR0,D.FAIR1],
 TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,HW:D.HW,
 /* section: top centre, the hump dome down to its base B, the wing creases, C, L, out to the widest point, then the underside */
 section(d,yb){const W0=tab(this.TAB_W,d),Tc=tab(this.TAB_T,d)+tab(this.TAB_C,d),hW=Math.max(yb+.1,tab(this.HW,d)),P=[[0,Tc]];
  /* always 14 control points so every ring has the same vertex count; inactive features collapse onto a neighbour */
  let z=0,h=Tc;const add=(q,dz=.012)=>{const zz=Math.max(q[0],z+dz),hh=Math.min(q[1],h-.002);P.push([zz,hh]);z=zz;h=hh;};
  const A1=N7at(D.A1,d),A2=d<=4.6?N7at(D.A2,d):[A1[0]-.012,A1[1]+.003],w=[A1,A2].sort((a,b)=>a[0]-b[0]),zA=w[0][0],hA=w[0][1];
  const t=Math.max(0,Math.min(1,(d-2.2)/.6)),[zB,hB]=d>=2.2?N7at(D.B,d):[0,Tc];
  for(const k of[1,2,3]){const f=k*.24,n=[zA*f,Tc+(hA-Tc)*Math.pow(f,1.6)],b=[[zB*.5,Tc-(Tc-hB)*.25],[zB*.8,Tc-(Tc-hB)*.62],[zB,hB]][k-1];add([n[0]+(b[0]-n[0])*t,n[1]+(b[1]-n[1])*t]);}
  for(const q of w)add(q);
  add(d>=.56?N7at(D.C,d):[z,h],.02);add(d>=.78?N7at(D.LCR,d):[z,h],.02);
  add(d>=.7?N7at(D.LL,d):[z+(Math.max(W0,z+.1)-z)*.5,h-(h-hW)*.4],.02);           /* headlight line: the shoulder crease */
  const W=Math.max(W0,z+.04);add([W,Math.min(hW,h-.01)],.015);
  const yl=yb+(hW-yb)*.35,cy=d>=1.31?N7at(D.CY,d):null;                                 /* accent line, below the widest point */
  if(cy&&cy[1]<P[P.length-1][1]-.02&&cy[1]>yl+.02)P.push([Math.min(cy[0],W),cy[1]]);else P.push([W*.995,(P[P.length-1][1]+yl)/2]);
  P.push([W*.97,yl],[W*.86,yb],[W*.43,yb],[0,yb]);return P;},
 decorate(c){const {S,P,len,nf,nr,xAt,rect,pt,pf,zOn}=c,end=nf||nr;
  /* livery (per livery: Nozomi, Kyushu, Kamome), doors, windows, the nose oval, windscreen dividers and frame: detail layers */
  drawDetails(D.DETAILS,c,liv,10.7);
  if(!end){const doors=[-len/2+1.6,len/2-1.6];for(const d of doors){rect(d-.36,d+.36,1.38,3.16,mul(HB,1.2));rect(d-.16,d+.16,2.4,2.9,mul(HB,.8));}   /* intermediate cars */
   for(let x=doors[0]+1.3;x<=doors[1]-1.3;x+=1.06)rect(x-.26,x+.26,2.17,2.69,mul(HB,.85));return;}
  const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
  /* surface helpers: upper-surface height at (d, z); d at which the upper surface reaches height h at lateral z */
  const yAt=(d,z)=>{const x=xAt(d),p=P(x),H=p.half,a=Math.abs(z);for(let i=0;i<p.wi;i++){const [z0,y0]=H[i],[z1,y1]=H[i+1];if(a>=z0&&a<=z1)return y0+(y1-y0)*(a-z0)/((z1-z0)||1);}return H[p.wi][1];};
  const onS=(d,z,g=.02)=>[xAt(d),yAt(d,z)+g,z*1.004];
  const dFor=(z,h,d0,d1)=>{let lo=d0,hi=d1;if(yAt(hi,z)<h)return null;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(yAt(m,z)<h)lo=m;else hi=m;}return hi;};
  const cr=(T,col,from=-1,to=99)=>{for(const sd of[-1,1]){const o=[],d0=Math.max(from,T[0][0],0),d1=Math.min(to,T[T.length-1][0]);for(let d=d0;d<=d1+1e-6;d+=.06)o.push(onS(d,sd*tab(col3(T,1),d)));poly(o,col);}};
  cr(D.A1,mul(HB,1.7));cr(D.A2,mul(HB,1.3),0,4.6);cr(D.B,mul(HB,1.5),2.2);cr(D.C,mul(HB,1.2));cr(D.LCR,mul(HB,1.1));
  const c3=(T,col,from=-1)=>{for(const sd of[-1,1]){const o=[];for(let d=Math.max(from,T[0][0]);d<=T[T.length-1][0]+1e-6;d+=.08){const [zz,hh]=N7at(T,d);o.push([xAt(d),hh+.01,sd*(zz+.012)]);}poly(o,col);}};
  c3(D.LL,mul(HB,1.0),1.5);c3(D.CY,mul(HB,.8));
  /* headlight: side-view slot outline, set along the shoulder crease (plan view puts it at z 0.96-1.17) */
  for(const sd of[-1,1])poly(D.LAMP.map(([d,h])=>{const zz=N7at(D.LL,d)[0]+(1.4-h)*.5;return [xAt(d),h+.01,sd*(zz+.015)];}),mul(HC,1.9),true);
  /* front-view lines on the forward-facing cap */
  const mir=T=>T.map(([z,h])=>[-z,h]),fr=(T,col,closed)=>poly(T.map(([z,h])=>pf(z,h,.02)),col,closed);
  fr([...mir(D.CONE).reverse(),...D.CONE],mul(HB,1.2));fr([...mir(D.LIN).reverse(),...D.LIN],mul(HB,1.0));
  /* windscreen: front-view outline placed where the cab hump reaches each (z, height); its corner panes wrap down the hump's sides */
  S.win=1;poly(D.WIN.map(([z,h])=>{const d=dFor(z,h,2.2,8.5);return d===null?null:onS(d,z,.04);}),mul(HC,2.6),true);S.win=0;
  poly(D.WIPER.map(([z,h])=>{const d=dFor(z,h,2.2,8);return d===null?null:onS(d,z,.07);}),mul(HB,.8));}};}
const M700N=buildModel(specN700('noz')),M700K=buildModel(specN700('kyu')),M700KAM=buildModel(specN700('kam'));
/* E5 series (Hayabusa, Yamabiko, Nasuno; the H5 on Hokkaido trains is the same shape). Fitted to a JR East design drawing of the
   end car (26.25 m: 15 m nose, 5.25 m tip to bogie, 17.5 m bogie centres, 3.35 x 3.65 m section; measured at 13.69 mm/px).
   Top line from the side view with the cab canopy split out; half-widths from the plan, including the duckbill and its flare. */
function specE5(liv){const D=MD.e5;return {LN:15,MR:44,skirt:.2,waist:.38,bog:[5.25,22.75],cut:[1.95,.22],bump:10,
 NU:d=>d<3?2.2+d/3:3.2,nl:d=>d<3?2.5+2.5*d/3:5,
 fair:[[[-1.95,.2],[-1.95,.86],[1.95,.86],[1.95,.2]]],
 TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
 decorate(c){const {S,len,nf,nr,xAt,zOn,rect,pt}=c;
  /* livery (the H5's purple in place of the pink), doors, windows, canopy, nose tip and headlights: detail layers in the data file */
  const GR=[.15,1.15,.55],PK=liv==='h5'?[1.05,.55,1.8]:[1.7,.45,1.0];
  drawDetails(D.DETAILS,c,liv,15);
  if(!nf&&!nr){const x0=-len/2+1.6,x1=len/2-1.6;rect(x0-.35,x0+.35,1.3,3.2,mul(HB,1.2));rect(x1-.35,x1+.35,1.3,3.2,mul(HB,1.2));   /* intermediate cars */
   for(let x=-len/2+3.0;x<=len/2-3.0+1e-6;x+=1.04)rect(x-.27,x+.27,2.08,2.63,mul(HB,.9));return;}
  const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
  const side=(T,col)=>{for(const sd of[-1,1])poly(dens(T).map(([d,h])=>{const x=xAt(d),z=zOn(x,h);return z===null?null:[x,h,sd*(z-.01)];}),col);};
  side(D.SWEEP,PK);side(D.SWEEP.map(([d,h])=>[d,h+.06]),mul(GR,1.6));
  S.win=1;{const G=D.GLASS,o=[];for(const [d,z] of G)o.push(pt(d,z,.06));for(const [d,z] of G.slice().reverse())o.push(pt(d,-z,.06));poly(o,mul(HC,2.5),true);}S.win=0;}};}
/* a [d, h] polyline resampled every 0.15 m, so lines drawn on the body follow its curve instead of cutting through it */
function dens(T){const o=[];for(let i=0;i<T.length-1;i++){const [d0,h0]=T[i],[d1,h1]=T[i+1],n=Math.max(1,Math.ceil(Math.abs(d1-d0)/.15));for(let k=0;k<n;k++)o.push([d0+(d1-d0)*k/n,h0+(h1-h0)*k/n]);}o.push(T[T.length-1]);return o;}
/* headlights sit in the shoulders either side of the cab canopy, not in the nose (E5, H5, E6 alike) */
function lamps(pt,poly,d,z){for(const sd of[-1,1]){const o=[];for(let k=0;k<24;k++){const t=k/24*Math.PI*2;o.push(pt(d+.38*Math.cos(t),sd*(z+.12*Math.sin(t)),.05));}poly(o,mul(HC,2.3),true);}}
/* E6 (Komachi): the E5's mini-shinkansen sibling, 2.945 m wide, 13 m nose, 23.075 m end cars and 20.5 m intermediates
   (14.15 m bogie centres). Shape: the E5 tables shortened and narrowed; livery and openings from a side elevation and photos:
   Akane red roof and nose top, a silver arrow along the nose side pointing at the headlight, a red flash beneath it. */
function specE6(){const B=specE5('e5'),D=MD.e6;
 return {...B,LN:13,bog:[5.75,19.9],midBog:7.075,fair:[[[-1.7,.2],[-1.7,.86],[1.7,.86],[1.7,.2]]],
  NU:d=>d<2.6?2.2+d/2.6:3.2,nl:d=>d<2.6?2.5+2.5*d/2.6:5,
  TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
  decorate(c){const {S,len,nf,nr,xAt,zOn,rect,pt}=c;
   const RD=[1.9,.28,.5];
   drawDetails(D.DETAILS,c,'e6',13);
   if(!nf&&!nr){const x0=-len/2+1.7,x1=len/2-1.7;rect(x0-.35,x0+.35,1.25,3.15,mul(HB,1.2));rect(x1-.35,x1+.35,1.25,3.15,mul(HB,1.2));   /* intermediate cars */
    for(let x=x0+1.6;x<=x1-1.6+1e-6;x+=.98)rect(x-.25,x+.25,2.0,2.52,mul(HB,.9));return;}
   const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
   const side=(T,col)=>{for(const s of[-1,1])poly(dens(T).map(([d,h])=>{const x=xAt(d),z=zOn(x,h);return z===null?null:[x,h,s*(z-.01)];}),col);};
   /* red/silver boundary sweeping up from the arrow's point to the roof band; the red flash under the arrow */
   side(D.RED,RD);side(D.ARROW,mul(RD,.8));side(D.FLASH,RD);
   S.win=1;{const G=D.GLASS,o=[];for(const [d,z] of G)o.push(pt(d,z,.06));for(const [d,z] of G.slice().reverse())o.push(pt(d,-z,.06));poly(o,mul(HC,2.5),true);}S.win=0;}};}

/* E8 (Tsubasa): the newest mini-shinkansen, same 2.945 m section and car lengths as the E6 but a short 9 m nose. Shape from the
   E5 tables compressed to 9 m (no full drawing available); livery and openings from a side elevation and photos: Fujimurasaki
   purple nose and roof, a Yamabuki yellow band sweeping down the nose side and across the front over the silver lower jaw. */
function specE8(){const B=specE5('e5'),D=MD.e8;
 return {...B,LN:9,bog:[5.7,19.85],midBog:7.075,fair:[[[-1.7,.2],[-1.7,.86],[1.7,.86],[1.7,.2]]],
  NU:d=>d<2?2.2+d/2:3.2,nl:d=>d<2?2.5+2.5*d/2:5,
  TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
  decorate(c){const {S,len,nf,nr,xAt,zOn,rect,pt}=c;
   const PU=[.95,.5,1.95],YE=[1.9,1.25,.2];
   drawDetails(D.DETAILS,c,'e8',9);
   if(!nf&&!nr){const x0=-len/2+1.7,x1=len/2-1.7;rect(x0-.35,x0+.35,1.25,3.0,mul(HB,1.2));rect(x1-.35,x1+.35,1.25,3.0,mul(HB,1.2));   /* intermediate cars */
    for(let x=x0+1.6;x<=x1-1.6+1e-6;x+=.98)rect(x-.25,x+.25,2.0,2.5,mul(HB,.9));return;}
   const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
   const side=(T,col)=>{for(const s of[-1,1])poly(dens(T).map(([d,h])=>{const x=xAt(d),z=zOn(x,h);return z===null?null:[x,h,s*(z-.01)];}),col);};
   /* purple/yellow boundary and the band's lower edge, sweeping from the front lip up to the roof line */
   side(D.PURPLE,PU);side(D.YELLOW,YE);
   S.win=1;{const G=D.GLASS,o=[];for(const [d,z] of G)o.push(pt(d,z,.06));for(const [d,z] of G.slice().reverse())o.push(pt(d,-z,.06));poly(o,mul(HC,2.5),true);}S.win=0;}};}
/* E7/W7 (Hokuriku: Kagayaki, Hakutaka, Tsurugi, Asama; Joetsu: Toki, Tanigawa). Fitted to a side elevation of the end car
   (26.05 m, 9.1 m nose, 3.38 m wide; measured at 22.15 mm/px): ivory body, sky-blue roof and nose top, copper bands. The
   headlights are the slits low on the nose sides. Plan widths (no top view available) follow the front view's broad nose. */
function specE7(){const D=MD.e7;return {LN:9.2,KH:29,sub:4,skirt:.2,waist:.38,bog:[4.77,22.27],cut:[1.95,.22],NU:3,nl:()=>4.5,
 fair:[[[-1.95,.2],[-1.95,.86],[1.95,.86],[1.95,.2]]],
 TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
 /* section: a broad, nearly flat top out to the upper copper band (a 3D curve from matching the side and front views at equal
    heights), steep chamfered shoulders down to the widest point, then the skirt */
 section(d,yb){const Tc=tab(this.TAB_T,d),W0=tab(this.TAB_W,d),P=[[0,Tc]];let z=0,h=Tc;
  const add=(q,dz=.012)=>{const zz=Math.max(q[0],z+dz),hh=Math.min(q[1],h-.002);P.push([zz,hh]);z=zz;h=hh;};
  let zc,hc;if(d<.84){const t=d/.84;zc=Math.min(.634,W0*.7)*Math.sqrt(t);hc=Tc-(Tc-1.26)*t;}else if(d<=8){zc=tab(col3(D.CU,2),d);hc=tab(col3(D.CU,1),d);}else{zc=1.285+.1*Math.min(1,(d-8)/1.2);hc=3.36;}
  add([zc*.55,Tc-(Tc-hc)*.15]);add([zc,hc]);
  const W=Math.max(W0,z+.05),hw=Math.max(yb+.15,Math.min(h-.08,1.8));add([W,hw],.02);
  P.push([W*.985,yb+(hw-yb)*.4],[W*.88,yb],[W*.45,yb],[0,yb]);return P;},
 decorate(c){const {S,P,len,nf,nr,xAt,zOn,rect,pt,pf}=c;
  const CU=[1.6,.8,.45];
  const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
  const side=(T,col)=>{for(const s of[-1,1])poly(dens(T).map(([d,h])=>{const x=xAt(d),z=zOn(x,h);return z===null?null:[x,h,s*(z-.01)];}),col);};
  const end=nf||nr;
  /* livery bands, doors and windows: detail layers in the data file */
  drawDetails(D.DETAILS,c,'e7',9.2);
  if(!end){const x0=-len/2+1.0,x1=len/2-1.0;rect(x0-.36,x0+.36,1.25,3.06,mul(HB,1.2));rect(x1-.36,x1+.36,1.25,3.06,mul(HB,1.2));   /* intermediate cars */
   for(let x=-len/2+3.0;x<=len/2-3.0+1e-6;x+=1.04)rect(x-.29,x+.29,2.02,2.54,mul(HB,.9));}
  if(!end)return;
  /* surface helpers: upper-surface height at (d, z); d at which the upper surface reaches height h at lateral z */
  const yAt=(d,z)=>{const p=P(xAt(d)),H=p.half,a=Math.abs(z);for(let i=0;i<p.wi;i++){const [z0,y0]=H[i],[z1,y1]=H[i+1];if(a>=z0&&a<=z1)return y0+(y1-y0)*(a-z0)/((z1-z0)||1);}return H[p.wi][1];};
  const onS=(d,z,g=.02)=>[xAt(d),yAt(d,z)+g,z*1.004];
  const dFor=(z,h,d0,d1)=>{let lo=d0,hi=d1;if(yAt(hi,z)<h)return null;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(yAt(m,z)<h)lo=m;else hi=m;}return hi;};
  /* the upper copper band: the 3D curve the section is built through, from the chin up to the roof edge */
  for(const s of[-1,1]){const o=[];for(let d=.84;d<=8;d+=.1){const H=P(xAt(d)).half;o.push([xAt(d),H[8][1]+.012,s*(H[8][0]+.012)]);}poly(o,CU);
   /* front view: the V's foot at the chin, then the lower band sweeping out round the nose */
   poly(dens(D.VFOOT).map(([z,h])=>pf(s*z,h,.03)),CU);}
  side(D.LBAND,CU);
  side(D.LAMP,mul(HC,2.3));
  /* windscreen: the front-view outline placed where the nose top reaches each (z, height) */
  {const o=[];for(const [z,h] of D.WIN)o.push([z,h]);for(const [z,h] of D.WIN.slice().reverse())o.push([-z,h]);
   S.win=1;poly(dens(o.map(([z,h])=>[z,h])).map(([z,h])=>{const d=dFor(z,h,1.5,8.5);return d===null?null:onS(d,z,.05);}),mul(HC,2.5),true);}S.win=0;
}};}
const ME7=buildModel(specE7());
/* 700 series Rail Star (JR West 7000 series, 8-car Sanyo Kodama). Side profile and livery fitted to an elevation of the end car
   (27.1 m; measured at 22.29 mm/px); nose plan and the 6.1 m tip-to-bogie from a dimensioned diagram. The flat "duck bill"
   nose, a blue-grey cab cowl over the top, navy window band over a yellow stripe, grey below 0.88 m. Headlights sit in the
   front of the cowl, just ahead of the windscreen. */
function spec700(){const D=MD.r700;return {LN:9.0,MR:44,skirt:.2,waist:.36,bog:[6.1,23.6],cut:[1.85,.24],
 NU:d=>d<2.5?2.0+1.0*d/2.5:3,nl:d=>d<2.5?2.4+2*d/2.5:4.4,
 fair:[[[-1.85,.2],[-1.85,.88],[1.85,.88],[1.85,.2]]],
 TAB_W:D.TAB_W,TAB_T:D.TAB_T,TAB_C:D.TAB_C,TAB_B:D.TAB_B,
 decorate(c){const {S,len,nf,nr,xAt,zOn,rect,pt,pf}=c;
  const CW=[.6,.8,1.35];
  /* livery bands, doors, windows, windscreen dividers, jaw and headlights: detail layers in the data file */
  drawDetails(D.DETAILS,c,'r7',9.0);
  if(!nf&&!nr){const x0=-len/2+.9,x1=len/2-.9;rect(x0-.36,x0+.36,1.28,3.09,mul(HB,1.2));rect(x1-.36,x1+.36,1.28,3.09,mul(HB,1.2));   /* intermediate cars */
   for(let x=-len/2+2.4;x<=len/2-2.4+1e-6;x+=1.03)rect(x-.34,x+.34,2.04,2.6,mul(HB,.9));return;}
  const poly=(pts,col,closed)=>{let p=null,f=null;for(const q of pts){if(!q){p=null;continue;}if(p)S.add(p,q,col);else f=q;p=q;}if(closed&&p&&f)S.add(p,f,col);};
  const side=(T,col)=>{for(const s of[-1,1])poly(dens(T).map(([d,h])=>{const x=xAt(d),z=zOn(x,h);return z===null?null:[x,h,s*(z-.01)];}),col);};
  /* surface helpers: d at which the upper surface reaches height h at lateral z (bisection on the nose top) */
  const yAt=(d,z)=>pt(d,z,0)[1],dFor=(z,h,d0,d1)=>{let lo=d0,hi=d1;if(yAt(hi,z)<h||yAt(lo,z)>h)return null;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(yAt(m,z)<h)lo=m;else hi=m;}return hi;};
  /* the cab cowl's edge: one 3D curve, its height-to-length from the side view and height-to-width from the front view's oval */
  {const zOf=h=>1.15*Math.sqrt(Math.max(0,1-Math.pow((h-2.6)/1.04,2)));
   for(const sd of[-1,1])poly(dens(D.COWL).map(([d,h])=>pt(d,sd*zOf(h),.03)),CW);}
  side(D.SKIRT,mul(HB,.8));
  /* windscreen: the front view's wide, round-cornered pane placed where the cowl reaches each (z, height) */
  {const W=D.WIN,o=[];for(const q of W)o.push(q);for(const [z,h] of W.slice().reverse())o.push([-z,h]);
   S.win=1;poly(dens(o).map(([z,h])=>{const d=dFor(z,h,1,8.5);return d===null?null:pt(d,z,.06);}),mul(HC,2.5),true);S.win=0;}}};}
const M700=buildModel(spec700());
const SPECE5=specE5('e5'),ME5=buildModel(SPECE5),MH5=buildModel(specE5('h5')),ME6=buildModel(specE6()),ME8=buildModel(specE8());
/* for the editor: family -> [spec builder (fresh from MODELS each call; takes the livery), end-car length, intermediate-car length, liveries] */
const TRAIN_FAMILIES={s500:[spec500,27,25],n700:[l=>specN700(l||'noz'),27,25,['noz','kyu','kam']],e5:[l=>specE5(l||'e5'),26.25,25,['e5','h5']],e6:[specE6,23.075,20.5],e8:[specE8,23.075,20.5],e7:[specE7,26.05,25],r700:[spec700,27.1,25]};
