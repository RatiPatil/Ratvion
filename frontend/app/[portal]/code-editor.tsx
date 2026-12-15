'use client';
import {useState} from 'react';
import Editor,{loader} from '@monaco-editor/react';
loader.config({paths:{vs:'/monaco/vs'}});
const languages:Record<number,string>={50:'c',54:'cpp',62:'java',71:'python',63:'javascript'};
export default function CodeEditor(){
 const [source,setSource]=useState(''),[id,setId]=useState(71),[plain,setPlain]=useState(false);
 return <div className="code-editor"><label>Language<select name="languageId" value={id} onChange={e=>setId(Number(e.target.value))}>{[[50,'C'],[54,'C++'],[62,'Java'],[71,'Python'],[63,'JavaScript']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><button type="button" onClick={()=>setPlain(v=>!v)}>{plain?'Use Monaco editor':'Use plain text editor'}</button>{plain?<textarea aria-label="Source code" rows={15} value={source} onChange={e=>setSource(e.target.value)}/>:<Editor height="340px" language={languages[id]} theme="vs-dark" value={source} onChange={v=>setSource(v||'')} options={{minimap:{enabled:false},fontSize:14,automaticLayout:true,ariaLabel:'Source code editor'}}/>}<input type="hidden" name="source" value={source}/></div>;
}
