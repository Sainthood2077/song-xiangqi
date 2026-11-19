// Board coordinates are files 0–8 and ranks 0–9, with Red at ranks 7–9.
export const opposite = side => side === 'red' ? 'black' : 'red';
export const marks = {red:{k:'帅',a:'仕',e:'相',h:'马',r:'车',c:'炮',p:'兵'},black:{k:'将',a:'士',e:'象',h:'马',r:'车',c:'砲',p:'卒'}};
export const square = (x,y) => y*9+x;
export const fileName = i => 'abcdefghi'[i%9]+(9-Math.floor(i/9));
const inside = (x,y) => x>=0 && x<9 && y>=0 && y<10;
const home = (side,y) => side==='red' ? y>=5 : y<=4;
const palace = (side,x,y) => x>=3 && x<=5 && (side==='red' ? y>=7 && y<=9 : y>=0 && y<=2);
export const key = (board,turn) => `${turn}:${board.map(p=>p ? (p.side==='red'?p.kind.toUpperCase():p.kind) : '.').join('')}`;

export function initialBoard() {
  const board = Array(90).fill(null);
  for (const [side,back,cannon,pawn] of [['black',0,2,3],['red',9,7,6]]) {
    const put=(x,y,kind)=>{const id=square(x,y); board[id]={id,kind,side};};
    [...'rheakaehr'].forEach((kind,x)=>put(x,back,kind));
    for (const x of [1,7]) put(x,cannon,'c');
    for (const x of [0,2,4,6,8]) put(x,pawn,'p');
  }
  return board;
}

function targets(board,from) {
  const piece=board[from]; if (!piece) return [];
  const {side,kind}=piece, x=from%9, y=Math.floor(from/9), out=[];
  const add=(a,b)=>{if(inside(a,b)&&board[square(a,b)]?.side!==side) out.push(square(a,b));};
  const straight=[[1,0],[-1,0],[0,1],[0,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]];
  if(kind==='r'||kind==='c') for(const [dx,dy] of straight) {
    let screen=false;
    for(let a=x+dx,b=y+dy; inside(a,b); a+=dx,b+=dy) {
      const hit=board[square(a,b)];
      if(!screen) {
        if(!hit) add(a,b);
        else if(kind==='r'){ add(a,b); break; }
        else screen=true;
      } else if(hit){ add(a,b); break; }
    }
  }
  if(kind==='h') for(const [dx,dy] of straight) {
    if(!inside(x+dx,y+dy)||board[square(x+dx,y+dy)]) continue;
    add(x+2*dx+dy,y+2*dy+dx); add(x+2*dx-dy,y+2*dy-dx);
  }
  if(kind==='e') for(const [dx,dy] of diag) {
    if(inside(x+2*dx,y+2*dy)&&home(side,y+2*dy)&&!board[square(x+dx,y+dy)]) add(x+2*dx,y+2*dy);
  }
  if(kind==='a'||kind==='k') for(const [dx,dy] of kind==='a'?diag:straight) {
    if(palace(side,x+dx,y+dy)) add(x+dx,y+dy);
  }
  if(kind==='k') {
    const step=side==='red'?-1:1;
    for(let b=y+step;inside(x,b);b+=step){
      const hit=board[square(x,b)]; if(!hit) continue;
      if(hit.kind==='k'&&hit.side!==side) add(x,b);
      break;
    }
  }
  if(kind==='p') {
    add(x,y+(side==='red'?-1:1));
    if(!home(side,y)){add(x-1,y);add(x+1,y);}
  }
  return out;
}

export function moveBoard(board,{from,to}) {
  const next=board.slice(); next[to]=next[from]; next[from]=null; return next;
}

export function inCheck(board,side) {
  const king=board.findIndex(p=>p?.side===side&&p.kind==='k');
  return king<0||board.some((p,i)=>p&&p.side!==side&&targets(board,i).includes(king));
}

export function legalMoves(board,side,only) {
  const moves=[];
  const add=(p,from)=>{
    if(p?.side!==side) return;
    for(const to of targets(board,from)) {
      if(board[to]?.kind==='k') continue;
      const move={from,to};
      if(!inCheck(moveBoard(board,move),side)) moves.push(move);
    }
  };
  if(only===undefined) board.forEach(add); else add(board[only],only);
  return moves;
}

export function result(board,side,positions){
  if(!legalMoves(board,side).length) return {winner:opposite(side),reason:inCheck(board,side)?'将死':'困毙'};
  if((positions.get(key(board,side))||0)>=3) return {winner:null,reason:'三次重复 · 和棋'};
  return null;
}
