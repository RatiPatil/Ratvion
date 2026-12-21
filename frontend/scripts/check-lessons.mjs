// Run the repository's fixed teaching examples only. Never accept user submissions here.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import courses from '../app/notes/lessons.ts';
const dir=mkdtempSync(join(tmpdir(),'codevia-notes-'));
const run=(command,...args)=>execFileSync(command,args,{cwd:dir,encoding:'utf8',timeout:12000}).trimEnd();
try {
  for(const [lang,lessons] of Object.entries(courses)){
    assert.equal(new Set(lessons.map(l=>l.slug)).size,lessons.length);
    for(const lesson of lessons){
      const file={c:'main.c',cpp:'main.cpp',java:'Main.java',javascript:'main.js',python:'main.py'}[lang];
      writeFileSync(join(dir,file),lesson.code);
      let result;
      if(lang==='cpp'||lang==='c'){
        run(lang==='cpp'?'g++':'gcc',file,'-o','example');
        result=run('./example');
      }else{
        result=run({java:'java',python:'python3',javascript:'node'}[lang],file);
      }
      assert.equal(result,lesson.output,lang+'/'+lesson.slug);
    }
    console.log('PASS',lang,lessons.length);
  }
}finally{ rmSync(dir,{recursive:true,force:true}); }
