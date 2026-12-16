import http from 'node:http';
import {Worker} from 'node:worker_threads';
const respond=(res,code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
let active=0;
export function execute(payload){
 return new Promise(resolve=>{
  const worker=new Worker(new URL('./execute.mjs',import.meta.url),{workerData:payload,resourceLimits:{maxOldGenerationSizeMb:48,maxYoungGenerationSizeMb:16,stackSizeMb:4}});
  let done=false;
  function finish(result){if(done)return;done=true;clearTimeout(timer);void worker.terminate();resolve(result);}
  const timer=setTimeout(()=>finish({status:{id:5},stdout:'',stderr:'Execution time limit exceeded'}),4500);
  worker.on('message',finish);worker.on('error',()=>finish({status:{id:13},stdout:'',stderr:'Runner failed'}));worker.on('exit',()=>finish({status:{id:13},stdout:'',stderr:'Runner stopped'}));
 });
}
const server=http.createServer(async(req,res)=>{
 if(req.method==='GET'&&req.url==='/health')return respond(res,200,{status:'UP'});
 if(req.method!=='POST'||!req.url?.startsWith('/submissions?'))return respond(res,404,{error:'Unknown endpoint'});
 if(active>=2)return respond(res,429,{error:'Runner busy'});
 let data='',bytes=0;try{
  for await(const chunk of req){bytes+=chunk.length;if(bytes>150000){respond(res,413,{error:'Request too large'});return;}data+=chunk.toString();}
  const p=JSON.parse(data);
  if(p.language_id!==63||typeof p.source_code!=='string'||p.source_code.length>50000||typeof p.stdin!=='string'||p.stdin.length>20000||p.enable_network!==false||(p.expected_output!=null&&(typeof p.expected_output!=='string'||p.expected_output.length>20000)))return respond(res,400,{error:'Unsupported or invalid execution request'});
  if(active>=2)return respond(res,429,{error:'Runner busy'});
  active++;try{respond(res,200,await execute(p));}finally{active--;}
 }catch{respond(res,400,{error:'Malformed execution request'});}
});
server.requestTimeout=10000;
if(process.env.NODE_ENV!=='test')server.listen(2358,'0.0.0.0');
