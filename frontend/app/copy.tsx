'use client';
import {useState} from 'react';

export function Copy({value,label='Copy code'}:{value:string;label?:string}){
  const [message,report]=useState('');
  return <button type="button" className="copySnippet" aria-live="polite" onClick={async()=>{
    try{await navigator.clipboard.writeText(value);report('Copied')}
    catch{report('Select text to copy')}
    setTimeout(()=>report(''),2400)
  }}>{message||label}</button>
}
