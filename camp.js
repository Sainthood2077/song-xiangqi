import * as T from 'three';

const geometry={box:new T.BoxGeometry(1,1,1),pole:new T.CylinderGeometry(1,1,1,10),ball:new T.SphereGeometry(1,12,8)};
const materials=new Map(),roofs=new Map();
function material(name,color){if(!materials.has(name))materials.set(name,new T.MeshStandardMaterial({color,roughness:.92,side:T.DoubleSide}));return materials.get(name);}
const wood=material('wood',0x55412d),rope=material('rope',0xa59469),linen=material('linen',0xb9b093),iron=material('iron',0x414640);
let canvasWeave;
function fabric(){if(canvasWeave)return canvasWeave;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#bcb7a2';x.fillRect(0,0,256,256);for(let i=0;i<256;i+=2){x.fillStyle=i%4?'#96917e':'#d2cab1';x.globalAlpha=.24;x.fillRect(i,0,1,256);x.fillRect(0,i,256,1);}x.globalAlpha=.15;x.strokeStyle='#4e4736';x.lineWidth=2;for(let i=0;i<8;i++){x.beginPath();x.moveTo(i*32,0);x.bezierCurveTo(i*32+14,80,i*32-9,190,i*32,256);x.stroke();}canvasWeave=new T.CanvasTexture(c);canvasWeave.colorSpace=T.SRGBColorSpace;linen.map=canvasWeave;linen.bumpMap=canvasWeave;linen.bumpScale=.018;return canvasWeave;}
function part(g,shape,m,p,s){const o=new T.Mesh(geometry[shape],m);o.position.set(...p);o.scale.set(...s);g.add(o);return o;}
function line(g,m,a,b,r){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),o=part(g,'pole',m,A.clone().add(B).multiplyScalar(.5).toArray(),[r,v.length(),r]);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
function roof(){
 if(roofs.has('tent'))return roofs.get('tent');
 const g=new T.PlaneGeometry(2.5,2.3,24,18),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i),edge=Math.abs(x)/1.25;p.setXYZ(i,x,1.75-edge*.77-Math.sin(edge*Math.PI)*.17+Math.cos(z*22)*.018*edge,z);}
 g.computeVertexNormals();roofs.set('tent',g);return g;
}
let mapMaterial;
function map(){
 if(mapMaterial)return mapMaterial;
 const c=document.createElement('canvas');c.width=256;c.height=192;const x=c.getContext('2d');x.fillStyle='#c9b581';x.fillRect(0,0,256,192);x.strokeStyle='#607064';x.lineWidth=7;x.beginPath();x.moveTo(0,80);x.bezierCurveTo(90,5,120,190,256,90);x.stroke();
 for(let i=0;i<20;i++){const a=(i*57)%250,b=(i*31)%180;x.strokeStyle='#7d744d';x.lineWidth=2;x.beginPath();x.moveTo(a-9,b+8);x.lineTo(a,b-8);x.lineTo(a+12,b+8);x.stroke();}for(let i=0;i<7;i++){x.fillStyle=i%2?'#3d5d55':'#8a3e29';x.fillRect(40+i*26,65+(i%3)*28,5,5);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;mapMaterial=new T.MeshStandardMaterial({map:t,roughness:1});return mapMaterial;
}
export function makeTent(side='red',command=false){
 fabric();
 const g=new T.Group(),trim=material(side,side==='red'?0x803b29:0x325756);
 const canopy=new T.Mesh(roof(),linen);g.add(canopy);
 for(const s of [-1,1]){
  part(g,'box',linen,[s*1.19,.48,0],[.035,.94,2.17]);
  for(const z of [-1.1,0,1.1]){line(g,wood,[s*1.22,0,z],[s*1.22,1.02,z],.027);line(g,rope,[s*1.22,1.02,z],[s*1.53,.02,z+.10],.009);part(g,'box',wood,[s*1.53,.035,z+.10],[.04,.10,.04]);}
  part(g,'box',trim,[s*1.23,.94,0],[.05,.14,2.34]);
  const flap=part(g,'box',linen,[s*.87,.46,1.1],[.55,.91,.025]);flap.rotation.y=s*.27;
  line(g,wood,[s*.56,.02,1.14],[s*.56,1.20,1.14],.025);
  line(g,trim,[s*1.24,1.02,1.16],[0,1.77,1.16],.042);
 }
 part(g,'box',linen,[0,.49,-1.10],[2.40,.98,.025]);line(g,wood,[0,0,-1.10],[0,1.8,-1.10],.04);line(g,wood,[0,1.76,-1.16],[0,1.76,1.16],.037);
 part(g,'box',trim,[0,.015,.25],[1.8,.025,1.7]);
 for(const x of [-.46,.46])for(const z of [-.22,.35])part(g,'box',wood,[x,.26,z],[.07,.52,.07]);
 part(g,'box',wood,[0,.55,.06],[1.15,.065,.78]);
 const chart=new T.Mesh(new T.PlaneGeometry(.89,.60),map());chart.rotation.x=-Math.PI/2;chart.position.set(0,.586,.09);g.add(chart);
 for(const s of [-1,1]){line(g,linen,[s*.48,.60,-.23],[s*.48,.60,.35],.032);part(g,'box',iron,[s*.35,.61,-.19],[.055,.055,.055]);}
 if(command){
  for(const s of [-1,1]){line(g,wood,[s*1.07,0,1.25],[s*1.07,1.65,1.25],.025);const lantern=part(g,'ball',material('lantern',0xe8bc65),[s*1.07,1.29,1.25],[.09,.15,.09]);lantern.material.emissive.setHex(0xa3541b);lantern.material.emissiveIntensity=.45;part(g,'box',trim,[s*1.07,1.45,1.25],[.23,.04,.23]);}
  part(g,'box',wood,[-.86,.22,-.66],[.44,.44,.50]);part(g,'box',iron,[-.86,.23,-.40],[.44,.035,.02]);
 }else g.scale.setScalar(.72);
 return g;
}
export function makeWagon(){
 const g=new T.Group();part(g,'box',wood,[0,.42,0],[1.1,.12,1.6]);
 for(const x of [-.51,.51]){part(g,'box',wood,[x,.67,0],[.07,.45,1.6]);for(const z of [-.62,.62]){
  const wheel=new T.Mesh(new T.TorusGeometry(.29,.035,6,16),wood);wheel.rotation.y=Math.PI/2;wheel.position.set(x*1.25,.30,z);g.add(wheel);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(g,wood,[x*1.25,.30,z],[x*1.25,.30+Math.cos(a)*.27,z+Math.sin(a)*.27],.015);}
 }}
 for(const z of [-.75,.75])part(g,'box',wood,[0,.67,z],[1.1,.45,.06]);
 for(let i=0;i<8;i++)part(g,'ball',linen,[(i%2-.5)*.45,.65+Math.floor(i/4)*.20,(Math.floor(i/2)%2-.5)*.62],[.27,.17,.36]);
 for(const x of [-.4,.4])line(g,wood,[x,.43,.75],[x,.33,1.7],.035);return g;
}
