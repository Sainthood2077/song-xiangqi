import * as T from 'three';
import {poseArmy,unitInfo} from './models.js';
import {height,WORLD_SCALE} from './world.js';

const clamp=T.MathUtils.clamp;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// Ease-in acceleration for charges: slow off the mark, hard arrival.
const charge=t=>t*t*t;
// Overshoot a little past the target then settle, for a weighty landing.
const settle=t=>{const s=1-Math.pow(1-t,3);return s+Math.sin(t*Math.PI)*.04;};

// Choreography is visual only. The rules engine has already resolved the move.
export class BattleDirector {
 constructor(scene,camera,controls,onCombat,onImpact){
  this.scene=scene;this.camera=camera;this.controls=controls;this.onCombat=onCombat;this.onImpact=onImpact;
  const dustMaterial=new T.MeshStandardMaterial({color:0xb8a279,transparent:true,opacity:.24,depthWrite:false,roughness:1});
  this.dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),dustMaterial,34);this.dust.visible=false;this.dust.frustumCulled=false;scene.add(this.dust);
  this.projectile=new T.Mesh(new T.IcosahedronGeometry(.20,2),new T.MeshStandardMaterial({color:0x666761,roughness:.95}));this.projectile.castShadow=true;this.projectile.visible=false;scene.add(this.projectile);
  this.sparks=new T.InstancedMesh(new T.SphereGeometry(.025,4,3),new T.MeshBasicMaterial({color:0xffd28a}),18);this.sparks.visible=false;this.sparks.frustumCulled=false;scene.add(this.sparks);
  this.dummy=new T.Object3D();this.active=null;
  this.heading=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(),2,0xe9c179,.45,.26);this.heading.visible=false;scene.add(this.heading);
  this.shake=0;
 }
 start(root,enemy,entry,from,to){
  this.finish();
  const capture=!!enemy,ranged=entry.piece.kind==='c',duration=capture?4200:Math.min(1700,850+from.distanceTo(to)*25);
  const direction=to.clone().sub(from);direction.y=0;direction.normalize();
  this.active={root,enemy,entry,from,to,direction,capture,ranged,duration,start:performance.now(),stage:'',impacted:false,camera:this.camera.position.clone(),target:this.controls.target.clone()};
  root.rotation.y=Math.atan2(direction.x,direction.z);
  if(enemy)enemy.rotation.y=root.rotation.y+Math.PI;
  this.controls.enabled=false;
  this.heading.setDirection(direction);this.heading.visible=true;
  return duration;
 }
 emit(stage,title){const a=this.active;if(a.stage===stage)return;a.stage=stage;this.onCombat?.({attacker:a.entry.piece,defender:a.entry.captured,stage,title});}
 frame(now){
  const a=this.active;if(!a)return false;
  const t=clamp((now-a.start)/a.duration,0,1),seconds=now/1000;
  const {root,enemy,from,to,direction}=a;
  this.heading.position.copy(root.position).add(new T.Vector3(0,.45,0));this.heading.setLength(Math.max(.6,Math.min(2.4,root.position.distanceTo(to))),.45,.26);
  if(!a.capture){
   root.position.copy(from).lerp(to,settle(t));
   if(a.entry.piece.kind==='h'){root.position.x+=Math.sin(t*Math.PI)*direction.z*.9;root.position.z-=Math.sin(t*Math.PI)*direction.x*.9;}
   const terrain=height(root.position.x/WORLD_SCALE,root.position.z/WORLD_SCALE)*WORLD_SCALE;
   root.position.y=Math.max(root.position.y,terrain+.08)+Math.sin(t*Math.PI)*1.0;
   poseArmy(root,seconds,{march:Math.sin(t*Math.PI)*1.25});
   if(t>=.5&&!a.impacted){a.impacted=true;this.onImpact?.(root.position,1.1);this.shake=.5;}
  }else{
   const staging=to.clone().addScaledVector(direction,-3.35);staging.y=to.y;
   const approach=charge(t/.28),enter=charge((t-.78)/.18),strike=t>.28&&t<.69?(.35+.65*Math.sin((t-.28)/.41*Math.PI)**2):0;
   const defeat=charge(clamp((t-.59)/.23,0,1));
   if(a.ranged){
    root.position.copy(from).lerp(to,enter);
    poseArmy(root,seconds,{attack:Math.sin(clamp((t-.12)/.34,0,1)*Math.PI),march:enter>0&&enter<1?1:0});
    const flight=clamp((t-.30)/.30,0,1);
    this.projectile.visible=t>=.30&&t<.60;
    this.projectile.position.copy(from).lerp(to,flight);this.projectile.position.y+=1.5+Math.sin(flight*Math.PI)*Math.min(9,3+from.distanceTo(to)*.15);
    this.projectile.rotation.x=seconds*5;
    if(t>=.60&&!a.impacted){a.impacted=true;this.onImpact?.(to,1.5);this.shake=1.1;}
   }else{
    root.position.copy(from).lerp(staging,approach).lerp(to,enter);
    poseArmy(root,seconds,{march:t<.28?1:t>.78&&t<.96?1:0,attack:strike});
    if(t>=.40&&!a.impacted){a.impacted=true;this.onImpact?.(to,1.2);this.shake=1.2;}
   }
   enemy.position.copy(to).addScaledVector(direction,defeat*.40);
   if(t<.28)root.position.y+=Math.sin(t/.28*Math.PI)*.60;
   if(t>.78&&t<.96)root.position.y+=Math.sin((t-.78)/.18*Math.PI)*.45;
   poseArmy(enemy,seconds,{defend:t>.20&&t<.68?.8:0,attack:t>.3&&t<.59?strike*.65:0,defeat});
   if(t<.28)this.emit(a.ranged?'操作兵就位 · 张臂备石':'整队趋近 · 两军对峙',unitInfo[a.entry.piece.kind].action);
   else if(t<.60)this.emit(a.ranged?'砲石越阵 · 敌军举盾':'兵锋相接 · 枪盾交击',unitInfo[a.entry.piece.kind].action);
   else if(t<.80)this.emit('敌阵溃散 · 伤兵倒地','阵势已破');
   else this.emit('胜军整队 · 进占棋位','进占');
   // A restrained cinematic view shows the attack and the defender's response.
   const middle=to.clone().addScaledVector(direction,-1.4);middle.y+=.8;
   if(a.ranged&&t<.40)middle.lerp(from.clone().add(new T.Vector3(0,.8,0)),1-smooth((t-.18)/.22));
   const side=new T.Vector3(direction.z,0,-direction.x);
   const framing=Math.max(1,.85/this.camera.aspect);
   const close=middle.clone().addScaledVector(side,7.5*framing).addScaledVector(direction,-5.7*framing);close.y+=5.6*framing;
   const blend=smooth(t/.20)*(1-smooth((t-.83)/.17));
   this.camera.position.copy(a.camera).lerp(close,blend);this.controls.target.copy(a.target).lerp(middle,blend);this.camera.lookAt(this.controls.target);
   this.effects(t,seconds,to,staging,strike,defeat,a.ranged);
  }
  // Camera shake decays fast; applied on top of whatever framing is active.
  if(this.shake>0){
   const s=this.shake;
   this.camera.position.x+=Math.sin(seconds*61)*s*.16;this.camera.position.y+=Math.cos(seconds*53)*s*.12;this.camera.position.z+=Math.sin(seconds*47)*s*.16;
   this.camera.lookAt(this.controls.target);this.shake*=.82;if(this.shake<.02)this.shake=0;
  }
  if(t===1)this.finish();
  return true;
 }
 effects(t,time,to,staging,strike,defeat,ranged){
  this.dust.visible=t>.25&&t<.96;this.sparks.visible=!ranged&&t>.30&&t<.64;
  const center=staging.clone().lerp(to,.68),energy=Math.max(strike,defeat*.9);
  for(let i=0;i<34;i++){
   const angle=i*2.399,phase=(time*.65+i*.19)%1,radius=.4+phase*2.3;
   this.dummy.position.set(center.x+Math.cos(angle)*radius,to.y+.05+phase*.8,center.z+Math.sin(angle)*radius);
   this.dummy.rotation.set(phase,angle,0);this.dummy.scale.setScalar((.11+phase*.29)*energy);this.dummy.updateMatrix();this.dust.setMatrixAt(i,this.dummy.matrix);
  }
  this.dust.instanceMatrix.needsUpdate=true;
  for(let i=0;i<18;i++){
   const phase=(time*2.1+i*.17)%1,angle=i*2.399;
   this.dummy.position.set(center.x+Math.cos(angle)*phase,center.y+.7+Math.sin(phase*Math.PI)*.65,center.z+Math.sin(angle)*phase);
   this.dummy.rotation.set(angle,0,angle);this.dummy.scale.set(.8,3*(1-phase),.8);this.dummy.updateMatrix();this.sparks.setMatrixAt(i,this.dummy.matrix);
  }
  this.sparks.instanceMatrix.needsUpdate=true;
 }
 finish(){
  const a=this.active;if(!a)return null;
   this.shake=0;
  a.root.position.copy(a.to);a.root.rotation.y=a.root.userData.defaultYaw;poseArmy(a.root,0);
  if(a.enemy){a.enemy.rotation.y=a.enemy.userData.defaultYaw;poseArmy(a.enemy,0);}
  this.camera.position.copy(a.camera);this.controls.target.copy(a.target);this.controls.enabled=true;this.controls.update();
  this.dust.visible=this.sparks.visible=this.projectile.visible=this.heading.visible=false;this.active=null;this.onCombat?.(null);
  return a.enemy;
 }
}
