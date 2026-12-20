type Example={stdin:string,expected?:string};
export function practise(source:string,tests:Example[],custom:boolean){
 return new Promise<Record<string,unknown>>((resolve,reject)=>{
  if(!tests.length||source.length>50000||tests.some(t=>t.stdin.length>20000))return reject();
  const worker=new Worker('/practice-worker.mjs',{type:'module'});
  const stop=()=>{window.clearTimeout(timer);worker.terminate()};
  const timer=window.setTimeout(()=>{stop();reject()},20000);
  worker.onerror=()=>{stop();reject()};
  worker.onmessage=({data})=>{stop();if(data.failed)reject();else resolve(data)};
  worker.postMessage({source,tests,custom});
 });
}
