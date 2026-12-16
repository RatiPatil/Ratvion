'use client';
import Editor,{loader} from '@monaco-editor/react';
loader.config({paths:{vs:'/monaco/vs'}});
export default function ArenaEditor({value,language,onChange}:{value:string;language:string;onChange:(v:string)=>void}){
 return <Editor height="390px" theme="vs-dark" language={language} value={value} onChange={v=>onChange(v||'')} options={{automaticLayout:true,minimap:{enabled:false},fontSize:15,lineHeight:24,scrollBeyondLastLine:false,wordWrap:'on',ariaLabel:'Source code editor',padding:{top:14}}}/>;
}
