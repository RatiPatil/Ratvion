import {cpSync,mkdirSync} from 'node:fs';
mkdirSync('public/monaco',{recursive:true});
cpSync('node_modules/monaco-editor/min/vs','public/monaco/vs',{recursive:true});

// Serve the pinned QuickJS WebAssembly build from the same origin as the worker.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const target='public/practice';
mkdirSync(target,{recursive:true});
for(const name of ['quickjs-emscripten-core','@jitl/quickjs-wasmfile-release-sync','@jitl/quickjs-ffi-types']){
 const dir='node_modules/'+name;
 cpSync(dir+'/LICENSE',target+'/'+name.split('/').pop()+'.LICENSE');
 for(const file of readdirSync(dir+'/dist')){
  const src=dir+'/dist/'+file;
  if(file==='emscripten-module.wasm'){cpSync(src,target+'/'+file);continue}
  if(!file.endsWith('.mjs')||file==='emscripten-module.mjs')continue;
  const dest=file==='index.mjs'?name.split('/').pop()+'.mjs':file;
  const source=readFileSync(src,'utf8').replaceAll('"@jitl/quickjs-ffi-types"','"./quickjs-ffi-types.mjs"').replaceAll('"@jitl/quickjs-wasmfile-release-sync/emscripten-module"','"./emscripten-module.browser.mjs"');
  writeFileSync(target+'/'+dest,source);
 }
}
