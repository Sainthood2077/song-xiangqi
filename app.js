import {initialBoard,opposite,legalMoves,inCheck,moveBoard,key,result,marks,fileName} from './rules.js';

const $=id=>document.getElementById(id);
const name=side=>side==='red'?'红方':'黑方';
let board,turn,selected,inspected,positions,records,outcome,scene,unitInfo,worker;
let request=0,animating=false,thinking=false,timer,aiStarted;
let mode='ai',dots=true,overhead=false;

function renderUnit(){
  const piece=inspected===null?null:board[inspected],info=piece&&unitInfo?.[piece.kind];
  $('unit-card').classList.toggle('enemy',!!piece&&piece.side!==turn);
  $('unit-glyph').textContent=piece?marks[piece.side][piece.kind]:'令';
  $('unit-side').textContent=piece?`${name(piece.side)} · ${fileName(inspected)} 阵地`:'江防 · 两军列阵';
  $('unit-name').textContent=info?.name??'待君调遣';
  $('unit-formation').textContent=info?.formation??'点选部队，查看编制与行军路线';
  $('unit-detail').textContent=info?.description??'以一枚棋子，统领一支军阵。';
  $('inspect').disabled=!scene||!piece||animating;
}
function showUnit(i){inspected=board[i]?i:null;renderUnit();}
function render(message,play=false){
  const last=records.at(-1),check=inCheck(board,turn);
  $('turn-card').classList.toggle('black',(outcome?.winner||turn)==='black');
  $('turn-seal').textContent=marks[outcome?.winner||turn].k;
  $('turn').textContent=outcome?(outcome.winner?`${name(outcome.winner)}胜`:'和棋'):`${name(turn)}行棋${check?' · 将军':''}`;
  $('status').textContent=message??(animating?(last?.captured?'两军接战，静候战报…':'部队正在行军…'):outcome?outcome.reason:thinking?'对手正在筹划军令…':selected===null?'请选择一支己方部队':`${marks[turn][board[selected].kind]} · 请指向亮起的空地`);
  $('red-count').textContent=board.filter(p=>p?.side==='red').length;
  $('black-count').textContent=board.filter(p=>p?.side==='black').length;
  $('round-number').textContent=`第 ${Math.floor(records.length/2)+1} 回合`;
  $('undo').disabled=records.length===0;
  $('restart').disabled=!scene;
  $('view').disabled=!scene||animating;
  $('home-view').disabled=!scene||animating;
  $('ai-mode').setAttribute('aria-pressed',mode==='ai');$('local-mode').setAttribute('aria-pressed',mode==='local');
  $('difficulty-row').hidden=mode!=='ai';$('difficulty').disabled=thinking||animating;
  $('empty').hidden=records.length>0;$('move-count').textContent=`${String(records.length).padStart(2,'0')} / MOVES`;
  if($('moves').childElementCount!==records.length){
    $('moves').replaceChildren(...records.map((entry,i)=>{
      const li=document.createElement('li'),n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');
      const {piece,from,to,captured}=entry;
      li.append(n,`${name(piece.side)} ${marks[piece.side][piece.kind]} · ${fileName(from)} → ${fileName(to)}${captured?' · 取'+marks[captured.side][captured.kind]:''}`);return li;
    }));
    $('moves').parentElement.scrollTop=$('moves').parentElement.scrollHeight;
  }
  renderUnit();
  return scene?.update(board,selected,selected===null?[]:legalMoves(board,turn,selected),last,play)??0;
}
function combatCaption(payload){
  $('combat-caption').hidden=!payload;document.body.classList.toggle('in-combat',!!payload);
  if(!payload)return;
  const {attacker,defender,stage,title}=payload;
  $('combat-sides').textContent=`${name(attacker.side)} ${unitInfo?.[attacker.kind]?.name??marks[attacker.side][attacker.kind]}　对阵　${name(defender.side)} ${unitInfo?.[defender.kind]?.name??marks[defender.side][defender.kind]}`;
  $('combat-title').textContent=title;
  $('combat-stage').textContent=stage;
}
function cancelPending(){
  clearTimeout(timer);timer=undefined;
  if(worker){worker.terminate();worker=null;}
  request++;animating=thinking=false;scene?.finishAnimation();combatCaption(null);
}
function reset(){
  cancelPending();board=initialBoard();turn='red';selected=inspected=null;records=[];outcome=null;
  positions=new Map([[key(board,turn),1]]);render();
}
function play(move){
  const entry={...move,piece:board[move.from],captured:board[move.to],previous:board};
  records.push(entry);board=moveBoard(board,move);turn=opposite(turn);selected=null;inspected=move.to;
  const pos=key(board,turn);positions.set(pos,(positions.get(pos)||0)+1);outcome=result(board,turn,positions);
  animating=$('sfx').checked;
  const duration=render(null,animating);
  if(animating&&duration>0){
    const token=request;
    timer=setTimeout(()=>{if(token!==request)return;timer=undefined;scene.finishAnimation();animating=false;continueTurn();},duration+40);
  }else{animating=false;continueTurn();}
}
function continueTurn(){
  if(outcome||mode!=='ai'||turn!=='black'){render();return;}
  const token=++request;thinking=true;aiStarted=performance.now();render();
  try{
    worker=new Worker(new URL('./ai.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      if(data.request!==request)return;
      worker.terminate();worker=null;
      timer=setTimeout(()=>{
        if(token!==request)return;timer=undefined;thinking=false;
        if(data.move)play(data.move);else render('对手没有合法着法。');
      },Math.max(0,320-(performance.now()-aiStarted)));
    };
    worker.onerror=()=>{if(token!==request)return;cancelPending();render('AI 无法启动；可悔棋或改用双人同屏。');};
    worker.postMessage({board,side:turn,depth:Number($('difficulty').value),request:token});
  }catch{cancelPending();render('AI 无法启动；可悔棋或改用双人同屏。');}
}
function clickSquare(i){
  if(!scene||animating||thinking||outcome||(mode==='ai'&&turn==='black'))return;
  if(board[i]?.side===turn){selected=selected===i?null:i;inspected=i;render();return;}
  const move=selected===null?null:legalMoves(board,turn,selected).find(({to})=>to===i);
  if(move){play(move);return;}
  if(board[i]){inspected=i;render('已查看敌方部队；请向己方部队下达军令。');}
  else if(selected!==null)render('此处不能落子，请选择亮起的空地。');
}
function undo(){
  if(!records.length)return;
  cancelPending();
  do{
    const pos=key(board,turn),count=positions.get(pos);if(count<=1)positions.delete(pos);else positions.set(pos,count-1);
    const entry=records.pop();board=entry.previous;turn=entry.piece.side;
  }while(mode==='ai'&&turn==='black'&&records.length);
  selected=inspected=null;outcome=null;render();
}
function changeMode(next){
  if(next===mode)return;
  if(records.length&&!confirm('切换模式将重开当前对局，确定切换吗？'))return;
  mode=next;reset();
}
function setDrawer(id,open){
  $('settings').hidden=id!=='settings'||!open;$('chronicle').hidden=id!=='chronicle'||!open;
  $('settings-toggle').setAttribute('aria-expanded',!$('settings').hidden);
  $('history-toggle').setAttribute('aria-expanded',!$('chronicle').hidden);
}
function viewState(value){
  overhead=value;$('view').setAttribute('aria-pressed',value);$('view').querySelector('span').textContent=value?'斜视战场':'俯视全局';
}
function inspect(){if(scene&&!animating&&inspected!==null&&board[inspected]){viewState(false);scene.inspect(inspected);}}
function home(){if(scene&&!animating){viewState(false);scene.home();}}
function skipBattle(){
  if(!animating)return;
  clearTimeout(timer);timer=undefined;scene.finishAnimation();animating=false;combatCaption(null);continueTurn();
}

$('settings-toggle').addEventListener('click',()=>setDrawer('settings',$('settings').hidden));
$('history-toggle').addEventListener('click',()=>setDrawer('chronicle',$('chronicle').hidden));
$('settings-close').addEventListener('click',()=>setDrawer('settings',false));
$('history-close').addEventListener('click',()=>setDrawer('chronicle',false));
$('open-guide').addEventListener('click',()=>{setDrawer('settings',false);$('guide').showModal();});
$('restart').addEventListener('click',()=>{if(!records.length||confirm('重开会清除这局棋谱，确定重开吗？')){reset();setDrawer('settings',false);home();}});
$('undo').addEventListener('click',undo);
$('ai-mode').addEventListener('click',()=>changeMode('ai'));
$('local-mode').addEventListener('click',()=>changeMode('local'));
$('view').addEventListener('click',()=>{if(!scene||animating)return;viewState(!overhead);scene.overhead(overhead);});
$('points').addEventListener('click',()=>{dots=!dots;scene?.showDots(dots);$('points').setAttribute('aria-pressed',dots);$('points').textContent=`阵地提示：${dots?'显示':'隐藏'}`;});
$('inspect').addEventListener('click',inspect);
$('home-view').addEventListener('click',home);
$('skip-battle').addEventListener('click',skipBattle);
$('fullscreen').addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if($('battlefield').requestFullscreen)await $('battlefield').requestFullscreen();
    else throw new Error('Fullscreen is not supported');
  }catch{$('status').textContent='浏览器未允许屏幕全屏；战场仍占满当前窗口。';}
});
document.addEventListener('fullscreenchange',()=>{
  const text=document.fullscreenElement?'退出全屏':'进入全屏';$('fullscreen').title=text;$('fullscreen').setAttribute('aria-label',text);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){setDrawer('settings',false);if($('guide').open)$('guide').close();return;}
  if($('guide').open||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
  if(event.key.toLowerCase()==='f'){event.preventDefault();inspect();}
  if(event.key.toLowerCase()==='r'){event.preventDefault();home();}
});
if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('sfx').checked=false;
reset();
try{
  const [{createScene},{unitInfo:info}]=await Promise.all([import('./scene.js'),import('./models.js')]);unitInfo=info;
  scene=await createScene($('viewport'),clickSquare,{onCombat:combatCaption,onInspect:showUnit});
  scene.showDots(dots);$('loading').hidden=true;render();
}catch(error){
  $('loading').textContent='三维场景未能打开。请使用支持 WebGL 2 的浏览器，确认网络后刷新。';console.error(error);
}
