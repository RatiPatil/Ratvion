import {getQuickJS,shouldInterruptAfterDeadline} from 'quickjs-emscripten';
import {parentPort,workerData} from 'node:worker_threads';
const MAX_OUTPUT=16000;
const stop=Date.now()+Math.min(2000,Math.max(100,Number(workerData.cpu_time_limit||2)*1000));
try{
 const QuickJS=await getQuickJS();
 const wrapper=`
 (() => {
  const stdin = ${JSON.stringify(workerData.stdin||'')};
  const __lines = stdin.split(/\\r?\\n/); let __index = 0; let __output = ''; 
  const readline = () => __lines[__index++] ?? '';
  const print = (...args) => { __output += args.map(String).join(' ') + '\\n'; if (__output.length > ${MAX_OUTPUT}) throw new Error('Output limit exceeded'); };
  const console = Object.freeze({log: print, info: print, warn: print, error: print});
  const __run = () => { 
 ${workerData.source_code}
  };
  __run();
  return __output;
 })()
 `;
 const stdout=String(QuickJS.evalCode(wrapper,{shouldInterrupt:shouldInterruptAfterDeadline(stop),memoryLimitBytes:16*1024*1024,maxStackSizeBytes:512*1024}));
 if(stdout.length>MAX_OUTPUT)throw new Error('Output limit exceeded');
 const expected=workerData.expected_output;
 const normalize=s=>String(s).replace(/\r\n/g,'\n').trimEnd();
 const id=typeof expected==='string'&&normalize(stdout)!==normalize(expected)?4:3;
 parentPort.postMessage({status:{id},stdout,stderr:null,compile_output:null});
}catch(e){
 const error=String(e?.message||e).slice(0,500);
 let id=Date.now()>=stop||/interrupt/i.test(error)?5:/syntax/i.test(String(e?.name||'')+' '+error)?6:11;
 parentPort.postMessage({status:{id},stdout:'',stderr:error,compile_output:id===6?error:null});
}
