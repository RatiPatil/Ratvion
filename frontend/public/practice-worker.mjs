// Only QuickJS evaluates student source. No host functions or credentials are exposed.
import {newQuickJSWASMModuleFromVariant,shouldInterruptAfterDeadline} from './practice/quickjs-emscripten-core.mjs';
import variant from './practice/quickjs-wasmfile-release-sync.mjs';

self.onmessage=async({data:{source,tests,custom}})=>{
 try{
  const vm=await newQuickJSWASMModuleFromVariant(variant);
  const cases=[];
  const normalize=s=>s.replace(/\r\n/g,'\n').trimEnd();
  for(const {stdin,expected} of tests){
   const start=performance.now(),deadline=Date.now()+1500;
   let output='',error='',verdict=custom?'Finished':'Passed';
   try{
    const program=`(()=>{
     const stdin=${JSON.stringify(stdin)},lines=stdin.split(/\\r?\\n/);
     let index=0,output='';
     const readline=()=>lines[index++]??'';
     const print=(...args)=>{output+=args.map(String).join(' ')+'\\n';if(output.length>16000)throw Error('Output limit exceeded')};
     const console={log:print,info:print,warn:print,error:print};
     (()=>{
      ${source}
     })();
     return output;
    })()`;
    output=String(vm.evalCode(program,{memoryLimitBytes:16*1024*1024,maxStackSizeBytes:512*1024,shouldInterrupt:shouldInterruptAfterDeadline(deadline)}));
    if(!custom&&normalize(output)!==normalize(expected))verdict='Wrong answer';
   }catch(e){
    verdict=Date.now()>=deadline?'Time limit':e?.name==='SyntaxError'?'Syntax error':'Runtime error';
    error=verdict==='Time limit'?'Execution stopped. Check your loops.':String(e?.message||verdict).slice(0,400);
   }
   cases.push({expected,output:output.slice(0,16000),error,verdict,ms:Math.round(performance.now()-start)});
   if(error)break;
  }
  const passed=cases.filter(c=>c.verdict==='Passed').length;
  self.postMessage(custom?cases[0]:{cases,passed,total:tests.length,verdict:cases.find(c=>c.verdict!=='Passed')?.verdict||'Samples passed'});
 }catch{self.postMessage({failed:true})}
};
