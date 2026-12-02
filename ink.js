import * as T from 'three';
import {Airflow} from './vendor/ink-studio/airflow.js';

// Ink Studio's 16-float covariance splats, projected into the Three.js depth buffer.
// Opaque stochastic coverage avoids a separate canvas and depth-sorting artefacts.
const WIND_KINDS=new Set(['oak','willow','shrub','bamboo','pine','maple','reed','brush']);

export async function loadInk(){
 const response=await fetch(new URL('./assets/ink-manifest.json',import.meta.url));
 if(!response.ok)throw Error('Ink manifest could not be loaded');
 const manifest=await response.json(),assets={};
 await Promise.all(Object.entries(manifest.assets).map(async([name,asset])=>{
  const r=await fetch(new URL('./assets/'+asset.file,import.meta.url));if(!r.ok)throw Error('Ink asset: '+name);
  const data=new Float32Array(await r.arrayBuffer());if(data.length!==asset.count*16)throw Error('Invalid Ink splat data');assets[name]=data;
 }));
 return assets;
}

export function makeInkLandscape(parent,assets,placements){
 const count=placements.reduce((n,p)=>n+assets[p.kind].length/16,0);
 const centers=new Float32Array(count*3),a=new Float32Array(count*3),b=new Float32Array(count*3),colors=new Float32Array(count*3),motion=new Float32Array(count*3);
 const c=new T.Color();let n=0;
 for(const p of placements){const data=assets[p.kind],cs=Math.cos(p.yaw||0),sn=Math.sin(p.yaw||0),s=p.scale||1;
  const rotation=new T.Matrix3().set(cs,0,sn,0,1,0,-sn,0,cs),rt=rotation.clone().transpose();
  const sways=WIND_KINDS.has(p.kind)?1:0,bobs=p.kind==='lotus'?1:0;
  for(let i=0;i<data.length;i+=16,n++){
   centers.set([p.x+s*(data[i]*cs+data[i+2]*sn),p.y+s*data[i+1],p.z+s*(-data[i]*sn+data[i+2]*cs)],n*3);
   const covariance=new T.Matrix3().set(data[i+4],data[i+5],data[i+6],data[i+5],data[i+8],data[i+9],data[i+6],data[i+9],data[i+10]);
   covariance.premultiply(rotation).multiply(rt).multiplyScalar(s*s);const e=covariance.elements;
   a.set([e[0],e[3],e[6]],n*3);b.set([e[4],e[7],e[8]],n*3);
   const rgb=data[i+7];c.setRGB((rgb%256)/255,(Math.floor(rgb/256)%256)/255,Math.floor(rgb/65536)/255,T.SRGBColorSpace);colors.set(c.toArray(),n*3);
   const emissive=(Math.round(data[i+11])&32)?2:0;
   motion.set([data[i+1]*s,sways,bobs+emissive],n*3);
  }
 }
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 for(const [name,array,size] of [['center',centers,3],['covA',a,3],['covB',b,3],['splatColor',colors,3],['motion',motion,3]])g.setAttribute(name,new T.InstancedBufferAttribute(array,size));g.instanceCount=count;
 const material=new T.ShaderMaterial({uniforms:{viewport:{value:new T.Vector2(1600,1000)},time:{value:0},fogTint:{value:new T.Color(0x584f42)}},vertexShader:`
 attribute vec3 center,covA,covB,splatColor,motion;
 uniform vec2 viewport;uniform float time;varying vec2 local;varying vec3 pigment;varying float depth,emissive;
 ${Airflow.glsl}
 void main(){
  vec3 p=center;
  if(motion.y>.5){
   p.x+=airflowBend(time,center.x*.3,1.1,.025*motion.x);
   p.z+=sin(time+center.z)*.008*motion.x;
  }
  if(mod(motion.z,2.)>.5){
   p.y+=sin(time*1.4+center.x*1.7+center.z*1.3)*.014;
  }
  vec4 v=modelViewMatrix*vec4(p,1.);vec4 clip=projectionMatrix*v;
  mat3 cov=mat3(covA.x,covA.y,covA.z,covA.y,covB.x,covB.y,covA.z,covB.y,covB.z);
  mat3 m=mat3(modelViewMatrix);cov=m*cov*transpose(m);
  float z=max(.1,-v.z),fx=projectionMatrix[0][0]*viewport.x*.5,fy=projectionMatrix[1][1]*viewport.y*.5;
  vec3 jx=vec3(fx/z,0.,fx*v.x/(z*z)),jy=vec3(0.,fy/z,fy*v.y/(z*z));
  float aa=dot(jx,cov*jx)+.35,bb=dot(jx,cov*jy),dd=dot(jy,cov*jy)+.35;
  float mid=(aa+dd)*.5,r=sqrt(max(0.,(aa-dd)*(aa-dd)*.25+bb*bb));
  vec2 axis=abs(bb)>.0001?normalize(vec2(bb,mid+r-aa)):vec2(1.,0.);
  vec2 offset=axis*position.x*min(90.,2.5*sqrt(max(.2,mid+r)))+vec2(-axis.y,axis.x)*position.y*min(90.,2.5*sqrt(max(.2,mid-r)));
  clip.xy+=offset*2./viewport*clip.w;if(v.z>-.1)clip=vec4(2.,2.,2.,1.);
  gl_Position=clip;local=position.xy*2.5;pigment=splatColor;depth=z;emissive=step(1.5,motion.z);
 }`,fragmentShader:`
 uniform vec3 fogTint;uniform float time;varying vec2 local;varying vec3 pigment;varying float depth,emissive;
 void main(){float radius=dot(local,local);if(radius>6.25)discard;
  float coverage=min(1.,2.2*exp(-radius*.5));
  vec2 pixel=floor(gl_FragCoord.xy);float threshold=fract(dot(mod(pixel,vec2(4.)),vec2(.75487766,.56984029)));
  if(coverage<threshold)discard;
  vec3 base=emissive>.5?pigment*(1.05+.15*sin(time*5.+depth)):pigment*.60;
  float fog=emissive>.5?0.:1.-exp(-.000018*depth*depth);
  vec3 color=mix(base,fogTint,fog);gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;parent.add(mesh);
 return {count,update(time,viewport){material.uniforms.time.value=time;if(viewport)material.uniforms.viewport.value.copy(viewport);}};
}

// Ink Studio atmospheric splats: feathered river mist wisps (K.mist), delicate fluttering
// valley leaves/petals (K.weather.fall kind 15), and rising beacon/fire embers (kind 3).
export function makeInkAtmosphere(parent,{heightAt,riverZ,riverWidth,sources=[],fogTint=0x584f42,seed=4099}){
 let s=seed>>>0;
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),rr=(a,b)=>a+(b-a)*rand();
 const items=[],c=new T.Color();
 function push(x,y,z,rx,ry,rz,hex,kind,phase,speed,range,density,sway){
  c.setHex(hex,T.SRGBColorSpace);
  items.push({x,y,z,rx,ry,rz,r:c.r,g:c.g,b:c.b,kind,phase,speed,range,density,sway});
 }
 // 1. Soft river mist wisps hovering lightly above the meandering stream
 const mistColors=[0x8a857a,0x7a756b,0x93897a];
 for(let i=0;i<120;i++){
  const x=rr(-20,20),w=riverWidth(x),z=riverZ(x)+rr(-1.1,1.1)*w;
  const y=.03+rr(.03,.16);
  push(x,y,z,rr(.022,.05),rr(.003,.006),rr(.016,.04),mistColors[i%3],6,rr(0,6.28),rr(.35,.75),rr(.02,.05),rr(.05,.09),rr(.12,.28));
 }
 // 2. Delicate fluttering leaves & petals along the flanking groves & riverbanks (kind 15)
 const leafColors=[0x6d8446,0x959956,0xc16532,0xd7a04e,0x496d49,0xdf9297];
 for(let i=0;i<220;i++){
  const flank=i%4!==0;
  const x=flank?(i%2?1:-1)*rr(7.2,20):rr(-14,14);
  const z=flank?rr(-17,13):riverZ(x)+rr(-1.8,1.8);
  const floorY=heightAt(x,z)+.05,topY=floorY+rr(2.0,4.2);
  const col=leafColors[Math.abs(x)>9&&i%4===0?2+(i%2):i%6];
  push(x,topY,z,.00055,.00018,.00038,col,15,rand(),rr(.26,.54),topY-floorY,.85,rr(.16,.36));
 }
 // 3. Rising embers strictly around the flank fires & watch-beacons (kind 3)
 const emberColors=[0xf48b2d,0xffcf6c,0xd94b1e];
 for(const [sx,sy,sz] of sources){
  for(let i=0;i<14;i++){
   push(sx+rr(-.28,.28),sy+.12,sz+rr(-.28,.28),.00035,.00065,.00035,emberColors[i%3],3,rand(),rr(.38,.78),rr(1.2,2.8),.95,.22);
  }
 }
 const count=items.length;
 const centers=new Float32Array(count*3),covA=new Float32Array(count*3),covB=new Float32Array(count*3),colors=new Float32Array(count*3);
 const anim=new Float32Array(count*4),meta=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const it=items[i];
  centers.set([it.x,it.y,it.z],i*3);
  covA.set([it.rx,0,0],i*3);covB.set([it.ry,0,it.rz],i*3);
  colors.set([it.r,it.g,it.b],i*3);
  anim.set([it.kind,it.phase,it.speed,it.range],i*4);
  meta.set([it.density,it.sway],i*2);
 }
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 for(const [name,array,size] of [['center',centers,3],['covA',covA,3],['covB',covB,3],['splatColor',colors,3],['anim',anim,4],['meta',meta,2]])g.setAttribute(name,new T.InstancedBufferAttribute(array,size));
 g.instanceCount=count;
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{viewport:{value:new T.Vector2(1600,1000)},time:{value:0},fogTint:{value:new T.Color(fogTint)}},vertexShader:`
 attribute vec3 center,covA,covB,splatColor;attribute vec4 anim;attribute vec2 meta;
 uniform vec2 viewport;uniform float time;varying vec2 local;varying vec3 pigment;varying float depth,density,kindOut;
 ${Airflow.glsl}
 void main(){
  vec3 p=center;float kind=anim.x,ph=anim.y,sp=anim.z,rg=anim.w,sway=meta.y,dens=meta.x;
  float alphaMul=1.;
  if(kind>14.){
   float pr=fract(time*sp/max(.2,rg)+ph);
   p.y-=pr*rg;
   p.x+=sin(pr*11.+ph*40.)*sway+airflowBend(time,center.z*.4,1.1,pr*.45);
   p.z+=cos(pr*7.+ph*23.)*sway*.6;
   alphaMul=smoothstep(0.,.08,pr)*(1.-smoothstep(.88,1.,pr));
  }else if(kind>5.){
   p.x+=airflowBend(time*.25,center.z*.3,0.9,sway*3.0)-sway*1.5;
   p.y+=sin(time*sp+ph)*rg;
   p.z+=cos(time*sp*.6+ph)*rg*.5;
  }else{
   float pr=fract(time*sp/max(.2,rg)+ph);
   p.y+=pr*rg;
   p.x+=sin(pr*7.+ph*50.)*sway+airflowBend(time,ph*6.,1.2,pr*.35);
   alphaMul=(1.-pr)*smoothstep(0.,.12,pr);
  }
  vec4 v=modelViewMatrix*vec4(p,1.);vec4 clip=projectionMatrix*v;
  mat3 cov=mat3(covA.x,covA.y,covA.z,covA.y,covB.x,covB.y,covA.z,covB.y,covB.z);
  mat3 m=mat3(modelViewMatrix);cov=m*cov*transpose(m);
  float z=max(.1,-v.z),fx=projectionMatrix[0][0]*viewport.x*.5,fy=projectionMatrix[1][1]*viewport.y*.5;
  vec3 jx=vec3(fx/z,0.,fx*v.x/(z*z)),jy=vec3(0.,fy/z,fy*v.y/(z*z));
  float aa=dot(jx,cov*jx)+.2,bb=dot(jx,cov*jy),dd=dot(jy,cov*jy)+.2;
  float mid=(aa+dd)*.5,r=sqrt(max(0.,(aa-dd)*(aa-dd)*.25+bb*bb));
  vec2 axis=abs(bb)>.0001?normalize(vec2(bb,mid+r-aa)):vec2(1.,0.);
  vec2 offset=axis*position.x*min(42.,2.5*sqrt(max(.08,mid+r)))+vec2(-axis.y,axis.x)*position.y*min(42.,2.5*sqrt(max(.08,mid-r)));
  clip.xy+=offset*2./viewport*clip.w;if(v.z>-.1)clip=vec4(2.,2.,2.,1.);
  gl_Position=clip;local=position.xy*2.5;pigment=splatColor;depth=z;
  // Fade river mist cleanly when camera zooms in for close-up inspection or combat
  float mistFade=kind>5.&&kind<14.?smoothstep(24.,44.,z):1.;
  density=dens*alphaMul*mistFade;kindOut=kind;
 }`,fragmentShader:`
 uniform vec3 fogTint;varying vec2 local;varying vec3 pigment;varying float depth,density,kindOut;
 void main(){float radius=dot(local,local);if(radius>6.25||density<=.005)discard;
  float alpha=clamp(density*exp(-radius*.65),0.,1.);
  if(alpha<.015)discard;
  bool glow=kindOut<5.;
  vec3 base=glow?pigment:pigment*.88;
  float fog=glow?0.:1.-exp(-.000012*depth*depth);
  gl_FragColor=vec4(mix(base,fogTint,fog),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.renderOrder=2;parent.add(mesh);
 return {count,update(time,viewport){material.uniforms.time.value=time;if(viewport)material.uniforms.viewport.value.copy(viewport);}};
}
