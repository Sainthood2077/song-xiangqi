import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.bin':'application/octet-stream','.md':'text/plain; charset=utf-8','':'text/plain; charset=utf-8'};
const root=new URL('./',import.meta.url),port=Number(process.env.XIANGQI_PORT||4173);
createServer(async(request,response)=>{
  try{
    const relative=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!relative.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)))throw new Error('Invalid path');
    const content=await readFile(new URL(relative,root));
    response.writeHead(200,{'Content-Type':types[extname(relative)]||'application/octet-stream'});response.end(content);
  }catch{response.writeHead(404);response.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}`));
