'use client';
import Link from 'next/link';
import {useState} from 'react';
import {roles} from './roles';
const groups=[
 {title:'Students & learning',description:'Learning, coding and assessments',paths:['student','faculty','problems']},
 {title:'Institutions',description:'Academic and placement management',paths:['college','department','placement']},
 {title:'Companies & operations',description:'Recruitment and platform administration',paths:['company','recruiter','admin','support']}
];
const symbols:Record<string,string>={student:'ST',faculty:'FA',problems:'</>',college:'CO',department:'DE',placement:'TP',company:'CP',recruiter:'RE',admin:'SA',support:'SP'};
const demo=process.env.NEXT_PUBLIC_DEMO_MODE==='true';
export default function Page(){
 const [group,setGroup]=useState(0);
 return <div className="home-v2"><main className="home-wrap"><header className="home-header"><Link href="/" className="brand"><span className="brand-mark">R</span><span>RATVION<small>Campus Talent Intelligence</small></span></Link><Link className="button small-button" href="/admin">{demo?'Admin workspace':'Admin sign in'} <span aria-hidden="true">↗</span></Link></header>
 <section className="home-welcome"><div><span className="eyebrow">{demo?'DEVELOPMENT PREVIEW':'CAMPUS TALENT PLATFORM'}</span><h1>From campus<br/>to opportunity.</h1><p>One workspace for skills, academic records and recruitment.</p><Link href="/student" className="button">Student workspace →</Link></div><div className="home-graphic" aria-hidden="true"><span>RATVION</span><div className="graphic-line"><i>01</i><b>Learn</b></div><div className="graphic-line"><i>02</i><b>Assess</b></div><div className="graphic-line"><i>03</i><b>Get hired</b></div></div></section>
 {demo&&<p className="home-note"><span className="live-dot"/> Local preview uses synthetic records. No sign-in required.</p>}
 <section className="home-workspaces"><div className="home-section-heading"><div><h2>Select your workspace</h2><p>Choose an area of the platform to continue.</p></div><span>{roles.length} available roles</span></div>
 <div className="home-tabs" role="group" aria-label="Workspace category">{groups.map((g,i)=><button key={g.title} aria-pressed={group===i} className={group===i?'selected':''} onClick={()=>setGroup(i)}>{g.title}</button>)}</div>
 <div className="home-role-grid">{roles.filter(r=>groups[group].paths.includes(r[0])).sort((a,b)=>groups[group].paths.indexOf(a[0])-groups[group].paths.indexOf(b[0])).map(([path,role,name,description])=><Link href={'/'+path} key={role} className="home-role"><span className="home-role-icon">{symbols[path]}</span><div><h3>{name}</h3><p>{description}</p></div><span className="home-role-arrow">→</span></Link>)}</div></section>
 <footer className="home-footer"><span>RATVION · Code. Compete. Conquer.</span><Link href="/support">Support</Link></footer>
 </main></div>
}
