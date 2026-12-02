import * as T from 'three';
import {makeInkLandscape,makeInkAtmosphere} from './ink.js';
import {makeTent,makeWagon} from './camp.js';
import {Airflow} from './vendor/ink-studio/airflow.js';
import {RippleField} from './vendor/ink-studio/ripple-field.js';

export const spacing=1.60,WORLD_SCALE=3.3;
export const riverZ=x=>1.18*Math.sin(x*.31)+.38*Math.sin(x*.69+.6);
const riverWidth=x=>.55+.12*Math.sin(x*.39+1);
const sitesXZ=Array.from({length:90},(_,i)=>{
 const row=Math.floor(i/9),x=(i%9-4)*spacing+.10*Math.sin(row*1.8+i%9),base=(row-4.5)*spacing;
 return [x,base+Math.sign(base)*.48+riverZ(x)*Math.exp(-Math.abs(base)/8)+.08*Math.sin(i*2.4)];
});
const hill=(x,z,cx,cz,r,h)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/(r*r));
function rawHeight(x,z){
 const bank=Math.abs(z-riverZ(x)),outside=Math.max(0,Math.abs(x)-7.4,Math.abs(z)-9.5);
 const ripple=.08*Math.sin(x*1.7+z*.8)+.055*Math.sin(z*2.6-x*1.2);
 const mountains=hill(x,z,-13,-10,6,4.2)+hill(x,z,13,-14,7,6)+hill(x,z,-18,7,5,3.4)+hill(x,z,18,8,7,4)+hill(x,z,0,-22,10,6.5);
 const land=.35+.13*Math.sin(x*.51)*Math.cos(z*.38)+ripple+mountains*Math.min(1,outside*.45);
 return T.MathUtils.lerp(-.26,land,T.MathUtils.smoothstep(bank,riverWidth(x)*.85,riverWidth(x)+.40));
}
function nearest(x,z){let d=Infinity,index=0;for(let i=0;i<90;i++){const p=sitesXZ[i],n=(x-p[0])**2+(z-p[1])**2;if(n<d){d=n;index=i;}}return {d:Math.sqrt(d),index};}
export function height(x,z){const n=nearest(x,z),p=sitesXZ[n.index],flat=1-T.MathUtils.smoothstep(n.d,.38,.83);return T.MathUtils.lerp(rawHeight(x,z),rawHeight(...p),flat);}
export function position(i){const [x,z]=sitesXZ[i];return new T.Vector3(x,height(x,z)+.025,z);}
export const battlePosition=i=>position(i).multiplyScalar(WORLD_SCALE);

export function makeWorld(scene,inkAssets,groundArt){
 let seed=2077;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),rr=(a,b)=>a+(b-a)*random();
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.95,...more});
 const wood=mat(0x655139),bark=mat(0x443e2b),wall=mat(0x9a9070),roof=mat(0x4b584e),straw=mat(0x9b8b4f),stone=mat(0x777d64),burnt=mat(0x383831);
 const geometries={box:new T.BoxGeometry(1,1,1),pole:new T.CylinderGeometry(1,1,1,8),ball:new T.IcosahedronGeometry(1,1),cone:new T.ConeGeometry(1,1,8)};
 const batches=new Map(),dummy=new T.Object3D(),placements=[];
 function instance(geometry,material,matrix){const key=geometry.uuid+material.uuid;if(!batches.has(key))batches.set(key,{geometry,material,matrices:[]});batches.get(key).matrices.push(matrix.clone());}
 function add(shape,m,x,y,z,a,b,c,ry=0,rx=0,rz=0){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(a,b,c);dummy.updateMatrix();instance(geometries[shape],m,dummy.matrix);}
 const box=(m,x,y,z,a,b,c,ry=0)=>add('box',m,x,y,z,a,b,c,ry);
 function prefab(group,x,z,s=1,yaw=0){group.position.set(x,height(x,z),z);group.scale.multiplyScalar(s);group.rotation.y=yaw;group.updateMatrixWorld(true);group.traverse(o=>{if(o.isMesh)instance(o.geometry,o.material,o.matrixWorld);});}
 function ink(kind,x,z,scale=1,yaw=random()*6.28,y=height(x,z)){placements.push({kind,x,y,z,scale,yaw});}
 const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=256;const tx=textureCanvas.getContext('2d');tx.fillStyle='#b8b59f';tx.fillRect(0,0,256,256);
 for(let i=0;i<14000;i++){const v=Math.floor(rr(70,220));tx.fillStyle=`rgba(${v},${v},${v},.24)`;tx.fillRect(random()*256,random()*256,rr(1,4),rr(1,3));}
 const grain=new T.CanvasTexture(textureCanvas);grain.colorSpace=T.SRGBColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(80,80);
 grain.magFilter=T.NearestFilter;
 const terrain=new T.PlaneGeometry(86,82,460,440);terrain.rotateX(-Math.PI/2);const v=terrain.attributes.position,colors=[],wear=[],earth=new T.Color();
 const green=new T.Color(0x718051),dry=new T.Color(0xa2966b),sand=new T.Color(0xb4a57e),slate=new T.Color(0x747c67);
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),z=v.getZ(i),y=height(x,z),n=nearest(x,z),angle=Math.atan2(z-sitesXZ[n.index][1],x-sitesXZ[n.index][0]);v.setY(i,y);
  const clearing=1-T.MathUtils.smoothstep(n.d,.40,.74+.06*Math.sin(angle*5+n.index));
  wear.push(Math.max(clearing,1-T.MathUtils.smoothstep(Math.abs(z-riverZ(x)),riverWidth(x),riverWidth(x)+.34)));
  earth.copy(green).lerp(dry,.14+.17*Math.sin(x*.81+z*.32)+clearing*.48);
  earth.lerp(sand,(1-T.MathUtils.smoothstep(Math.abs(z-riverZ(x)),riverWidth(x),riverWidth(x)+.34))*.9);
  earth.lerp(slate,T.MathUtils.smoothstep(y,2,6)*.65);earth.multiplyScalar(rr(.94,1.07));colors.push(earth.r,earth.g,earth.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.setAttribute('wear',new T.Float32BufferAttribute(wear,1));terrain.computeVertexNormals();
 groundArt.wrapS=groundArt.wrapT=T.RepeatWrapping;groundArt.anisotropy=8;
 const groundMaterial=mat(0xffffff,{vertexColors:true,map:grain});groundMaterial.onBeforeCompile=s=>{s.uniforms.groundArt={value:groundArt};s.vertexShader='attribute float wear;varying float worn;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worn=wear;');s.fragmentShader='uniform sampler2D groundArt;varying float worn;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float fibre=dot(texture2D(groundArt,vMapUv*.8).rgb,vec3(.30,.59,.11));diffuseColor.rgb*=mix(.55+fibre*2.0,1.,worn);');};
 const ground=new T.Mesh(terrain,groundMaterial);ground.receiveShadow=true;scene.add(ground);
 const pathMat=mat(0x9a8b62,{transparent:true,opacity:.44,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 function track(points,width=.12){const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z))),p=[],indices=[];
  for(let j=0;j<=100;j++){const t=j/100,c=curve.getPoint(t),d=curve.getTangent(t);for(const sign of [-1,1]){const x=c.x+sign*d.z*width*(.85+.15*Math.sin(j)),z=c.z-sign*d.x*width*(.85+.15*Math.sin(j));p.push(x,height(x,z)+.012,z);}if(j<100){const a=j*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();const mesh=new T.Mesh(g,pathMat);mesh.receiveShadow=true;scene.add(mesh);
 }
 for(const side of [-1,1]){track([[-12,side*11],[-8,side*9],[-4,side*9.7],[0,side*9.1],[4,side*9.5],[9,side*8],[12,side*5]],.24);track([[-8,side*9],[-8.6,side*5],[-8.2,side*2],[-10,riverZ(-10)+side]],.16);}
 const river=new T.PlaneGeometry(86,2,280,10);river.rotateX(-Math.PI/2);const wp=river.attributes.position;
 for(let i=0;i<wp.count;i++){const x=wp.getX(i),u=wp.getZ(i);wp.setXYZ(i,x,.005,riverZ(x)+u*riverWidth(x));}river.computeVertexNormals();

 // Ink Studio RippleField driving travelling water rings around boats, pilings, and impacts
 const MAX_RIPPLES=16;
 const ripples=RippleField.field({axis:'x',cross:'z',amplitude:.24,scale:.42,speed:.85,width:1.1,damping:.75,capacity:MAX_RIPPLES});
 const rippleDropArray=new Float32Array(MAX_RIPPLES*4);
 const rippleUniforms={
  rippleDrops:{value:Array.from({length:MAX_RIPPLES},()=>new T.Vector4())},
  rippleShape:{value:new T.Vector4(.24,.42,1.1,.75)},
  rippleCount:{value:0}
 };
 const bridgeX=10.3,bridgeZ=riverZ(bridgeX);
 for(let i=0;i<5;i++)ripples.add({at:[-9-i*.9,.005,riverZ(-9-i*.9)+.12*(i%2)],start:i*.7,repeat:3.8,strength:.75});
 for(const s of [-1,1])ripples.add({at:[bridgeX+s*.43,.005,bridgeZ+s*.45],start:s>0?0:1.9,repeat:3.6,strength:.8});
 for(const rx of [-4.5,1.8,6.2])ripples.add({at:[rx,.005,riverZ(rx)+.12],start:Math.abs(rx)*.4,repeat:4.2,strength:.65});

 const time={value:0},waterMat=mat(0x4a5a50,{roughness:.3,metalness:.25});
 waterMat.onBeforeCompile=s=>{
  s.uniforms.flowTime=time;
  s.uniforms.rippleDrops=rippleUniforms.rippleDrops;
  s.uniforms.rippleShape=rippleUniforms.rippleShape;
  s.uniforms.rippleCount=rippleUniforms.rippleCount;
  s.vertexShader='uniform float flowTime;\nvarying vec2 vWorldXZ;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWorldXZ=position.xz;\n transformed.y += .008*sin(position.x*12.0+flowTime)*cos(position.z*23.0+flowTime*.7);');
  s.fragmentShader=`uniform float flowTime;\nuniform vec4 rippleDrops[${MAX_RIPPLES}];\nuniform vec4 rippleShape;\nuniform int rippleCount;\nvarying vec2 vWorldXZ;\n${RippleField.glsl}\n`+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float wave=sin(vViewPosition.x*8.0+vViewPosition.z*5.0+flowTime*1.5);vec2 rSlope=vec2(0.0);for(int i=0;i<'+MAX_RIPPLES+';i++){if(i>=rippleCount)break;rSlope+=inkRippleSlope(vWorldXZ,rippleDrops[i],rippleShape,.08);}float rGlint=clamp(dot(rSlope,vec2(.55,.83))*2.4,-.12,.32);diffuseColor.rgb=diffuseColor.rgb*(.94+.06*wave)+vec3(.74,.82,.76)*rGlint;');
 };
 const water=new T.Mesh(river,waterMat);water.receiveShadow=true;scene.add(water);
 const foamMat=mat(0xc2c3a1,{transparent:true,opacity:.42});
 for(let i=0;i<240;i++){const x=rr(-19,19),z=riverZ(x)+rr(-.9,.9)*riverWidth(x);box(foamMat,x,.024,z,rr(.035,.22),.002,.008);}
 for(let i=0;i<100;i++){const x=rr(-17,17),side=i%2?1:-1,z=riverZ(x)+side*(riverWidth(x)+rr(.03,.19));ink('stone',x,z,rr(.06,.21));}
 for(let j=0;j<25;j++){const z=bridgeZ-1.35+j*.112,y=.48+.30*Math.sin(j/24*Math.PI);box(wood,bridgeX,y,z,1.02,.07,.105);for(const side of [-1,1]){box(wood,bridgeX+side*.49,y+.2,z,.035,.4,.045);box(wood,bridgeX+side*.49,y+.39,z,.045,.045,.12);}if(j%6===0)for(const side of [-1,1])box(bark,bridgeX+side*.43,y*.45,z,.08,y+.3,.08);}
 function boat(x,z,yaw=0){const g=new T.Group(),hull=new T.Mesh(new T.SphereGeometry(1,16,8),wood);hull.scale.set(.68,.13,.20);g.add(hull);const deck=new T.Mesh(geometries.box,wall);deck.scale.set(1,.025,.32);deck.position.y=.075;g.add(deck);
  for(let k=0;k<5;k++){const crate=new T.Mesh(geometries.box,straw);crate.scale.set(.15,.12,.20);crate.position.set(-.30+k*.15,.14,0);g.add(crate);}g.position.set(x,.03,z);g.rotation.y=yaw;g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)instance(o.geometry,o.material,o.matrixWorld);});}
 for(let i=0;i<5;i++)boat(-9-i*.9,riverZ(-9-i*.9)+.12*(i%2),-.3);
 function house(x,z,s=1){const y=height(x,z);box(wall,x,y+.30*s,z,.80*s,.60*s,.66*s);for(const sign of [-1,1])add('box',roof,x+sign*.25*s,y+.69*s,z,.58*s,.07*s,.92*s,0,0,-sign*.43);box(bark,x,y+.23*s,z+.337*s,.19*s,.44*s,.025);box(roof,x,y+.83*s,z,.10*s,.09*s,.94*s);for(const sign of [-1,1])box(wood,x+sign*.30*s,y+.37*s,z+.34*s,.04*s,.69*s,.04*s);}
 function tower(x,z){const y=height(x,z);for(const a of [-.31,.31])for(const b of [-.31,.31])box(wood,x+a,y+.65,z+b,.07,1.3,.07);box(wood,x,y+1.20,z,.85,.09,.85);for(const side of [-1,1]){box(wood,x+side*.39,y+1.4,z,.045,.40,.85);add('box',roof,x+side*.24,y+1.92,z,.60,.08,1.1,0,0,-side*.4);}box(wood,x,y+.60,z+.41,.5,1.2,.045);for(let i=0;i<9;i++)box(straw,x,y+.08+i*.13,z+.44,.55,.035,.04);}
 for(const side of [-1,1]){
  for(let i=0;i<11;i++){const x=-7+i*1.38,z=side*(10.1+.25*Math.sin(i*2));prefab(makeTent(side>0?'red':'black'),x,z,.50,side>0?Math.PI:0);if(i%2===0){ink('grain',x+.5,z+side*.55,.55);ink('hay',x-.4,z+side*.70,.6);}}
  for(let i=0;i<5;i++){const wx=-5.5+i*2.5,wz=side*(11.2+random()*.5);prefab(makeWagon(),wx,wz,.60,side*.35);if(i%2===1)ink('crate',wx+.55,wz+side*.25,.42);}
  for(let i=0;i<130;i++){const x=-9+i*.14;if(Math.abs(x)<.7)continue;const z=side*(12.1+.22*Math.sin(x*.7)),y=height(x,z);add('pole',wood,x,y+.32,z,.045,.65,.045);add('cone',wood,x,y+.68,z,.045,.13,.045);}
  for(const x of [-8.6,8.6])tower(x,side*10.5);
  for(let i=0;i<7;i++)house(-13+random()*2,side*(4.0+i*.9),rr(.65,1.05));
  track([[-13,side*10],[-12,side*7],[-11,side*4],[-10,side*2]],.16);
 }
 // Supply crates at the riverboat pier
 for(let i=0;i<4;i++)ink('crate',-9.8-i*.55,riverZ(-9.8-i*.55)+riverWidth(-9.8-i*.55)+.38,.44);
 for(let j=0;j<16;j++)for(let k=0;k<32;k++){const x=11.7+j*.18,z=3+k*.12+.24*Math.sin(j*.25),y=height(x,z);add('cone',straw,x,y+.10,z,.035,.20,.035);}
 const gp=[],gc=[],grassColor=new T.Color();
 function grass(x,z,size){const y=height(x,z);grassColor.setHex(random()<.18?0xaaa263:0x657b3d).multiplyScalar(rr(.75,1.12));for(let k=0;k<3;k++){const a=random()*Math.PI,w=.009*size,dx=Math.cos(a)*w,dz=Math.sin(a)*w;gp.push(x-dx,y,z-dz,x+dx,y,z+dz,x+.018*size,y+.055*size,z+.012*size);for(let q=0;q<3;q++)gc.push(grassColor.r,grassColor.g,grassColor.b);}}
 for(let i=0;i<85000;i++){const x=rr(-19,19),z=rr(-17,17),n=nearest(x,z),bank=Math.abs(z-riverZ(x));if(bank<riverWidth(x)+.1||n.d<.58||Math.abs(z)>9.7&&Math.abs(z)<12.4&&Math.abs(x)<8)continue;grass(x,z,rr(.55,1.45));}
 for(let i=0;i<1700;i++){const x=rr(-17,17),sign=i%2?1:-1,z=riverZ(x)+sign*(riverWidth(x)+rr(.08,.3));if(nearest(x,z).d>.62)grass(x,z,rr(1.3,2.7));}
 const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setAttribute('color',new T.Float32BufferAttribute(gc,3));gg.computeVertexNormals();const gm=mat(0xffffff,{vertexColors:true,side:T.DoubleSide});gm.onBeforeCompile=s=>{s.uniforms.flowTime=time;s.vertexShader='uniform float flowTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += sin(flowTime*1.3+position.x*2.0+position.z)*.014;');};scene.add(new T.Mesh(gg,gm));

 // Extended Ink Studio landscape placements: Song mountain pines, autumn maples, oaks, willows,
 // bamboo groves, river reeds, blooming lotus pads, stratified cliffs, stone steles, beacons, logs & cairns
 for(let i=0;i<150;i++){const side=i%2?1:-1,x=side*rr(9.3,24),z=rr(-22,18);if(Math.abs(z-riverZ(x))<1.6||Math.abs(x)<14&&z>2&&z<9)continue;ink(i%9===0?'maple':i%6===0?'pine':i%4===0?'willow':'oak',x,z,rr(.32,.72));}
 for(let i=0;i<36;i++){const x=rr(-9,9),z=-rr(13,22);ink(i%7===0?'maple':i%4===0?'pine':'oak',x,z,rr(.40,.72));}
 for(let i=0;i<130;i++){const x=rr(-9,9),z=rr(-9.6,9.6);if(nearest(x,z).d<.80||Math.abs(z-riverZ(x))<.9)continue;ink(i%5===0?'brush':i%3?'shrub':'stone',x,z,rr(.16,.34));}

 // Bamboo groves along outer valley ridges
 for(let i=0;i<18;i++){const x=-15.5+rr(-2.4,2.2),z=rr(-7.5,6.5);if(Math.abs(z-riverZ(x))<1.5)continue;ink('bamboo',x,z,rr(.30,.50));}
 for(let i=0;i<16;i++){const x=15.5+rr(-2.0,2.4),z=rr(-8.5,2.2);if(Math.abs(z-riverZ(x))<1.5)continue;ink('bamboo',x,z,rr(.30,.50));}

 // Riverbank reed clusters (clear of the wooden bridge & boat pier)
 for(let i=0;i<78;i++){const x=rr(-18,18);if(Math.abs(x-bridgeX)<1.35||(x>-13.6&&x<-8.4&&i%2===1))continue;const side=i%2?1:-1,z=riverZ(x)+side*(riverWidth(x)+rr(.04,.28));ink('reed',x,z,rr(.22,.40));}

 // Blooming pink & ivory lotus pads floating on the river surface
 for(let i=0;i<24;i++){const x=rr(-15,15);if(Math.abs(x-bridgeX)<1.45||(x>-13.5&&x<-8.2))continue;const z=riverZ(x)+rr(-.42,.42)*riverWidth(x);ink('lotus',x,z,rr(.22,.36),random()*6.28,.008);}

 // Stratified Song mountain cliffs & gorge boulders tucked into the hillsides
 const cliffs=[[-14.2,-10.5,.88],[13.8,-13.2,.98],[-18.2,6.8,.80],[18.0,7.6,.86],[-6.2,-18.2,.82],[6.5,-17.6,.90],[-13.5,riverZ(-13.5)-1.5,.62],[14.2,riverZ(14.2)+1.45,.66]];
 for(const [x,z,sc] of cliffs)ink('cliff',x,z,sc);

 // Fallen mossy logs and stone cairns away from chess clearings
 for(let i=0;i<9;i++){const x=rr(-15,15),z=rr(-15,13);if(nearest(x,z).d<1.05||Math.abs(z-riverZ(x))<1.25||(Math.abs(z)>9.3&&Math.abs(x)<8.5))continue;ink('log',x,z,rr(.28,.48));}
 for(let i=0;i<12;i++){const x=rr(-16,16),z=rr(-15,14);if(nearest(x,z).d<1.0||Math.abs(z-riverZ(x))<1.05||(Math.abs(z)>9.3&&Math.abs(x)<8.5))continue;ink('cairn',x,z,rr(.16,.28));}

 // Bridgehead carved stone steles
 ink('stele',bridgeX-.82,bridgeZ-1.45,.42,0);
 ink('stele',bridgeX+.82,bridgeZ+1.45,.42,Math.PI);

 // Song frontier stone watch-beacons with glowing embers
 const beacons=[[-9.6,-10.3],[9.6,-10.3],[-9.6,10.3],[9.6,10.3],[-12.2,-2.5],[12.6,2.8]];
 for(const [x,z] of beacons)ink('beacon',x,z,.38,0);

 const inkLandscape=makeInkLandscape(scene,inkAssets,placements);
 const fires=[[-9.1,-3.6],[9.4,6.8],[-14,-8.4],[13,-10.5],[18,-4.2],[-17,8.2],[-6.2,7.4],[6.8,-6.6],[-19,1.8],[19.5,3.4],[3.4,11.2],[-3.8,-11.8]];
 for(const [x,z] of fires){const y=height(x,z);for(let j=0;j<8;j++)add('box',burnt,x+rr(-.5,.5),y+rr(.08,.25),z+rr(-.4,.4),rr(.3,.8),.08,.10,rr(0,6),0,rr(-.4,.4));}
 for(const {geometry,material,matrices} of batches.values()){const m=new T.InstancedMesh(geometry,material,matrices.length);matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=true;m.receiveShadow=true;scene.add(m);}
 const fireSources=fires.map(([x,z])=>[x,height(x,z),z]);
 const emberSources=[...fireSources,...beacons.map(([x,z])=>[x,height(x,z)+.48,z])];
 const fx=makeFire(scene,fireSources,random);
 const drift=makeDrift(scene,random);
 const inkAtmosphere=makeInkAtmosphere(scene,{heightAt:height,riverZ,riverWidth,sources:emberSources});
 const marker=document.createElement('canvas');marker.width=marker.height=128;const mc=marker.getContext('2d'),fade=mc.createRadialGradient(64,64,16,64,64,64);fade.addColorStop(0,'rgba(255,255,255,.25)');fade.addColorStop(.65,'rgba(255,255,255,.7)');fade.addColorStop(1,'rgba(255,255,255,0)');mc.fillStyle=fade;mc.fillRect(0,0,128,128);const markerMap=new T.CanvasTexture(marker);
 const sites=[];
 for(let i=0;i<90;i++){
  const p=position(i),g=new T.PlaneGeometry(1.44,1.44,16,16);g.rotateX(-Math.PI/2);const a=g.attributes.position;
  for(let j=0;j<a.count;j++){const x=a.getX(j),z=a.getZ(j),angle=Math.atan2(z,x),r=1+.055*Math.sin(angle*5+i);a.setXYZ(j,x*r,height(p.x+x*r,p.z+z*r)-p.y+.017,z*r);}g.computeVertexNormals();
  const m=mat(0xc3ac71,{map:markerMap,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const site=new T.Mesh(g,m);site.position.copy(p);site.userData.square=i;site.userData.base=m.color.clone();scene.add(site);sites.push(site);
 }
 let currentTime=0;
 function addRipple(worldX,worldZ,strength=1.2){
  const lx=worldX/WORLD_SCALE,lz=worldZ/WORLD_SCALE;
  if(Math.abs(lz-riverZ(lx))>riverWidth(lx)+2.2)return;
  if(ripples.size>=MAX_RIPPLES)ripples.prune(currentTime,6);
  if(ripples.size<MAX_RIPPLES)ripples.add({at:[lx,.005,riverZ(lx)],start:currentTime,strength});
 }
 return {
  sites,
  waterTime:time,
  addRipple,
  update(t,viewport){
   currentTime=t;time.value=t;
   ripples.prune(t,7.5);
   const rf=ripples.frame(t,rippleDropArray);
   rippleUniforms.rippleCount.value=rf.count;
   for(let i=0;i<rf.count;i++){const o=i*4;rippleUniforms.rippleDrops.value[i].set(rf.drops[o],rf.drops[o+1],rf.drops[o+2],rf.drops[o+3]);}
  inkLandscape.update(t,viewport);inkAtmosphere.update(t,viewport);fx.update(t);drift.update(t);
  },
  stats:{splats:inkLandscape.count+inkAtmosphere.count,atmosphereSplats:inkAtmosphere.count,sceneryBatches:batches.size,grassBlades:gp.length/9}
 };
}

function makeFire(scene,sources,random){
 const flameGeometry=new T.SphereGeometry(1,9,7),flameMaterial=new T.MeshBasicMaterial({color:0xff711d,transparent:true,opacity:.85,depthWrite:false});
 const flames=new T.InstancedMesh(flameGeometry,flameMaterial,sources.length*12),dummy=new T.Object3D();flames.frustumCulled=false;scene.add(flames);
 const p=[],seeds=[],kind=[];for(const source of sources)for(let i=0;i<100;i++){p.push(...source);seeds.push(random(),random(),random());kind.push(i<65?0:i<87?1:2);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));g.setAttribute('kind',new T.Float32BufferAttribute(kind,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`attribute vec3 seed;attribute float kind;uniform float time;varying float life,type;
 ${Airflow.glsl}
 void main(){type=kind;float speed=kind<.5?.16:kind<1.5?.65:.32;life=fract(seed.x+time*speed);vec3 p=position;
 if(kind<.5){p.x+=(seed.y-.5)*(.3+life)+life*1.8;p.y+=.35+life*3.7;p.z+=(seed.z-.5)*(.3+life)+life*.5;}
 else{p.x+=(seed.y-.5)*.60+life*.25;p.z+=(seed.z-.5)*.60;p.y+=life*(kind>1.5?2.2:.80);}
 p.x+=airflowBend(time,seed.y*8.,1.3,life*.15);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 float size=kind<.5?(.4+life*.85):kind<1.5?.23*(1.-life)+.05:.025;gl_PointSize=clamp(size*3300./max(1.,-mv.z),1.,160.);
 }`,fragmentShader:`varying float life,type;void main(){vec2 uv=gl_PointCoord*2.-1.;float d=dot(uv,uv);if(d>1.)discard;float edge=pow(1.-d,2.);vec3 c;float a;
 if(type<.5){c=mix(vec3(.10,.10,.09),vec3(.28,.26,.22),life);a=edge*sin(life*3.14159)*.5;}
 else{c=mix(vec3(1.,.72,.18),vec3(.88,.22,.02),life);a=edge*(1.-life)*1.0;}gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
 }`});const mesh=new T.Points(g,m);mesh.frustumCulled=false;scene.add(mesh);return {update(t){m.uniforms.time.value=t;for(let i=0;i<sources.length*12;i++){const p=sources[Math.floor(i/12)],phase=(i*.137+t*.9)%1,angle=i*2.399;dummy.position.set(p[0]+Math.cos(angle)*.23+phase*.12,p[1]+.12+phase*.63,p[2]+Math.sin(angle)*.23);dummy.scale.set(.075*(1-phase)+.015,.20*(1-phase)+.035,.06*(1-phase)+.01);dummy.rotation.z=Math.sin(t*5+i)*.24;dummy.updateMatrix();flames.setMatrixAt(i,dummy.matrix);}flames.instanceMatrix.needsUpdate=true;}};
}

// Wind-borne embers & ash drifting across the whole battlefield so the air reads as on-fire.
export function makeDrift(scene,random){
 const rr=(a,b)=>a+(b-a)*random();
 const N=900,p=new Float32Array(N*3),seed=new Float32Array(N*3);
 for(let i=0;i<N;i++){p[i*3]=rr(-24,24);p[i*3+1]=rr(0,12);p[i*3+2]=rr(-22,16);seed[i*3]=random();seed[i*3+1]=random();seed[i*3+2]=random();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('seed',new T.BufferAttribute(seed,3));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`
 attribute vec3 seed;uniform float time;varying float v;
 void main(){
  vec3 p=position;float s=seed.x,sp=.25+seed.y*.5;
  float t=fract(time*sp*.06+s);
  p.x+=t*22.-11.+sin(time*.7+s*40.)*1.4;p.y=mod(p.y+t*9.,13.);p.z+=t*7.-3.5+cos(time*.5+s*31.)*1.2;
  v=seed.z;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp((v>.82?2.2:1.0)*(1.-.55*t)*200./max(1.,-mv.z),.7,9.);
 }`,fragmentShader:`
 varying float v;void main(){vec2 uv=gl_PointCoord*2.-1.;float d=dot(uv,uv);if(d>1.)discard;
  vec3 c=v>.82?mix(vec3(1.,.58,.14),vec3(.9,.28,.04),v):vec3(.26,.24,.21);
  float a=(1.-d)*(v>.82?.9:.22);gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Points(g,m);mesh.frustumCulled=false;scene.add(mesh);
 return {update(t){m.uniforms.time.value=t;}};
}
