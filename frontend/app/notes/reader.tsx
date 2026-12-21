'use client';
import {useEffect,useState,useRef} from 'react';
import {EditorLink,isLanguage,keys,languages,type Language} from '../languages';
import {Copy} from '../copy';
import courses from './lessons';
import './reader.css';

const tokens=/("[^"\n]*"|'[^'\n]*'|\b(?:if|else|return|int|let|static|const|class|public|for|char|function|async|await|void|print|def|in|break|try|catch|auto|new|final|String|struct|include|\d+)\b)/g;
function Example({source}:{source:string}){
  return <pre><code>{source.split(tokens).map((s,i)=>i%2
    ?<span key={i} className={/^["']/.test(s)?'lit':/^\d/.test(s)?'num':'kw'}>{s}</span>:s)}</code></pre>
}
function readHash(){
  const [key,slug]=location.hash.slice(1).split('/');
  const language=isLanguage(key)?key:'java';
  const index=Math.max(0,courses[language].findIndex(l=>l.slug===slug));
  return {language,index};
}

export default function Reader(){
  const [{language,index},set]=useState<{language:Language;index:number}>({language:'java',index:0});
  const [query,search]=useState('');
  const [expanded,expand]=useState(false);
  const current=useRef<HTMLAnchorElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const lessons=courses[language],lesson=lessons[index],info=languages[language];
  const link=(n:number)=>'#'+language+'/'+lessons[n].slug;
  const matches=lessons.map((item,i)=>({...item,i})).filter(l=>
    (l.title+' '+l.intro+' '+l.explanation+' '+l.code).toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(()=>{
    function follow(){set(readHash());search('');expand(false);window.scrollTo(0,0)}
    follow();
    window.addEventListener('hashchange',follow);
    return ()=>window.removeEventListener('hashchange',follow);
  },[]);
  useEffect(()=>{
    const item=current.current;
    if(item && item.offsetParent instanceof HTMLElement){
      const box=item.offsetParent;
      box.scrollTop=Math.max(0,item.offsetTop-box.clientHeight/2);
    }
    heading.current?.focus({preventScroll:true});
  },[index,language]);
  return <div className="reader">
    <header className="readerBar"><div>
      <a className="cvLogo" href="/"><img src="/icon.svg?v=2" alt="" width="34" height="34"/>Codevia</a>
      <span>Notes</span>
      <a className="practiceBack" href="/#coding">Coding practice →</a>
    </div></header>
    <nav className="readerTabs" aria-label="Languages">{keys.map(k=>
      <a aria-current={language===k?'page':undefined} key={k} href={'#'+k+'/'+(courses[k].find(l=>l.slug===lesson.slug)?.slug||'start')}>{languages[k].name}</a>)}</nav>
    <div className="studyLayout">
      <button className="contentsToggle" aria-expanded={expanded} aria-controls="contents" onClick={()=>expand(!expanded)}>
        {info.name} lessons · {index+1} / {lessons.length}<span>{expanded?'Hide −':'Browse +'}</span>
      </button>
      <aside id="contents" className={expanded?'show':''}>
        <h2>{info.name} notes</h2>
        <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={query} onChange={e=>search(e.target.value)}/>
        <nav aria-label="Lesson list">
          {matches.map(l=><a key={l.slug} ref={index===l.i?current:null} href={link(l.i)} aria-current={index===l.i?'page':undefined}
            onClick={()=>{if(index===l.i){expand(false);search('');window.scrollTo(0,0)}}}>
            <span>{String(l.i+1).padStart(2,'0')}</span>{l.title}
          </a>)}
          {!matches.length&&<button onClick={()=>search('')}>No matches · Clear filter</button>}
        </nav>
      </aside>
      <main key={language+lesson.slug}>
        <div className="lessonMeta">{info.name} <span>/</span> Lesson {index+1} of {lessons.length}</div>
        <h1 tabIndex={-1} ref={heading}>{lesson.title}</h1>
        <p>{lesson.intro}</p>
        <section className="exampleBox" aria-label="Worked example">
          <div><span>{info.file}</span><Copy value={lesson.code}/></div>
          <Example source={lesson.code}/>
          <footer><small>Output</small><pre>{lesson.output}</pre></footer>
        </section>
        <div className="tryLinks"><EditorLink language={language}/><small>Copy the example and paste it into Programiz.</small></div>
        <h2>How it works</h2><p>{lesson.explanation}</p>
        <section className="studyCheck"><h2>Try it yourself</h2><p>{lesson.question}</p>
          <details><summary>Check your answer</summary><p>{lesson.answer}</p></details>
        </section>
        <nav className="lessonSteps" aria-label="Lesson navigation">
          {index>0&&<a href={link(index-1)}>← Previous</a>}
          {index+1<lessons.length?<a href={link(index+1)}>Next lesson →</a>:<a href="/#coding">Practise problems →</a>}
        </nav>
      </main>
    </div>
  </div>;
}
