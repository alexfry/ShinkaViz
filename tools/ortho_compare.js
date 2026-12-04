const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs=require('fs');
/* ortho.html is written here, in tools/, so the page's data/ and js/ scripts resolve one level up.
   The N700 builder now lives in js/trainmodels.js; patch that copy and inline it. */
let src=fs.readFileSync('../index.html','utf8').replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','three.min.js');
src=src.replace(/src="(data|js)\//g,'src="../$1/');
const built="const M700N=buildModel(specN700('noz')),M700K=buildModel(specN700('kyu')),M700KAM=buildModel(specN700('kam'));";
let tm=fs.readFileSync('../js/trainmodels.js','utf8');
if(!tm.includes(built))throw new Error('js/trainmodels.js: N700 builder line not found');
tm=tm.replace(built,built+'window.__M={M700K,M700N};');
const tag='<script src="../js/trainmodels.js"></script>';
if(!src.includes(tag))throw new Error('index.html: trainmodels script tag not found');
src=src.replace(tag,'<script>\n'+tm+'\n</script>');
fs.writeFileSync('./ortho.html',src);
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:800,height:500}});p.on('pageerror',e=>console.log('PAGEERR',e.message));
 await p.goto('file://'+__dirname+'/ortho.html#offline');await p.waitForTimeout(4000);
 const PPM=110;
 const shots=await p.evaluate((PPM)=>{const M=window.__M.M700K,L=27,out={};
  const geo=M.carGeo(L,true,false),S=M.carLines(L,true,false,null);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(S.p,3));
  const sc=new THREE.Scene();sc.background=new THREE.Color(0xffffff);
  const occ=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xe9e7e2,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4,side:THREE.DoubleSide}));sc.add(occ);
  const ln=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x202020}));sc.add(ln);
  const ed=new THREE.LineSegments(new THREE.EdgesGeometry(geo,35),new THREE.LineBasicMaterial({color:0x707070}));sc.add(ed);
  const tip=L/2;
  const views={side:{w:8,h:4.6,pos:[tip-3.6,1.9,-50],up:[0,1,0],look:[tip-3.6,1.9,0]},plan:{w:15.4,h:4.2,pos:[tip-7.3,50,0],up:[0,0,1],look:[tip-7.3,0,0]},front:{w:4.4,h:4.4,pos:[50,1.95,0],up:[0,1,0],look:[0,1.95,0]}};
  for(const [n,v] of Object.entries(views)){const W=Math.round(v.w*PPM),H=Math.round(v.h*PPM),c=document.createElement('canvas');c.width=W;c.height=H;
   const r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);
   const cam=new THREE.OrthographicCamera(-v.w/2,v.w/2,v.h/2,-v.h/2,.1,200);cam.position.set(...v.pos);cam.up.set(...v.up);cam.lookAt(...v.look);
   r.render(sc,cam);out[n]=c.toDataURL('image/png');}
  for(const [n,pos,look] of [['p34',[tip+9,4.5,7],[tip-4,1.6,0]],['p34low',[tip+6,1.2,-5],[tip-3,1.7,0]],['pcab',[tip+3,4.6,3.5],[tip-5,2.6,0]]]){const W=900,H=600,c=document.createElement('canvas');c.width=W;c.height=H;const r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);const cam=new THREE.PerspectiveCamera(35,W/H,.1,300);cam.position.set(...pos);cam.lookAt(...look);r.render(sc,cam);out[n]=c.toDataURL('image/png');}
  return out;},PPM);
 for(const [n,d] of Object.entries(shots))fs.writeFileSync(`./o_${n}.png`,Buffer.from(d.split(',')[1],'base64'));
 await b.close();})();
