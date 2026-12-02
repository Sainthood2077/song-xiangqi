import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeTent} from './camp.js';

export const unitInfo={
 p:{name:'枪盾步阵',formation:'三十六人步阵 · 十二盾兵 / 二十四枪手',count:36,action:'列盾 · 进枪',description:'六列军阵，前排列盾，后排进枪。全队随军令浮起调遣，落地重新列阵。'},
 h:{name:'披甲骑阵',formation:'十二骑锋阵 · 四列重装骑手',count:12,action:'策马 · 冲阵',description:'十二骑与披甲战马成队突进，鞍具、缰绳与马甲随冲锋起伏。'},
 r:{name:'战车卫队',formation:'双车战队 · 二御手 / 十二名护车步兵',count:14,action:'驱车 · 破阵',description:'双轮战车与随车亲兵协同推进；这是象棋兵种的艺术转译。'},
 c:{name:'牵引砲营',formation:'双砲阵地 · 十二名操作兵',count:12,action:'张臂 · 发石',description:'操作兵随两架木构投石机布阵，抛射石弹后进占目标。'},
 e:{name:'象阵仪卫',formation:'双象护阵 · 四名持盾卫士',count:4,action:'重步 · 撼阵',description:'象纹战兽与仪卫构成厚重阵形；不作为宋军真实编制复原。'},
 a:{name:'参军卫帐',formation:'小军帐 · 八名持戟亲卫',count:8,action:'护帐 · 合击',description:'小军帐与八名卫士拱卫中军。帐内设舆图案，帐外列戟守望。'},
 k:{name:'中军帅帐',formation:'中军主将 · 八名亲卫 / 双旌旗',count:9,action:'传令 · 护军',description:'主将在敞开的军帐内执掌舆图，灯笼、军旗与亲卫环绕，后营运送粮草。'}
};
const materials=new Map();
function fabric(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#c8c3b4';x.fillRect(0,0,128,128);
 for(let i=0;i<128;i+=2){x.fillStyle=i%4?'#aaa698':'#dad5c6';x.globalAlpha=.25;x.fillRect(i,0,1,128);x.fillRect(0,i,128,1);}x.globalAlpha=1;
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t;
}
let weave;
function mat(name,color,metalness=0,roughness=.6){
 if(!materials.has(name))materials.set(name,new T.MeshStandardMaterial({color,metalness,roughness,map:metalness===0?(weave??=fabric()):null}));return materials.get(name);
}
function palette(side){return{
 coat:mat(side,side==='red'?0x772c22:0x24494a),trim:mat('gold',0xb1955d,.72,.34),steel:mat('steel',0x515b5b,.8,.35),edge:mat('edge',0x96a19a,.85,.29),
 dark:mat('leather',0x282820,0,.82),wood:mat('wood',0x5f412b,0,.82),skin:mat('skin',0xb28b65,0,.79),cloth:mat('linen',0xbdb49b),horse:mat('horse',0x47382c),ivory:mat('ivory',0xc6bea5),eye:mat('eye',0x0b1111,.1,.35)
 };}
const geo={box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,20,14),detailSphere:new T.SphereGeometry(1,8,6),cylinder:new T.CylinderGeometry(1,1,1,16),cone:new T.ConeGeometry(1,1,16)};
const sharedGeometry=new Set(Object.values(geo));
function mesh(g,geometry,material,x=0,y=0,z=0,sx=1,sy=1,sz=1,detail=false){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.userData.detail=detail;g.add(m);return m;
}
const box=(g,m,x,y,z,a,b,c,d=false)=>mesh(g,geo.box,m,x,y,z,a,b,c,d);
const oval=(g,m,x,y,z,a,b,c,d=false)=>mesh(g,d?geo.detailSphere:geo.sphere,m,x,y,z,a,b,c,d);
function rod(g,m,a,b,r=.015,detail=false){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),p=A.clone().add(B).multiplyScalar(.5);const o=mesh(g,geo.cylinder,m,...p.toArray(),r,v.length(),r,detail);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
function curve(g,m,points,r=.01){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),18,r,6,false),m);}
function lathe(g,m,profile,x,y,z,segments=28){const o=mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments),m,x,y,z);return o;}
function pivot(g,name,x,y,z){const o=new T.Group();o.name=name;o.position.set(x,y,z);g.add(o);return o;}
function plates(g,p,x,y,z,cols,rows,width=.28,height=.3,curveDepth=.03){
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const u=(col+.5)/cols-.5,v=row/rows,px=x+u*width,pz=z-curveDepth*(u*2)**2;
  const scale=box(g,row%2?p.steel:p.edge,px,y-v*height,pz,width/cols*.87,height/rows*1.16,.014,true);scale.rotation.x=-.12;
  oval(g,p.trim,px,y-v*height+.008,pz+.01,.006,.006,.004,true);
 }
}
function shield(g,p){
 const s=new T.Shape();s.moveTo(-.15,.2);s.quadraticCurveTo(0,.26,.15,.2);s.lineTo(.14,-.13);s.lineTo(0,-.23);s.lineTo(-.14,-.13);s.closePath();
 const o=mesh(g,new T.ExtrudeGeometry(s,{depth:.025,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,steps:1}),p.coat,0,-.19,.13);
 box(g,p.trim,0,-.18,.165,.025,.39,.012);box(g,p.trim,0,-.14,.167,.265,.025,.012);
 oval(g,p.steel,0,-.14,.18,.055,.055,.025);
 for(const x of [-.115,.115])for(const y of [-.28,-.08])oval(g,p.trim,x,y,.168,.009,.009,.005,true);
 return o;
}
function spear(g,p,heavy=false){
 rod(g,p.wood,[0,-.48,.07],[0,1.05,.14],.016);
 const head=mesh(g,new T.ConeGeometry(.048,.23,4),p.edge,0,1.16,.145);head.scale.z=.33;
 box(g,p.trim,0,1.02,.14,.04,.05,.04);
 if(heavy){const blade=box(g,p.edge,.065,.99,.14,.13,.15,.016);blade.rotation.z=-.4;}
 for(let i=0;i<4;i++)box(g,p.coat,.02,.91-i*.035,.14,.065-i*.008,.018,.018,true);
}
function soldier(side,role='spear'){
 const p=palette(side),root=new T.Group();
 const torso=pivot(root,'torso',0,.60,0);
 lathe(torso,p.coat,[[.135,-.22],[.15,-.08],[.12,.01],[.17,.23],[.13,.30],[.07,.32]],0,0,0).scale.z=.62;
 oval(torso,p.steel,0,.13,0,.16,.20,.10);plates(torso,p,0,.25,.095,6,6,.28,.28);
 for(const sign of [-1,1]){const skirt=pivot(torso,'skirt'+sign,sign*.08,-.04,0);skirt.rotation.z=sign*.10;plates(skirt,p,0,0,.09,3,4,.14,.20);}
 box(torso,p.dark,0,-.04,0,.31,.045,.21);box(torso,p.trim,0,-.04,.113,.052,.038,.015);
 for(let i=0;i<5;i++)box(torso,p.trim,-.12+i*.06,-.035,.107,.012,.015,.012,true);
 // Anatomical face, jaw, brows, eyes and nose beneath the brim.
 const head=pivot(torso,'head',0,.39,0);
 oval(head,p.skin,0,0,.01,.081,.112,.079);oval(head,p.skin,0,-.063,.035,.06,.047,.056);
 for(const sign of [-1,1]){oval(head,p.skin,sign*.08,0,.005,.018,.038,.023);oval(head,p.eye,sign*.032,.016,.08,.012,.006,.007,true);box(head,p.dark,sign*.032,.037,.079,.033,.007,.007,true);}
 oval(head,p.skin,0,-.004,.088,.016,.031,.023,true);box(head,p.dark,0,-.05,.086,.037,.005,.005,true);
 lathe(head,p.steel,[[.105,0],[.108,.025],[.093,.067],[.065,.105],[.018,.125],[0,.13]],0,.045,0);
 mesh(head,new T.TorusGeometry(.105,.008,6,32),p.trim,0,.052,0).rotation.x=Math.PI/2;
 box(head,p.trim,0,.105,.065,.013,.15,.012);
 for(const sign of [-1,1]){box(head,p.steel,sign*.076,-.04,0,.026,.14,.085);plates(head,p,sign*.073,-.01,.049,1,4,.025,.11);}
 for(let j=0;j<4;j++)box(head,p.steel,0,-.025-j*.025,-.066,.16,.031,.025,true);
 if(role==='commander'){curve(head,p.coat,[[0,.15,0],[0,.25,-.04],[0,.30,-.13],[0,.25,-.2]],.022);curve(torso,p.dark,[[-.04,.34,.10],[0,.25,.14],[.04,.34,.10]],.013);}
 // Rigid armour follows articulated hips and shoulders.
 for(const sign of [-1,1]){
  const leg=pivot(root,sign<0?'leftLeg':'rightLeg',sign*.085,.48,0);
  oval(leg,p.dark,0,-.105,0,.068,.15,.065);oval(leg,p.steel,0,-.22,.018,.071,.055,.065);
  rod(leg,p.dark,[0,-.21,0],[0,-.39,.012],.052);box(leg,p.steel,0,-.32,.052,.07,.17,.02);
  oval(leg,p.dark,0,-.435,.037,.067,.046,.11);box(leg,p.dark,0,-.469,.034,.12,.018,.18);
  for(let j=0;j<3;j++)box(leg,p.trim,0,-.27-j*.05,.064,.075,.008,.009,true);
  const arm=pivot(torso,sign<0?'leftArm':'rightArm',sign*.19,.22,0);arm.rotation.z=sign*.10;
  oval(arm,p.steel,0,-.012,0,.095,.067,.095);plates(arm,p,0,0,.083,3,3,.14,.11);
  rod(arm,p.coat,[0,-.04,0],[0,-.19,.01],.052);oval(arm,p.steel,0,-.2,.01,.057,.047,.058);
  rod(arm,p.steel,[0,-.2,.015],[0,-.34,.055],.041);oval(arm,p.skin,0,-.36,.06,.041,.055,.04);
  for(let j=0;j<4;j++)rod(arm,p.skin,[-.024+j*.016,-.375,.079],[-.024+j*.016,-.408,.076],.006,true);
  if(sign===1){if(role==='engineer'){rod(arm,p.wood,[0,-.55,.08],[0,.25,.08],.022);box(arm,p.steel,0,.28,.08,.16,.10,.09);}else if(role==='shield'||role==='commander'){box(arm,p.trim,0,-.28,.13,.12,.025,.03);const blade=box(arm,p.edge,0,-.03,.13,.035,.48,.012);blade.rotation.z=-.10;}else spear(arm,p,role==='guard');}
  if(sign===-1&&(role==='shield'||role==='guard'||role==='commander'))shield(arm,p);
 }
 if(role==='commander'){
  const cloth=new T.PlaneGeometry(.40,.64,8,10);const a=cloth.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*45)*.024+(a.getY(i)<0?.07:0));cloth.computeVertexNormals();
  const cape=mesh(torso,cloth,new T.MeshStandardMaterial({color:p.coat.color,side:T.DoubleSide,roughness:.86,map:weave}),0,.02,-.145);cape.rotation.x=.15;
 }
 return root;
}
function horse(side){
 const p=palette(side),g=new T.Group();
 oval(g,p.horse,0,.72,0,.25,.29,.57);oval(g,p.horse,0,.78,-.38,.255,.29,.27);oval(g,p.horse,0,.78,.38,.25,.32,.28);
 const neck=oval(g,p.horse,0,1.12,.48,.15,.44,.22);neck.rotation.x=.43;
 const skull=oval(g,p.horse,0,1.45,.64,.125,.18,.19);skull.rotation.x=-.3;
 oval(g,p.horse,0,1.35,.80,.105,.11,.17);
 for(const sign of [-1,1]){const ear=mesh(g,geo.cone,p.horse,sign*.08,1.66,.60,.04,.20,.045);ear.rotation.x=-.2;oval(g,p.eye,sign*.115,1.46,.69,.014,.016,.015,true);oval(g,p.dark,sign*.07,1.35,.94,.02,.012,.008,true);}
 for(let j=0;j<9;j++)oval(g,p.dark,0,1.14+j*.05,.40+j*.025,.035,.08,.045,true);
 for(const x of [-.17,.17])for(const z of [-.38,.38]){
  const name=`leg${x<0?'L':'R'}${z<0?'B':'F'}`,leg=pivot(g,name,x,.73,z);
  rod(leg,p.horse,[0,0,0],[0,-.3,-.045],.073);oval(leg,p.horse,0,-.31,-.04,.071,.063,.07);
  rod(leg,p.horse,[0,-.33,-.04],[0,-.62,.02],.038);oval(leg,p.dark,0,-.67,.045,.069,.05,.085);
 }
 curve(g,p.dark,[[0,.93,-.56],[0,.75,-.78],[.06,.39,-.84]],.055);
 box(g,p.coat,0,.99,-.04,.54,.06,.63);oval(g,p.dark,0,1.055,-.05,.20,.07,.23);
 for(const sign of [-1,1]){
  box(g,p.trim,sign*.26,.91,0,.025,.16,.52);curve(g,p.dark,[[sign*.10,1.40,.84],[sign*.17,1.20,.35],[sign*.10,1.35,-.03]],.009);
  for(let row=0;row<4;row++)for(let col=0;col<8;col++)box(g,row%2?p.steel:p.edge,sign*(.245+row*.005),.88-row*.075,-.35+col*.09,.018,.09,.077,true);
  curve(g,p.trim,[[sign*.22,.99,-.19],[sign*.30,.70,-.12],[sign*.26,.62,.03]],.012);
 }
 plates(g,p,0,1.41,.82,4,4,.19,.23);
 const rider=soldier(side,'spear');rider.name='rider';rider.scale.setScalar(.76);rider.position.set(0,1.00,-.1);g.add(rider);
 rider.getObjectByName('leftLeg').rotation.z=-.32;rider.getObjectByName('rightLeg').rotation.z=.32;
 return g;
}
function wheel(g,p,x,z,r=.34){
 const tire=mesh(g,new T.TorusGeometry(r,.035,8,40),p.steel,x,.39,z);tire.rotation.y=Math.PI/2;
 for(let j=0;j<12;j++){const a=j*Math.PI/6;rod(g,p.wood,[x,.39,z],[x,.39+Math.cos(a)*r,z+Math.sin(a)*r],.018);}
 const hub=mesh(g,geo.cylinder,p.trim,x,.39,z,.08,.12,.08);hub.rotation.z=Math.PI/2;
}
function chariot(side){
 const p=palette(side),g=new T.Group();box(g,p.wood,0,.40,0,.8,.13,.9);
 for(let j=0;j<7;j++)box(g,p.wood,-.36+j*.12,.49,0,.095,.035,.85);
 for(const x of [-.49,.49]){wheel(g,p,x,0);rod(g,p.wood,[x*.7,.48,.3],[x*.7,.26,1.05],.035);}
 box(g,p.coat,0,.73,-.36,.83,.47,.065);box(g,p.trim,0,.97,-.36,.87,.045,.09);
 for(const x of [-.39,.39])box(g,p.coat,x,.69,0,.065,.39,.74);
 for(let j=0;j<7;j++)oval(g,p.trim,-.3+j*.1,.84,-.402,.016,.016,.008,true);
 const driver=soldier(side,'guard');driver.scale.setScalar(.8);driver.position.y=.49;driver.name='driver';g.add(driver);
 return g;
}
function cannon(side){
 const p=palette(side),g=new T.Group();
 for(const x of [-.43,.43]){box(g,p.wood,x,.11,0,.12,.20,1.35);rod(g,p.wood,[x,.18,-.53],[x,1.18,0],.066);rod(g,p.wood,[x,.18,.53],[x,1.18,0],.066);}
 for(const z of [-.55,.55])box(g,p.wood,0,.18,z,1.0,.1,.1);
 rod(g,p.steel,[-.58,1.14,0],[.58,1.14,0],.065);
 const arm=pivot(g,'throwArm',0,1.15,0);rod(arm,p.wood,[0,-.24,.56],[0,.46,-.95],.065);
 for(const z of [-.8,-.4,0,.4])box(arm,p.steel,0,.1-z*.46,z,.15,.035,.07);
 oval(arm,p.dark,0,.46,-.96,.15,.08,.14);oval(arm,p.steel,0,.53,-.96,.12,.12,.12);
 for(const x of [-.15,0,.15])curve(g,p.cloth,[[0,.9,.5],[x,.4,.85],[x,.14,1.1]],.011);
 for(const x of [-.43,.43])for(const z of [-.5,.5])box(g,p.steel,x,.19,z,.14,.07,.14);
 return g;
}
function elephant(side){
 const p=palette(side),g=new T.Group(),hide=mat('elephant',0x69716a,0,.91);
 oval(g,hide,0,.8,0,.43,.48,.67);oval(g,hide,0,1.05,.58,.32,.34,.32);
 for(const x of [-.29,.29])for(const z of [-.42,.38]){const leg=pivot(g,`leg${x<0?'L':'R'}${z<0?'B':'F'}`,x,.75,z);oval(leg,hide,0,-.35,0,.13,.43,.14);for(let j=0;j<3;j++)oval(leg,p.ivory,(j-1)*.05,-.715,.10,.025,.026,.015,true);}
 for(const sign of [-1,1]){oval(g,hide,sign*.3,1.07,.48,.19,.30,.065);oval(g,p.eye,sign*.24,1.13,.79,.015,.012,.015,true);curve(g,p.ivory,[[sign*.19,.94,.81],[sign*.21,.84,1.04],[sign*.24,.92,1.19]],.035);}
 curve(g,hide,[[0,1,.85],[0,.7,1.02],[0,.38,1.04],[0,.28,1.19]],.09);
 box(g,p.coat,0,1.20,-.07,.90,.10,.89);box(g,p.trim,0,1.29,-.08,.55,.08,.55);
 for(const sign of [-1,1])for(let j=0;j<7;j++)box(g,p.trim,sign*.43,1.14,-.43+j*.12,.025,.21,.035,true);
 return g;
}
// Identical armour/body parts across roles and sides share one GPU geometry.
const bakedGeometry=new Map();
function reuseGeometry(geometry){
 const arrays=[geometry.index.array,...Object.keys(geometry.attributes).sort().map(key=>geometry.attributes[key].array)];
 const buffers=arrays.map(array=>new Uint8Array(array.buffer,array.byteOffset,array.byteLength));let hash=2166136261;
 for(const bytes of buffers)for(const byte of bytes)hash=Math.imul(hash^byte,16777619);
 const key=buffers.map(bytes=>bytes.length).join(':')+':'+(hash>>>0),candidates=bakedGeometry.get(key)||[];
 for(const candidate of candidates){
  if(buffers.every((bytes,i)=>bytes.every((value,j)=>value===candidate.buffers[i][j]))){geometry.dispose();return candidate.geometry;}
 }
 candidates.push({geometry,buffers});bakedGeometry.set(key,candidates);sharedGeometry.add(geometry);return geometry;
}
// Merge static components around articulation pivots, retaining detail as a separate LOD batch.
function bake(group){
 for(const child of [...group.children])if(child.isGroup){
  bake(child);
  if(child.name==='head'||child.name.startsWith('skirt')){
   child.updateMatrix();
   for(const object of [...child.children]){object.applyMatrix4(child.matrix);group.add(object);}
   group.remove(child);
  }
 }
 const source=group.children.filter(c=>c.isMesh),batches=new Map();
 for(const object of source){object.updateMatrix();const key=object.material.uuid+!!object.userData.detail;
  if(!batches.has(key))batches.set(key,{material:object.material,detail:!!object.userData.detail,geometries:[]});
  const geometry=object.geometry.clone().applyMatrix4(object.matrix);
  // Extruded shields are non-indexed; the other primitives are indexed.
  if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
  batches.get(key).geometries.push(geometry);group.remove(object);
  if(!sharedGeometry.has(object.geometry))object.geometry.dispose();
 }
 for(const {material,detail,geometries} of batches.values()){
  const mesh=new T.Mesh(reuseGeometry(mergeGeometries(geometries)),material);mesh.userData.detail=detail;group.add(mesh);geometries.forEach(g=>g.dispose());
 }
 return group;
}
const prototypes=new Map();
function actor(type,side){const key=type+side;if(!prototypes.has(key))prototypes.set(key,bake(type==='horse'?horse(side):type==='chariot'?chariot(side):type==='cannon'?cannon(side):type==='elephant'?elephant(side):soldier(side,type)));return prototypes.get(key).clone(true);}
const flags=new Map();
function banner(side,kind){
 const key=side+kind;if(!flags.has(key)){
  const p=palette(side),g=new T.Group();rod(g,p.wood,[0,0,0],[0,2.2,0],.025);mesh(g,geo.cone,p.trim,0,2.25,0,.05,.15,.05);
  const c=document.createElement('canvas');c.width=256;c.height=384;const x=c.getContext('2d');x.fillStyle=side==='red'?'#65251d':'#173f40';x.fillRect(0,0,256,384);
  x.strokeStyle='#bca16a';x.lineWidth=13;x.strokeRect(12,12,232,360);x.font='bold 150px SimSun,serif';x.textAlign='center';x.fillStyle='#e4d3a6';
  x.fillText(({p:side==='red'?'兵':'卒',h:'马',r:'车',c:'砲',e:side==='red'?'相':'象',a:side==='red'?'仕':'士',k:side==='red'?'帅':'将'})[kind],128,236);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const shape=new T.PlaneGeometry(.45,.72,8,12),a=shape.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*18+a.getY(i)*8)*.04);shape.computeVertexNormals();
  const flag=mesh(g,shape,new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.85}),.24,1.74,0);flag.name='flag';flags.set(key,bake(g));
 }
 return flags.get(key).clone(true);
}
const camps=new Map();
export function makePiece({kind,side}){
 const root=new T.Group();root.userData.kind=kind;root.userData.side=side;const members=[];
 function add(type,x,z,scale=1){
  const member=actor(type,side);member.position.set(x,0,z);member.scale.setScalar(scale);member.userData.home=member.position.clone();member.userData.type=type;member.userData.order=members.length;
  root.add(member);members.push(member);return member;
 }
 if(kind==='p')for(let row=0;row<6;row++)for(let col=0;col<6;col++)add(row>=4?'shield':'spear',(col-2.5)*.54+(row%2)*.025,(row-2.5)*.54,.64);
 if(kind==='h')for(let row=0;row<3;row++)for(let col=0;col<4;col++)add('horse',(col-1.5)*.82,(row-1)*1.01,.61);
 if(kind==='a'||kind==='k'){
  const key=kind+side;if(!camps.has(key))camps.set(key,bake(makeTent(side,kind==='k')));
  const camp=camps.get(key).clone(true);camp.position.z=-.25;root.add(camp);root.userData.camp=camp;root.userData.campHeight=camp.scale.y;
  const flank=kind==='k'?1.55:1.18;
  for(const x of [-flank,flank])for(const z of [-1.04,-.34,.36,1.06])add('guard',x,z,.66);
  if(kind==='k')add('commander',0,-.64,.81);
 }
 if(kind==='r'){add('chariot',-.65,-.12,.85);add('chariot',.65,-.12,.85);for(const x of [-1.45,1.45])for(let row=0;row<6;row++)add('spear',x,(row-2.5)*.48,.62);}
 if(kind==='c'){for(const x of [-.67,.67])add('cannon',x,-.1,.83);for(const x of [-1.4,1.4])for(let row=0;row<6;row++)add('engineer',x,(row-2.5)*.48,.61);}
 if(kind==='e'){for(const x of [-.65,.65])add('elephant',x,0,.78);for(const x of [-1.05,1.05])for(const z of [-.9,.9])add('shield',x,z,.68);}
 const standard=banner(side,kind);standard.position.set(kind==='k'?-1.15:0,0,kind==='k'?1.35:-1.62);standard.scale.setScalar(1.13);root.add(standard);
 if(kind==='k'){const extra=banner(side,kind);extra.position.set(1.15,0,1.35);extra.scale.setScalar(1.13);root.add(extra);}
 root.scale.setScalar(1.12);root.rotation.y=side==='red'?Math.PI:0;root.userData.members=members;
 root.userData.defaultYaw=root.rotation.y;
 return root;
}
const rigs=new WeakMap();
function rigFor(actor){
 if(!rigs.has(actor)){
  const limb=name=>actor.getObjectByName(name);
  rigs.set(actor,{legs:[limb('leftLeg'),limb('rightLeg')],arms:[limb('leftArm'),limb('rightArm')],animalLegs:['legLB','legLF','legRB','legRF'].map(limb),throwArm:limb('throwArm')});
 }
 return rigs.get(actor);
}
export function poseArmy(root,time,{march=0,attack=0,defend=0,defeat=0}={}){
 if(root.userData.camp){root.userData.camp.rotation.z=defeat*.14;root.userData.camp.scale.y=root.userData.campHeight*(1-defeat*.35);}
 for(const actor of root.userData.members){
  const n=actor.userData.order,phase=time*11+n*.85,home=actor.userData.home,rig=rigFor(actor);
  actor.position.copy(home);actor.rotation.set(0,0,0);
  const fall=T.MathUtils.clamp((defeat-n/Math.max(1,root.userData.members.length-1)*.32)*1.7,0,1);
  if(fall){actor.rotation.z=(n%2?1:-1)*fall*1.35;actor.rotation.x=-fall*.35;actor.position.y=-fall*.18;actor.position.x+=(n%2?1:-1)*fall*.25;}
  const alive=1-fall,walking=march*alive,striking=attack*alive,guarding=defend*alive,type=actor.userData.type;
  // Idle sway keeps formations alive even when standing still.
  const idle=Math.sin(time*2.1+n*.9)*.012*alive;
  actor.position.y+=idle*.4+Math.abs(Math.sin(phase))*.045*walking;
  actor.position.z+=Math.sin(phase*.8)*.14*striking-guarding*.09;
   actor.rotation.x+=striking*.10+idle*.5;actor.rotation.z+=Math.sin(time*1.6+n)*idle*.6;
  for(let i=0;i<2;i++){
   const sign=i===0?-1:1,leg=rig.legs[i],arm=rig.arms[i];
   // Riders and charioteers keep their seated/standing pose while their mount moves.
   if(leg)leg.rotation.x=(type==='horse'||type==='chariot')?0:Math.sin(phase)*.40*walking*sign;
   const thrust=type==='spear'||type==='guard'||type==='horse';
   if(arm)arm.rotation.x=i===0?(-.8*guarding+Math.sin(phase)*.25*walking):((thrust?1.16:-.75)+Math.sin(phase)*.20)*striking+Math.sin(phase)*.25*walking;
  }
  if(type==='horse'||type==='elephant')rig.animalLegs.forEach((leg,i)=>{leg.rotation.x=Math.sin(phase+(i===0||i===3?Math.PI:0))*(type==='horse'?.55:.18)*Math.max(walking,striking);});
  if(rig.throwArm)rig.throwArm.rotation.x=-striking*1.2;
 }
}
// A scene-wide instance pool turns hundreds of articulated figures into shared draw batches.
export class ArmyBatches{
 constructor(scene){this.scene=scene;this.batches=[];this.roots=[];this.nearRoots=new Set();}
 rebuild(roots){
  for(const batch of this.batches){this.scene.remove(batch.mesh);batch.mesh.dispose();}
  this.roots=[...roots];const map=new Map();
  for(const root of this.roots)root.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+o.material.uuid;
   if(!map.has(key))map.set(key,{geometry:o.geometry,material:o.material,detail:!!o.userData.detail,items:[]});map.get(key).items.push({object:o,root});
  });
  this.batches=[];
  for(const b of map.values()){
   const mesh=new T.InstancedMesh(b.geometry,b.material,b.items.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;this.scene.add(mesh);this.batches.push({...b,mesh});
  }
 }
 update(camera){
  this.nearRoots.clear();
  for(const root of this.roots){root.updateMatrixWorld(true);if(camera.position.distanceToSquared(root.position)<24*24)this.nearRoots.add(root);}
  for(const b of this.batches){let count=0;for(const {object,root} of b.items){if(b.detail&&!this.nearRoots.has(root))continue;b.mesh.setMatrixAt(count++,object.matrixWorld);}b.mesh.count=count;b.mesh.instanceMatrix.needsUpdate=true;}
 }
 stats(){return{formations:this.roots.length,members:this.roots.reduce((n,r)=>n+r.userData.members.length,0),batches:this.batches.length,triangles:this.batches.reduce((n,b)=>n+(b.geometry.index?.count||b.geometry.attributes.position.count)/3*b.mesh.count,0)};}
}
