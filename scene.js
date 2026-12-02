import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makePiece,poseArmy,ArmyBatches} from './models.js';
import {makeWorld,battlePosition,WORLD_SCALE} from './world.js';
import {BattleDirector} from './combat.js';
import {loadInk} from './ink.js';

// Pixelated presentation: render the 3D world into a small target, then
// upscale it with nearest-neighbour sampling so everything reads as chunky
// pixels (sprite-stack / NIUM style) while the camera stays fully 3D.
function pixelPipeline(renderer){
 const target=new T.WebGLRenderTarget(4,4,{
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  format:T.RGBAFormat,depthBuffer:true,stencilBuffer:false,
 });
 target.texture.colorSpace=T.SRGBColorSpace;
 const postScene=new T.Scene(),postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:target.texture}));
 quad.frustumCulled=false;postScene.add(quad);
 return{target,postScene,postCamera,
  resize(w,h){
   // ~3 world pixels per screen pixel; clamp so tiny windows stay legible.
   const scale=Math.max(2.2,Math.min(3.6,Math.round(devicePixelRatio*2.4)));
   target.setSize(Math.max(160,Math.floor(w/scale)),Math.max(120,Math.floor(h/scale)));
  }};
}

export async function createScene(container,onSquare,{onCombat,onInspect}={}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.setPixelRatio(1);
 const pipeline=pixelPipeline(renderer);
 // Smoky dusk battlefield: warm haze, low amber sun, cooler ground bounce.
 const haze=new T.Color(0x584f42);
 const scene=new T.Scene();scene.background=haze.clone();scene.fog=new T.FogExp2(haze.getHex(),.0045);
 const camera=new T.PerspectiveCamera(43,1,.15,600);
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','全屏三维象棋战场：方向键选择棋位，回车落子，F检阅，R归阵');container.appendChild(canvas);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.12;controls.enablePan=true;
 controls.screenSpacePanning=false;controls.minDistance=4;controls.maxDistance=300;controls.maxPolarAngle=Math.PI*.44;controls.minPolarAngle=.035;
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.035);
 scene.environment=environment.texture;scene.environmentIntensity=.26;room.dispose();pmrem.dispose();
 scene.add(new T.HemisphereLight(0xcdb48a,0x2c2a22,1.2));
 const sun=new T.DirectionalLight(0xffb163,2.1);sun.position.set(-52,26,20);sun.castShadow=true;
 sun.shadow.mapSize.set(innerWidth<700?2048:4096,innerWidth<700?2048:4096);
 Object.assign(sun.shadow.camera,{left:-55,right:55,top:58,bottom:-58,near:1,far:150});sun.shadow.normalBias=.035;sun.shadow.bias=-.00008;scene.add(sun);
 const fill=new T.DirectionalLight(0x9bbdcc,.65);fill.position.set(22,20,-35);scene.add(fill);
 const [inkAssets,groundArt]=await Promise.all([loadInk(),new T.TextureLoader().loadAsync(new URL('./assets/grass-albedo.png',import.meta.url).href)]);
 const land=new T.Group();land.scale.setScalar(WORLD_SCALE);scene.add(land);const world=makeWorld(land,inkAssets,groundArt);land.updateMatrixWorld(true);
 const rendered=new Map(),hitboxes=new Map(),batches=new ArmyBatches(scene);
 const ray=new T.Raycaster(),mouse=new T.Vector2(),hitGeometry=new T.BoxGeometry(4.4,3.0,4.4),hitMaterial=new T.MeshBasicMaterial();
 let boardState=[],selectedIndex=null,options=[],lastMove=null,cursorIndex=85,showSites=true,keyboard=false;
 let down=null,dirty=true,pending=0,lastFrame=0,viewTween=null,currentOverhead=false,discarded=null,hasSized=false,drawn=0,hoverIndex=null;
 const route=new T.Group();scene.add(route);
 const routeMaterial=new T.MeshBasicMaterial({color:0xeac57b,transparent:true,opacity:.8,depthTest:false});
 const routeGeometry=new T.ConeGeometry(.13,.44,3);routeGeometry.rotateX(Math.PI/2);
 for(let i=0;i<16;i++)route.add(new T.Mesh(routeGeometry,routeMaterial));
 function routeTo(i){
  const valid=selectedIndex!==null&&options.some(o=>o.to===i);route.visible=valid;if(!valid)return;
  const from=battlePosition(selectedIndex),to=battlePosition(i),direction=to.clone().sub(from),length=direction.length();
  const count=Math.min(16,Math.max(2,Math.floor(length/.85)));
  route.children.forEach((o,n)=>{o.visible=n<count;if(!o.visible)return;const t=(n+1)/(count+1);o.position.copy(from).lerp(to,t);o.position.y+=.45+Math.sin(t*Math.PI)*.55;o.rotation.y=Math.atan2(direction.x,direction.z);});
 }
 const director=new BattleDirector(scene,camera,controls,onCombat,(pos,strength)=>world.addRipple(pos.x,pos.z,strength));
 const homeTarget=()=>new T.Vector3(0,.5,-1.5);
 function homePosition(overhead=false){const f=Math.max(1,1.10/camera.aspect);return overhead?new T.Vector3(0,76*f,1.3):new T.Vector3(7,39,66).multiplyScalar(f);}
 function cameraTo(position,target,immediate=false){
  if(director.active)return;
  // Clear residual orbit damping before taking over the camera.
  const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;
  if(immediate||reduced){camera.position.copy(position);controls.target.copy(target);controls.update();viewTween=null;}
  else viewTween={from:camera.position.clone(),targetFrom:controls.target.clone(),to:position,target,start:performance.now()};
  dirty=true;
 }
 function home(){currentOverhead=false;cameraTo(homePosition(),homeTarget());}
 function inspect(i){
  if(director.active||!boardState[i])return;
  const point=battlePosition(i),side=boardState[i].side==='red'?-1:1;
  const factor=Math.max(1,.75/camera.aspect),eye=point.clone().add(new T.Vector3(4.5*factor,3.0*factor,side*5.0*factor));
  cameraTo(eye,point.clone().add(new T.Vector3(0,.80,0)));onInspect?.(i);
 }
 controls.addEventListener('start',()=>{viewTween=null;});controls.addEventListener('change',()=>{dirty=true;});
 function paintSites(){
  for(const site of world.sites){const i=site.userData.square,m=site.material;
   m.color.copy(site.userData.base);m.emissive.setHex(0);m.emissiveIntensity=0;m.opacity=showSites ? .025 : 0;
   const legal=options.some(o=>o.to===i);
   if(lastMove&&(i===lastMove.from||i===lastMove.to)){m.color.setHex(0xafa178);m.opacity=.12;}
   if(legal){m.color.setHex(boardState[i]?0xbd8662:0xcbbb87);m.emissive.setHex(0x85632c);m.emissiveIntensity=.20;m.opacity=.34;}
   if(selectedIndex===i||(keyboard&&cursorIndex===i)){m.color.setHex(0xe0cf9c);m.emissive.setHex(0x9b7438);m.emissiveIntensity=.30;m.opacity=.32;}
  }
  routeTo(keyboard?cursorIndex:hoverIndex);
 }
 function rebuild(){batches.rebuild([...rendered.values(),...(discarded?[discarded]:[])]);dirty=true;}
 function finishAnimation(){
  director.finish();
  if(discarded){discarded=null;rebuild();}
  dirty=true;
 }
 function draw(now){
  pending=0;if(document.hidden)return;
  if(now-lastFrame<1000/40){pending=requestAnimationFrame(draw);return;}lastFrame=now;
  if(viewTween){
   const t=Math.min(1,(now-viewTween.start)/700),ease=t*t*(3-2*t);
   camera.position.copy(viewTween.from).lerp(viewTween.to,ease);controls.target.copy(viewTween.targetFrom).lerp(viewTween.target,ease);dirty=true;
   if(t===1)viewTween=null;
  }
  if(!director.active)controls.update();
  const wasActive=!!director.active;
  if(director.frame(now))dirty=true;
  if(wasActive&&!director.active&&discarded){discarded=null;rebuild();}
  world.update(reduced?0:now/1000,new T.Vector2(pipeline.target.width,pipeline.target.height));
  if(!director.active&&selectedIndex!==null){const root=rendered.get(boardState[selectedIndex]?.id);if(root){root.position.y=battlePosition(selectedIndex).y+.30+(reduced?0:Math.sin(now*.003)*.055);dirty=true;}}
  if(dirty){batches.update(camera);renderer.shadowMap.needsUpdate=true;dirty=false;}
  renderer.setRenderTarget(pipeline.target);renderer.render(scene,camera);
  renderer.setRenderTarget(null);renderer.render(pipeline.postScene,pipeline.postCamera);drawn++;
  pending=requestAnimationFrame(draw);
 }
 function wake(){if(!pending)pending=requestAnimationFrame(draw);}
 document.addEventListener('visibilitychange',wake);
 const resize=new ResizeObserver(()=>{
  const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
   renderer.setSize(w,h,false);pipeline.resize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(!hasSized){cameraTo(homePosition(),homeTarget(),true);hasSized=true;}dirty=true;wake();
 });resize.observe(container);
 function pick(event){
  const rect=canvas.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);ray.setFromCamera(mouse,camera);
  const ground=ray.intersectObjects(world.sites,false)[0]?.object.userData.square;
  if(options.some(o=>o.to===ground))return ground;
  const army=ray.intersectObjects([...hitboxes.values()],false)[0]?.object.userData.square;return army??ground;
 }
 const pointers=new Set();
 canvas.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);down=pointers.size===1&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}:null;keyboard=false;paintSites();});
 canvas.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.moved=true;if(!down&&!director.active){hoverIndex=pick(e);routeTo(hoverIndex);}});
 canvas.addEventListener('pointerleave',()=>{hoverIndex=null;route.visible=false;});
 canvas.addEventListener('pointerup',e=>{
  pointers.delete(e.pointerId);const tap=down&&e.pointerId===down.id&&!down.moved;down=null;
  if(!tap||director.active)return;const i=pick(e);if(i!==undefined){cursorIndex=i;onSquare(i);}
 });
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);down=null;});
 canvas.addEventListener('dblclick',e=>{const i=pick(e);if(i!==undefined)inspect(i);});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('keydown',e=>{
  const x=cursorIndex%9,y=Math.floor(cursorIndex/9),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();keyboard=true;cursorIndex=Math.max(0,Math.min(8,x+d[0]))+9*Math.max(0,Math.min(9,y+d[1]));paintSites();}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!director.active)onSquare(cursorIndex);}
 });
 canvas.addEventListener('blur',()=>{keyboard=false;paintSites();});
 function update(board,selected,legal,move,animate){
  finishAnimation();boardState=board;selectedIndex=selected;options=legal;lastMove=move;paintSites();
  const moving=animate&&move?rendered.get(board[move.to]?.id):null,live=new Set(board.filter(Boolean).map(p=>p.id));let changed=false;
  for(const [id,root] of rendered)if(!live.has(id)){
   if(moving&&move.captured?.id===id)discarded=root;
   rendered.delete(id);hitboxes.delete(id);changed=true;
  }
  board.forEach((piece,i)=>{if(!piece)return;
   let root=rendered.get(piece.id);
   if(!root){root=makePiece(piece);rendered.set(piece.id,root);const hit=new T.Mesh(hitGeometry,hitMaterial);hitboxes.set(piece.id,hit);changed=true;}
   root.userData.square=i;root.position.copy(battlePosition(i));root.rotation.y=root.userData.defaultYaw;poseArmy(root,0);
   const hit=hitboxes.get(piece.id);hit.position.copy(root.position);hit.position.y+=1.05;hit.userData.square=i;hit.updateMatrixWorld(true);
  });
  if(changed||batches.roots.length!==rendered.size)rebuild();
  let duration=0;
  if(moving){viewTween=null;route.visible=false;duration=director.start(moving,discarded,move,battlePosition(move.from),battlePosition(move.to));}
  dirty=true;wake();return duration;
 }
 camera.position.copy(homePosition());controls.target.copy(homeTarget());controls.update();wake();
 return {update,inspect,home,finishAnimation,overhead(value){currentOverhead=value;cameraTo(homePosition(value),homeTarget());},showDots(value){showSites=value;paintSites();},stats(){return{...batches.stats(),...world.stats,drawCalls:renderer.info.render.calls,frames:drawn,overhead:currentOverhead};}};
}
