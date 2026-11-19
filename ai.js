import {legalMoves, moveBoard, opposite} from './rules.js';

const value={k:10000,r:900,c:450,h:420,e:205,a:205,p:110};
function evaluate(board,side){
  return board.reduce((sum,p,i)=>{
    if(!p) return sum;
    const x=i%9,y=Math.floor(i/9), advance=p.side==='red'?9-y:y;
    const bonus=p.kind==='p'?advance*9+(advance>=5?26:0):['h','r','c'].includes(p.kind)?(4-Math.abs(x-4))*7:0;
    return sum+(p.side===side?1:-1)*(value[p.kind]+bonus);
  },0);
}
const capture=(board,m)=>board[m.to]?value[board[m.to].kind]*10-value[board[m.from].kind]:0;
const ordered=(board,side)=>legalMoves(board,side).sort((a,b)=>capture(board,b)-capture(board,a));

export function chooseMove(board,side,depth,random=Math.random){
  function search(state,turn,left,alpha,beta){
    if(left===0) return evaluate(state,turn);
    const moves=ordered(state,turn); if(!moves.length) return -100000-left;
    let best=-Infinity;
    for(const move of moves){
      best=Math.max(best,-search(moveBoard(state,move),opposite(turn),left-1,-beta,-alpha));
      alpha=Math.max(alpha,best);
      if(alpha>=beta) break;
    }
    return best;
  }
  let best=-Infinity, choice=null;
  for(const move of ordered(board,side)){
    const score=-search(moveBoard(board,move),opposite(side),depth-1,-Infinity,Infinity)+(depth===1?random()*90:0);
    if(score>best){best=score;choice=move;}
  }
  return choice;
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=({data:{board,side,depth,request}})=>{
    self.postMessage({request,move:chooseMove(board,side,depth)});
  };
}
