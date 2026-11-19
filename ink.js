import * as T from 'three';
import {Airflow} from './vendor/ink-studio/airflow.js';

// Ink Studio's 16-float covariance splats, projected into the Three.js depth buffer.
// Opaque stochastic coverage avoids a separate canvas and depth-sorting artefacts.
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
 const centers=new Float32Array(count*3),a=new Float32Array(count*3),b=new Float32Array(count*3),colors=new Float32Array(count*3),motion=new Float32Array(count*2);
 const c=new T.Color();let n=0;
 for(const p of placements){const data=assets[p.kind],cs=Math.cos(p.yaw||0),sn=Math.sin(p.yaw||0),s=p.scale||1;
  const rotation=new T.Matrix3().set(cs,0,sn,0,1,0,-sn,0,cs),rt=rotation.clone().transpose();
  for(let i=0;i<data.length;i+=16,n++){
   centers.set([p.x+s*(data[i]*cs+data[i+2]*sn),p.y+s*data[i+1],p.z+s*(-data[i]*sn+data[i+2]*cs)],n*3);
   const covariance=new T.Matrix3().set(data[i+4],data[i+5],data[i+6],data[i+5],data[i+8],data[i+9],data[i+6],data[i+9],data[i+10]);
   covariance.premultiply(rotation).multiply(rt).multiplyScalar(s*s);const e=covariance.elements;
   a.set([e[0],e[3],e[6]],n*3);b.set([e[4],e[7],e[8]],n*3);
   const rgb=data[i+7];c.setRGB((rgb%256)/255,(Math.floor(rgb/256)%256)/255,Math.floor(rgb/65536)/255,T.SRGBColorSpace);colors.set(c.toArray(),n*3);
   motion.set([data[i+1]*s,p.kind==='oak'||p.kind==='willow'||p.kind==='shrub'?1:0],n*2);
  }
 }
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 for(const [name,array,size] of [['center',centers,3],['covA',a,3],['covB',b,3],['splatColor',colors,3],['motion',motion,2]])g.setAttribute(name,new T.InstancedBufferAttribute(array,size));g.instanceCount=count;
 const material=new T.ShaderMaterial({uniforms:{viewport:{value:new T.Vector2(1600,1000)},time:{value:0},fogTint:{value:new T.Color(0x9b9d8d)}},vertexShader:`
 attribute vec3 center,covA,covB,splatColor;attribute vec2 motion;
 uniform vec2 viewport;uniform float time;varying vec2 local;varying vec3 pigment;varying float depth;
 ${Airflow.glsl}
 void main(){
  vec3 p=center;p.x+=airflowBend(time,center.x*.3,1.1,.025*motion.x*motion.y);p.z+=sin(time+center.z)*.008*motion.x*motion.y;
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
  gl_Position=clip;local=position.xy*2.5;pigment=splatColor;depth=z;
 }`,fragmentShader:`
 uniform vec3 fogTint;varying vec2 local;varying vec3 pigment;varying float depth;
 void main(){float radius=dot(local,local);if(radius>6.25)discard;
  float coverage=min(1.,2.2*exp(-radius*.5));
  vec2 pixel=floor(gl_FragCoord.xy);float threshold=fract(dot(mod(pixel,vec2(4.)),vec2(.75487766,.56984029)));
  if(coverage<threshold)discard;
  vec3 color=mix(pigment*.60,fogTint,1.-exp(-.000018*depth*depth));gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;parent.add(mesh);
 return {count,update(time,renderer){material.uniforms.time.value=time;renderer.getDrawingBufferSize(material.uniforms.viewport.value);}};
}
