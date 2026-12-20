'use client';
import './placements.css';
import {practise} from './practice';
import {useEffect,useState,useRef, type FormEvent, type CSSProperties} from 'react';
import dynamic from 'next/dynamic';
const Editor=dynamic(()=>import('./[portal]/arena-editor'),{ssr:false});
type R=Record<string,any>;
class UserNotice extends Error {}
function explain(e:unknown){
 return e instanceof UserNotice?e.message:'Something went wrong. Please try again.';
}
async function api(path:string,body?:unknown){
 let r:Response;
 try{
  r=await fetch('/api/simple'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-Ratvion-Request':'ratvion'},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});
 }catch{
  throw new UserNotice('Unable to connect. Check your connection and try again.');
 }
 const data=await r.json().catch(()=>null);
 if(!r.ok){
  if(r.status===429)throw new UserNotice('Too many requests. Wait a minute and try again.');
  if(typeof data?.userMessage==='string' && (r.status<500||r.status===503))throw new UserNotice(data.userMessage);
  const hints:Record<number,string>={
   400:'Check the details you entered and try again.',
   401:path==='/login'?'Incorrect email or password.':'Please sign in again.',
   403:'You do not have access to this action.',
   404:'This item is unavailable. Refresh the page and try again.',
   409:/applications|apply/.test(path)?'This record has changed. Refresh before trying again.':'These details are already in use. Check your entries.',
   413:'This upload is too large. Choose a smaller file.',
  };
  if(path==='/forgot'&&r.status>=500)throw new UserNotice('Password reset email is unavailable. Please try again later.');
  throw new UserNotice(hints[r.status]||(body===undefined?'Unable to load this page. Please try again shortly.':'We couldn’t confirm your changes. Refresh the page before trying again.'));
 }
 if(data===null)throw new UserNotice('The service is taking longer than expected. Please try again shortly.');
 return data;
}
const fields=(e:FormEvent<HTMLFormElement>)=>Object.fromEntries(new FormData(e.currentTarget));
const starter='// Read input from stdin and print your answer.\nconst input = stdin.trim().split(/\\s+/);\n';
const templates:Record<string,string>={javascript:starter,java:'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n    }\n}\n',python:'# Read input using input()\n',cpp:'#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n'};
const names:Record<string,string>={javascript:'JavaScript',java:'Java',python:'Python',cpp:'C++'};
function Logo(){return <span className="cvLogo"><img src="/icon.svg?v=2" alt="" width="36" height="36"/>Codevia</span>}
function Icon({i=0}:{i?:number}){
 const paths=['M8 6L2 12l6 6m8-12 6 6-6 6M14 3l-4 18','M5 3h14v5c0 12-14 12-14 0ZM5 5H1q0 7 5 7m13-7h4q0 7-5 7M12 17v4m-5 0h10','M4 22a8 8 0 0 1 16 0M12 2a4 4 0 1 0 .01 8A4 4 0 0 0 12 2','M10 2a8 8 0 1 0 .01 16A8 8 0 0 0 10 2M16 16l6 6','M2 2h8v8H2zM14 2h8v8h-8zM2 14h8v8H2zM14 14h8v8h-8z','M8 6V4q0-2 2-2h4q2 0 2 2v2M4 6h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM2 11q10 7 20 0M12 11v1'];
 return <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[i]}/></svg>
}
function Footer({go}:{go:(page:string)=>void}){
 return <footer className="cvFooter"><Logo/><p>Made for your next move.</p>
 <div>{['Dashboard','Profile','Coding','Placements'].map((x,i)=><button key={x} onClick={()=>go(x)}>{['Overview','Your profile','Practice library'][i]}</button>)}</div>
 <small>© {new Date().getFullYear()} Codevia</small></footer>
}
function Board({data,open}:{data:R[]|null,open:(s:string)=>void}){
 const [filter,select]=useState('All');
 const topics=['Arrays','Strings','Math','Stack'];
 const problems=(data||[]).filter(p=>filter==='All'||p.topic===filter||p.difficulty===filter);
 function jump(x:string){select(x);document.getElementById('board')?.scrollIntoView({block:'start'})}
 function start(title:string){sessionStorage.setItem('practice',title);open('login')}
 return <>
 <div className="categoryStrip">{topics.map((topic,i)=><button key={topic} onClick={()=>jump(topic)}><span><Icon i={[4,0,1,5][i]}/></span>{topic}<small>{data?.filter(p=>p.topic===topic).length??'–'}</small></button>)}</div>
 <section id="board" className="browse"><small className="eyebrow">Practice library</small><h2>Find a problem</h2>
 <div className="boardTabs">{['All','Easy','Medium','Hard',...(topics.includes(filter)?[filter]:[])].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>select(f)}>{f}</button>)}</div>
 <div className="boardGrid">{problems.slice(0,6).map(p=><button key={p.title} onClick={()=>start(p.title)}><span className={'level '+p.difficulty.toLowerCase()}>{p.difficulty}</span><strong>{p.title}</strong><small>{p.topic} <b>↗</b></small></button>)}</div>
 {!problems.length&&<p>{data?'No matching problems.':'Loading practice library…'}</p>}</section>
 <section className="invite"><Icon i={2}/><div><h2>Build your coding profile</h2><p>Set a goal and keep your solutions in one place.</p></div><button className="primary" onClick={()=>open('signup')}>Create profile →</button></section>
 <Footer go={x=>{sessionStorage.setItem('destination',x);open('login')}}/>
 </>
}
function Side({page,go}:{page:string,go:(s:string)=>void}){
 return <aside><small className="eyebrow">Your workspace</small>{['Dashboard','Profile','Coding','Placements'].map((x,i)=><button key={x} aria-current={page===x?'page':undefined} onClick={()=>go(x)}><Icon i={[4,2,0,5][i]}/>{['Overview','My profile','Coding practice','Placements'][i]}</button>)}</aside>
}
function completion(me:R){
 const keys=sections.flat().map(([k])=>k==='graduationYear'?'graduation_year':k);
 return Math.round(100*keys.filter(k=>me[k]).length/keys.length)
}
function Home({open}:{open:(s:string)=>void}){
 const [q,setQ]=useState(''),[show,setShow]=useState(false);
 const {data,error}=useData('/catalog');
 const matches=(data||[]).filter((p:R)=>(p.title+' '+p.topic+' '+p.difficulty).toLowerCase().includes(q.trim().toLowerCase()));
 function search(value:string){setQ(value);setShow(true)}
 return <div className="landing"><header><Logo/><div className="homeLinks"><button onClick={()=>document.getElementById("board")?.scrollIntoView()}>Coding practice</button><button onClick={()=>open('login')}>Dashboard</button><button onClick={()=>open('login')}>My profile</button></div><button onClick={()=>open('login')}>Log in</button><button className="primary" onClick={()=>open('signup')}>Get started　→</button></header>
 <main className="hero"><section><small className="eyebrow">For every college. For you.</small>
 <h1>Find your next<br/><em>big move.</em><span aria-hidden="true">✳</span></h1>
 <p>Build your profile. Practise coding.<br/>Track your progress in one place.</p>
 <form onSubmit={e=>{e.preventDefault();search(q)}}><Icon i={3}/><input aria-label="Search problems" placeholder="Problem, topic or difficulty" value={q} onChange={e=>{setQ(e.target.value);setShow(false)}}/><button className="primary">Search　→</button></form>
 {show?<div className="results"><button className="text-button" onClick={()=>setShow(false)}>Close results ×</button>{error?'Practice is unavailable.':!data?'Loading…':matches.length?matches.map((p:R)=><button key={p.title} onClick={()=>{sessionStorage.setItem('practice',p.title);open('login')}}>{p.title} · {p.difficulty} ↗</button>):'No matches. Try Easy.'}</div>:<div className="suggest">Try {['Easy','Medium','Hard'].map(x=><button key={x} onClick={()=>search(x)}>{x} ↗</button>)}</div>}
 </section>
 <div className="art">{['Coding practice','Dashboard','My profile'].map((x,i)=><button key={x} onClick={()=>{sessionStorage.setItem('destination',['Coding','Dashboard','Profile'][i]);open('login')}}><small>{['01 / BUILD SKILLS','02 / TRACK PROGRESS',''][i]}</small><b>↗</b><Icon i={i||5}/><strong>{x}</strong>{!i&&<span>Build. Solve. Repeat.</span>}</button>)}</div></main><Board data={data} open={open}/></div>
}
function PasswordField({confirm=false,fresh=false}:{confirm?:boolean,fresh?:boolean}){
 const [visible,show]=useState(false);
 const id=confirm?'confirm':'password';
 return <div className="passwordRow">
 <label htmlFor={id}>{confirm?'Confirm password':'Password'}</label>
 <div><input id={id} name={id} type={visible?'text':'password'} autoComplete={fresh?'new-password':'current-password'} required minLength={8} placeholder={confirm?'Repeat your password':fresh?'At least 8 characters':'Enter your password'}/>
 <button type="button" aria-label={(visible?'Hide ':'Show ')+(confirm?'confirmation':'password')} aria-pressed={visible} onClick={()=>show(!visible)}>{visible?'Hide':'Show'}</button></div>
 </div>
}
function CollegeField({required=false}:{required?:boolean}){
 const {data,error,reload}=useData('/colleges');
 if(error)return <><ErrorText error={error}/><button type="button" className="text-button" onClick={reload}>Retry college list</button></>;
 return <label>College registration<select name="collegeId" defaultValue="" required={required}>
 <option value="">{required?'Choose a college':'Independent student'}</option>
 {(data||[]).map((c:R)=><option value={c.id} key={c.id}>{c.name} · {c.city} ({c.code})</option>)}
 </select><small>{!data?'Loading colleges…':!data.length?'No colleges registered yet.':'Your selected college and Super Admin can review your name and email.'}</small></label>
}
function JoinCollege({update}:{update:(m:R)=>void}){
 const [busy,setBusy]=useState(false),[error,fail]=useState('');
 return <details className="panel joinCollege"><summary>Join a registered college</summary>
 <p>Your profile will be preserved. Workspace access pauses until approval.</p>
 <form onSubmit={async e=>{e.preventDefault();setBusy(true);try{update(await api('/membership',fields(e)))}catch(e){fail(explain(e))}finally{setBusy(false)}}}>
 <CollegeField required/>{error&&<ErrorText error={error}/>}<button className="primary" disabled={busy}>Request approval</button></form></details>
}
function Membership({me,setMe,logout}:{me:R,setMe:(m:R)=>void,logout:()=>void}){
 const [err,fail]=useState(''),[busy,wait]=useState(false);
 const m=me.membership,pending=m.status==='Pending';
 async function refresh(body?:R){
  wait(true);fail('');
  try{setMe(await (body?api('/membership',body):api('/me')))}catch(e){fail(explain(e))}finally{wait(false)}
 }
 return <main className="auth"><Logo/><section className="panel joinStatus">
 <small className="eyebrow">College registration</small>
 <h1>{pending?'Awaiting approval':'Request declined'}</h1>
 <strong>{m.name} · {m.code}</strong>
 <p>{pending?'Your request has been sent. Check back after the college reviews it.':m.reason}</p>
 {!pending&&<form onSubmit={e=>{e.preventDefault();refresh(fields(e))}}><CollegeField required/><button className="primary" disabled={busy}>Send new request</button></form>}
 {err&&<ErrorText error={err}/>}
 <button className={pending?'primary':'secondary'} disabled={busy} onClick={()=>refresh()}>Check status</button>
 <button className="text-button" onClick={logout}>Sign out</button></section></main>
}
function AdminWorkspace({me,page,go}:{me:R,page:string,go:(p:string)=>void}){
 const all=me.role==='SUPER_ADMIN';
 const {data,error,reload}=useData('/admissions');
 const [search,filter]=useState(''),[college,choose]=useState(''),[status,setStatus]=useState(page==='Students'?'Approved':'Pending');
 const [form,create]=useState(false),[reject,select]=useState(''),[busy,wait]=useState(false),[err,fail]=useState(''),[note,notify]=useState('');
 const [link,setLink]=useState(''),[copyStatus,setCopyStatus]=useState('');
 async function send(url:string,d:R,message:string){
  wait(true);fail('');notify('');
  try{
   const result=await api(url,d);
   setLink(result.activationPath?window.location.origin+result.activationPath:'');
   setCopyStatus('');
   notify(result.delivery==='manual'?(url.endsWith('/invite')?'New setup link created. Email unavailable.':'College registered. Email unavailable.'):message);
   select('');create(false);await reload()}catch(e){fail(explain(e))}finally{wait(false)}
 }
 if(!data)return error?<><ErrorText error={error}/><button className="secondary" onClick={reload}>Retry</button></>:<p>Loading administration…</p>;
 const colleges:R[]=data.colleges,requests:R[]=data.requests;
 const count=(s:string)=>requests.filter(r=>r.status===s).length;
 const match=(s:string)=>s.toLowerCase().includes(search.toLowerCase().trim());
 const visible=requests.filter(r=>(!college||r.college_id===college)&&r.status===status&&match([r.name,r.email,r.college,r.code].join(' ')));
 const head=page==='Dashboard'?(all?'College administration':me.college):page;
 return <div className="admission">
 <header><div><small className="eyebrow">{all?'Super Admin':'College Admin'}{me.name?.toLowerCase()!==(all?'super admin':'college admin')?' · '+me.name:''}</small><h1>{head}</h1></div>
 <div><button className="secondary" onClick={()=>reload().catch(e=>fail(explain(e)))}>Refresh</button>
 {all&&['Dashboard','Colleges'].includes(page)&&<button className="primary" onClick={()=>{create(!form);setLink('');notify('');fail('')}}>{form?'Cancel':'Register college'}</button>}</div></header>
 {note&&<p role="status" className="profileNotice">{note}</p>}{all&&link&&<section className="panel" aria-label="Private invitation">
  <h2>Share the setup link</h2>
  <p>Send this link privately to the college administrator. It works once within 24 hours.</p>
  <input aria-label="Private setup link" readOnly value={link} onFocus={e=>e.target.select()} style={{width:'100%',minWidth:0,marginBottom:12}}/>
  <button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopyStatus('Link copied.')}catch{setCopyStatus('Select the link above and copy it manually.')}}}>Copy link</button>{' '}
  <button className="secondary" onClick={()=>{setLink('');notify('')}}>Dismiss</button>
  <span role="status">{copyStatus}</span>
 </section>}{(error||err)&&<ErrorText error={error||err}/>}
 {all&&form&&<form className="panel enroll" onSubmit={e=>{e.preventDefault();send('/admin/colleges',fields(e),'College registered. A setup link was sent to the administrator.') }}>
 <h2>Register college</h2>
 <Field label="College name" name="name" maxLength={160} required/>
 <Field label="College code" name="code" minLength={2} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9\-]+" required/>
 <Field label="City" name="city" maxLength={100} required/>
 <Field label="Administrator name" name="contact" maxLength={100} required/>
 <Field label="Administrator email" type="email" name="email" required/>
 <button className="primary" disabled={busy}>Register and send invitation</button></form>}
 {page==='Dashboard'&&<div className="adminStats">
 {[(all?['Colleges',colleges.length,'Colleges']:['Requests',requests.length,'Requests']),['Pending',count('Pending'),'Requests'],['Approved',count('Approved'),'Students'],['Rejected',count('Rejected'),'']].map(([label,num,to])=><button className="panel" key={label} onClick={()=>to?go(String(to)):setStatus('Rejected')}><span>{label} ↗</span><strong>{num}</strong></button>)}</div>}
 {page==='Dashboard'&&<section className="panel adminPulse"><div><small className="eyebrow">Admissions</small><h2>{count('Pending')} awaiting review</h2><progress aria-label="Requests reviewed" value={requests.length-count('Pending')} max={requests.length||1}/><p>{requests.length-count('Pending')} of {requests.length} reviewed</p></div><div><small className="eyebrow">Recruitment</small><h2>Campus drives</h2><button className="secondary" onClick={()=>go('Placements')}>Manage placements →</button></div></section>}
 {all&&page==='Colleges'?<section className="panel registry">
 <input aria-label="Search colleges" placeholder="Search by college, code or city" value={search} onChange={e=>filter(e.target.value)}/>
 {colleges.filter(c=>match([c.name,c.code,c.city].join(' '))).map(c=><article key={c.id}><div><strong>{c.name}</strong><small>{c.code} · {c.city}</small></div><div>{c.contact}<small>{c.email}</small></div>
 <span className="state">{c.activated?'Active':'Invited'}</span>
 {!c.activated&&<button className="secondary" disabled={busy} onClick={()=>send('/admin/colleges/'+c.id+'/invite',{},'New activation link sent.')}>Resend invitation</button>}</article>)}
 {!colleges.some(c=>match([c.name,c.code,c.city].join(' ')))&&<p className="empty">No matching colleges.</p>}</section>:
 all&&page==='Students'?<Admin page="Students"/>:
 <section className="panel registry"><h2>{page==='Students'?'Approved students':'Student requests'}</h2>
 <div className="adminFilters"><input aria-label="Search students" placeholder="Search name or email" value={search} onChange={e=>filter(e.target.value)}/>
 {all&&<select aria-label="Filter by college" value={college} onChange={e=>choose(e.target.value)}><option value="">All colleges</option>{colleges.map(c=><option key={c.id} value={c.id}>{c.name} · {c.code}</option>)}</select>}
 {page!=='Students'&&<select aria-label="Review status" value={status} onChange={e=>setStatus(e.target.value)}>{['Pending','Approved','Rejected'].map(s=><option key={s}>{s}</option>)}</select>}</div>
 {visible.map(r=><article key={r.id}>
 <div><strong>{r.name}</strong><small>{r.email}</small></div><div>{r.college}<small>{r.code} · {new Date(r.requested_at).toLocaleDateString('en-IN')}</small></div>
 {status==='Pending'?<div className="decision"><button className="primary" disabled={busy} onClick={()=>send('/admissions/'+r.id,{status:'Approved'},'Approved '+r.name)}>Approve</button>
 <button className="secondary" disabled={busy} onClick={()=>select(reject===r.id?'':r.id)}>{reject===r.id?'Cancel':'Reject'}</button></div>:<div><span className="state">{r.status}</span><small>{r.reason||[r.course,r.graduation_year].filter(Boolean).join(' · ')}</small></div>}
 {reject===r.id&&status==='Pending'&&<form onSubmit={e=>{e.preventDefault();send('/admissions/'+r.id,{...fields(e),status:'Rejected'},'Request declined.')}}><Field name="reason" label="Reason shown to student" maxLength={300} required/><button className="secondary" disabled={busy}>Confirm rejection</button></form>}
 </article>)}
 {!visible.length&&<p className="empty">No {status.toLowerCase()} requests.</p>}</section>}
 </div>
}

function menu(role:string){
 if(role==='SUPER_ADMIN')return ['Dashboard','Colleges','Requests','Students','Placements','Coding'];
 if(role==='COLLEGE_ADMIN')return ['Dashboard','Requests','Students','Placements'];
 return ['Dashboard','Coding','Placements','Profile'];
}
const stages=['Applied','Shortlisted','Interview','Selected','Rejected'];
const when=(date:string)=>new Date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
function Placements({me}:{me:R}){
 const admin=me.role!=='STUDENT',owner=me.role==='SUPER_ADMIN';
 const [data,set]=useState<R>(),[error,fail]=useState(''),[note,say]=useState(''),[busy,wait]=useState(false);
 const [query,search]=useState(''),[filter,choose]=useState(''),[mine,track]=useState(false),[create,show]=useState(false);
 const [selected,select]=useState(''),[review,edit]=useState<R>(),[candidate,find]=useState(''),[stage,restrict]=useState('');
 const seq=useRef(0);
 async function refresh(){
  const n=++seq.current;
  try{
   if(!data&&!(await api('/features')).placements)throw new UserNotice('Placements will be available after the server update.');
   const result=await api(admin?'/admin/placements':'/drives');
   if(n===seq.current){set(admin?result:{drives:result});fail('')}
  }catch(e){if(n===seq.current)fail(explain(e))}
 }
 useEffect(()=>{
  if(!data)refresh();
  const check=()=>{if(!document.hidden&&!busy&&!review&&!create)refresh()};
  const timer=setInterval(check,30000);document.addEventListener('visibilitychange',check);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check)}
 },[busy,!!review,create,!!data]);
 async function send(path:string,body:R,msg:string){
  if(busy)return;
  wait(true);fail('');say('');
  try{await api(path,body);show(false);edit(undefined);say(msg);if(!admin){track(true);search('');choose('')}await refresh()}
  catch(e){fail(explain(e))}finally{wait(false)}
 }
 const drives:R[]=data?.drives||[],apps:R[]=data?.applications||[];
 const applied=drives.filter(d=>d.status),open=drives.filter(d=>admin?d.accepting:!d.status);
 const matches=(...values:string[])=>values.join(' ').toLowerCase().includes(query.trim().toLowerCase());
 const rows=drives.filter(d=>(admin||!!d.status===mine)&&(!filter||d.type===filter)&&matches(d.company,d.title,d.location,d.campus));
 const drive=drives.find(d=>d.id===selected);
 const applicants=apps.filter(a=>a.drive_id===selected&&(!stage||stage===a.status)&&[a.name,a.email,a.course].join(' ').toLowerCase().includes(candidate.trim().toLowerCase()));
 function pick(id:string){select(id);find('');restrict('');edit(undefined);say('');show(false)}
 return <section className="placements">
 <div className="plHead"><div><small className="eyebrow">{admin?(owner?'All campuses':me.college):me.name}</small>
 <h1>Placements</h1></div><div><button disabled={busy} className="secondary" onClick={()=>refresh()}>Refresh</button>
 {admin&&data&&<button disabled={busy} className="primary" onClick={()=>{pick('');show(!create)}}>{create?'Cancel':'New drive'}</button>}</div></div>
 {error&&<ErrorText error={error}/>}{note&&<p role="status" className="profileNotice">{note}</p>}
 {!data&&!error&&<p>Loading drives…</p>}
 {data&&<>
 {create&&<form className="panel plForm" onSubmit={e=>{e.preventDefault();const f=fields(e);send('/admin/drives',{...f,collegeId:f.collegeId==='public'?null:f.collegeId||null},'Drive published.');search('');choose('')}}>
 <h2>Publish a drive</h2>
 {owner&&<label>Audience<select required name="collegeId" defaultValue=""><option value="" disabled>Choose audience</option>
 <option value="public">All students</option>{data.colleges.map((c:R)=><option key={c.id} value={c.id}>{c.name} · {c.code}</option>)}</select></label>}
 <Field label="Company" name="company" required maxLength={100}/><Field label="Job title" name="title" required maxLength={120}/>
 <Field label="Location" name="location" required maxLength={100}/><label>Job type<select name="type"><option>Internship</option><option>Full-time</option></select></label>
 <Field label="Apply by (IST)" name="deadline" type="date" required min={new Date(Date.now()+19800000).toISOString().slice(0,10)}/>
 <label className="wide">Description, eligibility and compensation<textarea name="description" rows={5} required maxLength={4000}/></label>
 <button className="primary" disabled={busy}>Publish drive</button></form>}
 {!create&&!drive&&<>
 <div className="plTabs">{admin?<strong>{open.length} open · {apps.length} applications</strong>:['Open drives','My applications'].map((t,i)=><button key={t} aria-pressed={mine===!!i} onClick={()=>{track(!!i);search('');choose('');say('')}}>{t} · {i?applied.length:open.length}</button>)}<small>Updates every 30s</small></div>
 <div className="plTools"><input aria-label="Search drives" placeholder="Search company, role or location" value={query} onChange={e=>search(e.target.value)}/>
 <select aria-label="Job type" value={filter} onChange={e=>choose(e.target.value)}><option value="">All types</option><option>Internship</option><option>Full-time</option></select></div>
 {!rows.length&&<p className="panel">{query||filter?'No matching drives.':mine?'Your applications will appear here.':'No drives available yet.'}</p>}
 {rows.map(d=><article className="panel plRow" key={d.id}>
 <div className="plMark">{d.company.slice(0,2).toUpperCase()}</div><div><strong>{d.title}</strong><p>{d.company} · {d.location} · {d.type}</p>
 <small>{d.campus||'All students'} · {d.applied_at?'Applied '+when(d.applied_at):'Deadline '+when(d.deadline)+' IST'}</small>
 {d.next_step&&<p className="plNote">{d.next_step}</p>}</div>
 <div>{admin?<small>{d.accepting?'Open':'Closed'} · {apps.filter(a=>a.drive_id===d.id).length} applicants</small>:d.status&&<span className="state">{d.status}</span>}
 <button className="secondary" onClick={()=>pick(d.id)}>{admin?'Manage':'View details'}</button></div></article>)}
 </>}
 {drive&&<>
 <button className="text-button" disabled={busy} onClick={()=>pick('')}>← Back to list</button>
 <article className="panel plDetail"><small className="eyebrow">{drive.company} · {drive.type}</small><h2>{drive.title}</h2>
 <p>{drive.location} · {drive.campus||'All students'} · Deadline {when(drive.deadline)} IST</p>
 <p className="plNote">{drive.description}</p>
 {admin?drive.accepting?<button className="secondary" disabled={busy} onClick={()=>{if(confirm('Stop accepting applications? Existing applications will stay available.'))send('/admin/drives/'+drive.id+'/close',{},'Drive closed.')}}>Close drive</button>:<strong>Closed</strong>:
 drive.status?<><strong>{drive.status} · Applied {when(drive.applied_at)}</strong><p className="plNote">{drive.next_step}</p></>:
 <><p>Applying shares your name, email, course, college and graduation year with the placement team.</p>
 <button className="primary" disabled={busy} onClick={()=>{select('');send('/drives/'+drive.id+'/apply',{},'Application submitted.')}}>Apply now</button></>}
 </article>
 {admin&&<><h2>Applicants</h2><div className="plTools"><input aria-label="Search applicants" placeholder="Search name, email or course" value={candidate} onChange={e=>find(e.target.value)}/>
 <select aria-label="Filter by stage" value={stage} onChange={e=>restrict(e.target.value)}><option value="">All stages</option>{stages.map(s=><option key={s}>{s}</option>)}</select></div>
 {!applicants.length&&<p>No matching applications.</p>}
 {applicants.map(a=><article className="panel plReview" key={a.id}><div className="plHead"><div><strong>{a.name}</strong><p>{a.email}</p><small>{[a.college,a.course,a.graduation_year,when(a.created_at)].filter(Boolean).join(' · ')}</small></div>
 <button className="secondary" disabled={busy} onClick={()=>edit(review?.id===a.id?undefined:a)}>{a.status} · Review</button></div>
 {review&&review.id===a.id&&<form onSubmit={e=>{e.preventDefault();send('/admin/applications/'+a.id,{...fields(e),revision:review.revision},'Student updated.')}}>
 <label>Stage<select name="status" defaultValue={review.status}>{stages.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Message to student<textarea name="nextStep" maxLength={500} defaultValue={review.next_step||''} placeholder="Interview time, venue or next steps"/></label>
 <button className="primary" disabled={busy}>Save update</button></form>}</article>)}</>}
 </>}
 </>}
 </section>
}

function PasswordSettings(){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;
  const {currentPassword,newPassword,repeat}=fields(e);
  if(repeat!==newPassword){setError('Passwords must match.');return}
  setBusy(true);setError('');
  try{
   await api('/account/password',{currentPassword,newPassword});
   sessionStorage.removeItem('resume');sessionStorage.removeItem('practice');
   window.location.replace('/?changed=1#login');
  }catch(e){setError(explain(e));setBusy(false)}
 }
 return <details className="panel accountSettings"><summary>Change password</summary>
 <p>Changing your password signs you out on all devices.</p>
 <form onSubmit={submit}>
 <Field type="password" label="Current password" name="currentPassword" autoComplete="current-password" required/>
 <Field type="password" label="New password" name="newPassword" autoComplete="new-password" minLength={8} required/>
 <Field type="password" label="Repeat new password" name="repeat" autoComplete="new-password" required/>
 {error&&<ErrorText error={error}/>}<button className="primary" disabled={busy}>Save new password</button>
 </form></details>
}
export default function App(){
 const {data:features}=useData('/features');
 const [me,setMe]=useState<R|null>(null),[loading,setLoading]=useState(true),[mode,setMode]=useState('home'),[page,changePage]=useState('Dashboard'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[key,setKey]=useState(''),[notice,setNotice]=useState('');
 const signup=mode==='signup',forgot=mode==='forgot',reset=mode==='reset';
 function open(m:string){
  window.scrollTo(0,0);
  setMode(m);setError('');setNotice('');
  if(m!=='reset')setKey('');
  if(m!=='reset')history.pushState(null,'',m==='home'?'/':'/#'+m)
 }
 function setPage(name:string){
  changePage(name);setError('');
  if(location.hash!=='#'+name.toLowerCase())history.pushState(null,'','/#'+name.toLowerCase())
 }
 useEffect(()=>{
  function route(){
   const slug=location.hash.slice(1);
   if(slug.startsWith('reset=')){
    setKey(slug.slice(6));history.replaceState(null,'','/');setMe(null);open('reset');setLoading(false);return
   }
   setMode(['login','signup','forgot'].includes(slug)?slug:'home');
   const changed=location.search==='?changed=1'&&slug==='login';
   if(changed)history.replaceState(null,'','/#login');
   setNotice(changed?'Password changed. Sign in to continue.':'');setError('');
   api('/me').then(user=>{
    const pages=menu(user.role);
    changePage(pages.find(p=>p.toLowerCase()===slug)||'Dashboard');
    setMe(user)
   }).catch(()=>{setMe(null);if(['profile','dashboard','coding'].includes(slug))setMode('login')}).finally(()=>setLoading(false))
  }
  route();window.addEventListener('popstate',route);
  return()=>window.removeEventListener('popstate',route)
 },[]);
 async function auth(e:FormEvent<HTMLFormElement>){
 e.preventDefault();setBusy(true);setError('');setNotice('');
 const d=fields(e);
 try{
 if(signup&&!String(d.name).trim())throw new UserNotice('Enter your full name.');
 if(signup||reset){
  const password=String(d.password);
  if(!password.trim()||Array.from(password).length<8||new TextEncoder().encode(password).length>72)throw new UserNotice('Use at least 8 characters and no more than 72 UTF-8 bytes.');
  if(d.password!==d.confirm)throw new UserNotice('Passwords must match.');
  delete d.confirm;
  if(!d.collegeId)delete d.collegeId;
 }
 await api('/'+mode,reset?{token:key,password:d.password}:d);
 if(forgot){setNotice('If an account exists, check your inbox for a link valid for 15 minutes.');return}
 if(reset){setKey('');open('login');setNotice('Password changed. Sign in to continue.');return}
 const user=await api('/me');setMe(user);
 const dest=sessionStorage.getItem('destination');sessionStorage.removeItem('destination');
 setPage(user.role==='STUDENT'?(sessionStorage.getItem('practice')?'Coding':dest||'Dashboard'):'Dashboard');
 }catch(e){setError(explain(e))}finally{setBusy(false)}}
 async function logout(){try{await api('/logout',{});setMe(null);open('login');sessionStorage.removeItem('practice');sessionStorage.removeItem('resume');changePage('Dashboard')}catch(e){setError(explain(e))}}
 if(loading)return <main className="center"><Logo/></main>;
 if(!me&&mode==='home')return <Home open={open}/>;
 if(!me)return <main className="auth entry"><div className="entryStory"><button className="brand-button" aria-label="Home" onClick={()=>open('home')}><Logo/></button>
 <div className="entryPitch"><small className="eyebrow">Codevia · Student workspace</small>
 <h2>{forgot||reset?'Get back to':signup?'Start building':'Pick up where'}<br/><em>{forgot||reset?'your workspace.':signup?'your skills.':'you left off.'}</em></h2>
 <p>{forgot||reset?'Use your registered email to recover your account.':'Practise coding, save your work and follow your weekly progress.'}</p>
 <span aria-hidden="true">✳</span></div></div>
 <section key={mode} className="auth-card accountForm">
 <h1>{signup?'Create an account':forgot?'Forgot password?':reset?'Set a new password':'Sign in'}</h1>
 <p className="authHint">{signup?'Use an email you can access.':forgot?(features?.emailRecovery===false?'Account recovery':'Enter your registered email to get a reset link.'):reset?'Changing your password signs you out on all devices.':'Welcome back to Codevia.'}</p>
 {forgot&&features?.emailRecovery===false?<p className="profileNotice">Email recovery is unavailable. If you’re signed in on another device, open Profile → Change password. Otherwise contact your college administrator for help.</p>:<form onSubmit={auth} aria-busy={busy}>
 {signup&&<Field label="Full name" name="name" placeholder="Your full name" autoComplete="name" required maxLength={100}/>}
 {!reset&&<Field label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" maxLength={254} required/>}
 {signup&&<CollegeField/>}
 {!forgot&&<PasswordField fresh={signup||reset}/>}
 {(signup||reset)&&<PasswordField confirm fresh/>}
 {mode==='login'&&<button type="button" disabled={busy} className="text-button" onClick={()=>open('forgot')}>Forgot password?</button>}
 {reset&&<button type="button" className="text-button" disabled={busy} onClick={()=>open('forgot')}>Request a new link</button>}
 {error&&<ErrorText error={error}/>}{notice&&<p role="status">{notice}</p>}
 <button disabled={busy} className="primary">{busy?'Please wait…':signup?'Create account':forgot?notice?'Send another link':'Send reset link':reset?'Reset password':'Sign in'}</button></form>}
 <p>{mode==='login'?'New to Codevia? ':signup?'Already registered? ':''}<button disabled={busy} className="text-button" onClick={()=>open(mode==='login'?'signup':'login')}>{mode==='login'?'Create account':'Sign in'}</button></p></section></main>;
 if(me.role==='STUDENT'&&['Pending','Rejected'].includes(me.membership?.status))return <Membership me={me} setMe={setMe} logout={logout}/>;
 if(me.role==='STUDENT'&&!me.onboarding_complete)return <main className="auth"><Logo/><section className="auth-card onboarding studentCard"><ProfileForm me={me} onSaved={r=>{setMe(r);setPage('Profile')}} onboarding/><button className="text-button" onClick={logout}>Sign out</button></section></main>;
 const admin=me.role!=='STUDENT';
 return <div className={admin?"shell-new adminShell":"shell-new"}><header className="top"><div className="top-inner"><button className="brand brand-button" onClick={()=>setPage('Dashboard')}><Logo/></button><nav aria-label="Main navigation">{admin&&<small className="eyebrow">{me.role==="SUPER_ADMIN"?"Platform admin":"College admin"}</small>}{menu(me.role).map(n=><button key={n} onClick={()=>{setPage(n);setError('');}} className={page===n?'active':''} aria-current={page===n?'page':undefined}>{admin&&<Icon i={({Dashboard:4,Students:2,Colleges:1,Requests:3,Coding:0,Placements:5} as R)[n]}/>}{n==='Coding'?(admin?'Problems':'Coding practice'):n}</button>)}</nav><div className="account"><span className="avatar" title={me.name}>{me.name?.[0]?.toUpperCase()||'R'}</span><button className="text-button" onClick={logout}>Sign out</button></div></div></header>
 <main key={page} className={'main '+(page==='Coding'?'coding-main':'')}>{error&&<ErrorText error={error}/>}
 {page==="Placements"?<Placements me={me}/>:admin?(page==="Coding"&&me.role==="SUPER_ADMIN"?<Admin page={page}/>:<AdminWorkspace me={me} page={page} go={setPage}/>):<><div className="overview"><Side page={page} go={setPage}/><div className="workspaceMain">{page==='Dashboard'?<Dashboard me={me} go={setPage}/>:page==='Coding'?<Coding/>:<section className="profileView"><h1>Profile</h1><ProfileHeader me={me}/>{!me.membership?.status&&<JoinCollege update={setMe}/>}<ProfileForm me={me} onSaved={setMe}/><PasswordSettings/></section>}</div></div><Footer go={setPage}/></>}</main></div>
}
function Field({label,...props}:R){return <label>{label}<input {...props}/></label>}
function ErrorText({error}:{error:string}){return <p role="alert" className="error">{error}</p>}
const sections=[
 [['name','Full name'],['city','City'],['bio','About you']],
 [['college','College'],['course','Course'],['specialty','Specialisation'],['graduationYear','Graduation year']],
 [['experience','Coding experience'],['skills','Skills'],['goal','Learning goal'],['weekly','Weekly target (problems)']],
 [['github','GitHub URL'],['portfolio','Portfolio URL']]
];
const titles=['About you','Location','Education','Coding goals','Your work','Review profile'];
const prompts=['Confirm your contact details.','Choose the post office that serves your area.','Tell us about your current course.','Choose your skills and a realistic weekly target.','These fields are optional. You can add them later.','Check each section before saving.'];
const sectionNames=['Personal details','Location','Education','Skills & goals','About & links'];
function ProfileHeader({me}:{me:R}){
 const initials=me.name.trim().split(/\s+/).slice(0,2).map((part:string)=>Array.from(part)[0]).join('').toUpperCase();
 const percent=completion(me);
 return <header className="identity">
  <div className="identityArt" aria-hidden="true"><span>{initials}</span></div>
  <div className="identityText"><h2>{me.name}</h2><p>{[me.course,me.college].filter(Boolean).join(' · ')||me.email}</p>
   <small>{[me.city,me.state].filter(Boolean).join(', ')}</small></div>
  <div className="profileMeter"><span>Profile complete <b>{percent}%</b></span><progress aria-label="Profile completion" max="100" value={percent}/></div>
 </header>
}
function ProfileCards({groups,v,me,go}:{groups:string[][][],v:R,me:R,go:(index:number)=>void}){
 return <div className="profileCards">{[0,2,3,1,4].map(i=>{
  const rows=i===0?[...groups[i],['email','Email']]:groups[i];
  return <section key={i} className={'profileBlock section'+i}>
   <header><span><Icon i={[2,3,5,0,4][i]}/></span><h2>{sectionNames[i]}</h2>
   <button type="button" aria-label={'Edit '+sectionNames[i]} onClick={()=>go(i)}>Edit</button></header>
   <dl>{rows.map(([key,label])=>{
    const value=key==='email'?me.email:v[key]==='Other'?v[key+'Other']:v[key];
    const link=['github','portfolio'].includes(key)&&typeof value==='string'&&value.startsWith('https://');
    return <div key={key}><dt>{label}</dt><dd>{!value||value.length===0?<small>Not added</small>:Array.isArray(value)?<div className="skillPills">{value.map(x=><span key={x}>{x}</span>)}</div>:link?<a href={value} target="_blank" rel="noopener noreferrer">{value.replace(/^https?:\/\//,'')} ↗</a>:key==='weekly'?value+' problems':key==='mobile'?'+91 '+value:value}</dd></div>
   })}</dl>
  </section>
 })}</div>
}
function ProfileForm({me,onSaved,onboarding=false}:{me:R,onSaved:(r:R)=>void,onboarding?:boolean}){
 const {data:options,error:optionsError,reload}=useData('/setup/options');
 const draft=me.setup_draft?JSON.parse(me.setup_draft):{};
 const [step,move]=useState<number>(draft.version===2&&Number.isInteger(draft.step)&&draft.step>=0&&draft.step<=5?draft.step:0);
 const [v,set]=useState<R>(()=>({...me,graduationYear:me.graduation_year,enrollmentYear:me.enrollment_year,localityType:me.locality_type, ...draft.values,college:me.membership?.name||draft.values?.college||me.college,
  skills:Array.isArray(draft.values?.skills)?draft.values.skills:(draft.values?.skills||me.skills||'').split(', ').filter(Boolean),
  interests:draft.values?.interests||(me.interests||'').split(', ').filter(Boolean),setup_draft:undefined,id:undefined,email:undefined,role:undefined,onboarding_complete:undefined}));
 const [offices,list]=useState<R[]>([]),[lookup,status]=useState(''),[error,fail]=useState(''),[busy,wait]=useState(false),[confirmed,confirm]=useState(false),[saved,done]=useState(false),[editing,edit]=useState(onboarding),[retry,again]=useState(0);
 useEffect(()=>{
  if(step!==1||!editing)return;
  list([]);status('');
  if(!/^[1-9][0-9]{5}$/.test(v.pin||''))return;
  let valid=true;status('Looking up PIN…');
  const timer=setTimeout(()=>api('/setup/postal/'+v.pin).then(rows=>{
   if(!valid)return;list(rows);status(rows.length?'':'No matching post office. Check your PIN.');
   if(rows.length===1&&!v.office)chooseOffice(rows[0])
  }).catch(()=>{if(valid)status('Lookup unavailable. Retry below.')}),250);
  return()=>{valid=false;clearTimeout(timer)}
 },[v.pin,step,editing,retry]);
 useEffect(()=>{if(editing){document.querySelector('.studentSetup')?.scrollIntoView({block:'start'});}},[step,editing]);
 useEffect(()=>{
  if(!options)return;
  set(old=>{
   const patch:R={};
   for(const key of ['course','specialty'])if(old[key]&&!options.lists[key].includes(old[key])){patch[key+'Other']=old[key];patch[key]='Other'}
   for(const key of ['goal','experience'])if(!options.lists[key].includes(old[key]))patch[key]='';
   patch.skills=old.skills.filter((x:string)=>options.lists.skills.includes(x));
   return {...old,...patch}
  })
 },[options]);
 const [snapshot,remember]=useState<R>({});
 const direct=!onboarding&&Boolean(me.pin);
 function patch(x:R){set(old=>({...old,...x}));fail('');confirm(false);done(false)}
 function chooseOffice(o:R){patch({...o,city:o.office.replace(/\s+[BHS]\.?O\.?.*$/i,'').trim()})}
 function go(n:number){if(!editing)remember(v);move(n);fail('');confirm(false);edit(true)}
 if(!options)return optionsError?<button className="secondary" onClick={reload}>Retry loading form</button>:<p>Loading profile…</p>;
 const year=options.year,lists=options.lists;
 const range=(a:number,b:number)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>String(a+i));
 const groups=[
  [['name','Full name'],['mobile','Mobile number']],
  [['pin','PIN code'],['office','Post office'],['taluk','Taluk'],['district','District'],['state','State'],['localityType','Area type'],['city','City or village']],
  [['college','College'],['university','University / board'],['course','Course'],['specialty','Specialisation'],['enrollmentYear','Admission year'],['graduationYear','Graduation year'],['semester','Semester']],
  [['experience','Coding experience'],['goal','Learning goal'],['skills','Skills'],['interests','Interests'],['weekly','Weekly target']],
  [['bio','About me'],['github','GitHub URL'],['portfolio','Portfolio URL']]
 ];
 function input(k:string,label:string,props:R={}){
  return <label>{label}<input required maxLength={100} {...props} value={v[k]??''} onChange={e=>patch({[k]:e.target.value})}/></label>
 }
 function select(k:string,label:string,items:string[]=lists[k]){
  return <label>{label}<select required value={v[k]??''} onChange={e=>patch({[k]:e.target.value,...(k==='enrollmentYear'?{graduationYear:'',semester:''}:k==='graduationYear'?{semester:''}:{})})}><option value="">Select</option>{items.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
 }
 function checks(k:string,label:string){
  return <fieldset className="pick"><legend>{label} · Select one or more</legend>{lists[k].map((x:string)=><label key={x}><input type="checkbox" checked={v[k].includes(x)} onChange={e=>patch({[k]:!e.target.checked?v[k].filter((a:string)=>a!==x):x==='New to coding'?[x]:[...v[k].filter((a:string)=>a!=='New to coding'),x]})}/>{x}</label>)}</fieldset>
 }
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;wait(true);fail('');
  try{
   if(step<5&&!direct){
    if(onboarding)await api('/setup',{version:2,step:step+1,values:v});
    go(step+1);
   }else{
    const result=await api('/setup/finish',{values:v,confirmed:direct||confirmed});
    onSaved(result);edit(false);done(true);confirm(false)
   }
  }catch(err){fail(explain(err))}finally{wait(false)}
 }
 const summary=<div className="summaryGrid">{groups.map((group,i)=><section key={i}><h3>{titles[i]}<button className="text-button" type="button" onClick={()=>go(i)}>Edit</button></h3>
 {group.map(([k,label])=>{const value=v[k]==='Other'?v[k+'Other']:Array.isArray(v[k])?v[k].join(', '):v[k];return value?<div key={k}><small>{label}</small><span>{value}</span></div>:null})}</section>)}</div>;
 if(!editing)return <>{saved&&<p className="profileNotice" role="status">Profile saved.</p>}<ProfileCards groups={groups} v={v} me={me} go={go}/></>;
 return <form className="studentSetup" onSubmit={submit}>
 {!direct&&<><div className="setupTop"><small>Step {step+1} of 6</small><small>{onboarding&&step>0?'Previous step saved':'Student profile'}</small></div>
 <div className="segments">{titles.map((t,i)=><i key={t} className={i<=step?'filled':''}/>)}</div></>}
 <div className="setupStep" key={step}><h2>{direct?sectionNames[step]:titles[step]}</h2><p>{prompts[step]}</p>
 <div className="setupFields">
 {step===0&&<>
 {input('name','Full name',{autoComplete:'name',minLength:2})}
 <label>Email<input type="email" readOnly value={me.email}/></label>
 {input('mobile','Mobile number (+91)',{type:'tel',autoComplete:'tel-national',pattern:'[6-9][0-9]{9}',maxLength:10,placeholder:'10 digits',inputMode:'numeric'})}
 </>}
 {step===1&&<>
 <label>PIN code<input autoComplete="postal-code" inputMode="numeric" required pattern="[1-9][0-9]{5}" maxLength={6} value={v.pin||''} onChange={e=>patch({pin:e.target.value.replace(/[^0-9]/g,''),office:'',taluk:'',district:'',state:'',city:''})}/></label>
 {lookup&&<p role="status">{lookup} {lookup.startsWith('Lookup unavailable')&&<button type="button" className="text-button" onClick={()=>again(retry+1)}>Retry</button>}</p>}
 {offices.length>0&&<><label>Post office<select required value={offices.findIndex(o=>o.office===v.office&&o.district===v.district&&o.taluk===v.taluk)<0?'':String(offices.findIndex(o=>o.office===v.office&&o.district===v.district&&o.taluk===v.taluk))} onChange={e=>chooseOffice(offices[Number(e.target.value)])}><option value="" disabled>Choose your post office</option>{offices.map((o,i)=><option key={i} value={i}>{o.office} · {o.taluk||o.district}</option>)}</select></label>
 {v.office&&<><div className="postalInfo">{[v.taluk,v.district,v.state].filter(Boolean).join(' · ')}</div>
 {select('localityType','Area type')}{input('city','City or village',{autoComplete:'address-level2'})}<small>Check the suggested locality and correct it if needed.</small></>}</>}
 </>}
 {step===2&&<>
 {me.membership?.status==='Approved'?<label>College<input readOnly value={me.membership.name}/></label>:input('college','College',{maxLength:160,autoComplete:'organization'})}
 {input('university','University / board',{maxLength:160})}
 {select('course','Course')}{v.course==='Other'&&input('courseOther','Course name')}
 {select('specialty','Specialisation')}{v.specialty==='Other'&&input('specialtyOther','Specialisation name')}
 {select('enrollmentYear','Admission year',range(year-12,year).reverse())}
 {select('graduationYear','Graduation year',v.enrollmentYear?range(+v.enrollmentYear+1,+v.enrollmentYear+6):[])}
 {select('semester','Semester',range(1,Math.min(12,(v.graduationYear-v.enrollmentYear)*2)||0))}
 </>}
 {step===3&&<>{select('experience','Coding experience')}{select('goal','Learning goal')}{checks('skills','Skills')}{checks('interests','Interests')}{select('weekly','Weekly target (problems)',range(1,50))}</>}
 {step===4&&<><label>About me<textarea rows={3} maxLength={1000} value={v.bio||''} onChange={e=>patch({bio:e.target.value})}/></label>
 {input('github','GitHub URL',{type:'url',required:false,maxLength:300,placeholder:'https://github.com/username'})}
 {input('portfolio','Portfolio URL',{type:'url',required:false,maxLength:300,placeholder:'https://'})}</>}
 {step===5&&<>{summary}<label className="verify"><input type="checkbox" required checked={confirmed} onChange={e=>confirm(e.target.checked)}/>I confirm that these details are accurate.</label></>}
 </div></div>
 {error&&<ErrorText error={error}/>}
 <div className="wizardActions">{!onboarding&&<button type="button" className="secondary" disabled={busy} onClick={()=>{set(snapshot);fail('');edit(false);done(false)}}>Cancel</button>}{!direct&&step>0&&<button type="button" className="secondary" disabled={busy} onClick={()=>go(step-1)}>Back</button>}
 <button type="submit" className="primary" disabled={busy||(step===1&&!offices.length)}>{busy?'Saving…':direct?'Save changes':step===5?onboarding?'Finish setup':'Save profile':'Continue'}</button></div>
 </form>
}
function useData(path:string){const [data,setData]=useState<any>(null),[error,setError]=useState('');async function reload(){try{setData(await api(path));setError('');}catch(e){setError(explain(e));}}useEffect(()=>{let active=true;api(path).then(x=>{if(active)setData(x)}).catch(e=>{if(active)setError(explain(e))});return()=>{active=false}},[path]);return {data,error,reload}}
function Dashboard({me,go}:{me:R,go:(n:string)=>void}){
 const {data,error,reload}=useData('/dashboard');
 if(error)return <section><ErrorText error={error}/><button className="secondary" onClick={reload}>Retry</button></section>;
 const recent=data?.recent?.[0],percent=completion(me);
 return <>
 <section><div className="page-heading"><h1>Hi, {me.name.split(' ')[0]}.</h1><p>{me.college||'Independent student'} · {me.course||'Coding practice'}</p></div>
 {error&&<ErrorText error={error}/>}
 <div className="chapter"><div><small className="eyebrow">Weekly goal</small><h2>{me.goal||'Build a coding habit.'}</h2><p>{me.weekly?(data?.this_week??'…')+' of '+me.weekly+' problems solved this week.':'Choose a weekly goal on your profile.'}</p><button className="primary" onClick={()=>go(percent===100?'Coding':'Profile')}>{percent===100?'Start practice':'Update profile'}　→</button></div>
 <div className="ring" style={{background:'conic-gradient(#8983ce '+percent+'%,#dcdcf6 0)'}}><div>{percent}%<small>profile complete</small></div></div></div>
 <div className="metrics">{[['Solved',data?.solved],['Attempted',data?.attempted],['Available problems',data?.problems]].map(([l,v],i)=><button onClick={()=>go('Coding')} className="panel metric" key={l}><span><Icon i={[1,0,4][i]}/>{l}</span><strong>{v??'—'}</strong></button>)}</div>
 <button className="resume panel" onClick={()=>go("Placements")}><Icon i={5}/><span><small>Placements</small><strong>Explore drives · {data?.applications??0} applied</strong></span><b>→</b></button>
 {recent&&<button className="resume panel" onClick={()=>{sessionStorage.setItem('resume',JSON.stringify(recent));go('Coding')}}><Icon/><span><small>Continue practice · {names[recent.language]}</small><strong>{recent.title}</strong></span><b>→</b></button>}
 <section className="panel weeklyHistory">
 <header><div><small className="eyebrow">Last 7 days · IST</small><h2>Practice activity</h2></div>
 <strong>{data?.activity?.filter((day:R)=>day.problems>0).length??'–'} active days</strong></header>
 <div className="dayGrid">{data?.activity?.map((d:R)=><div key={d.day} className={d.problems?'activeDay':''} title={d.day}>
 <span>{new Date(d.day+'T12:00:00Z').toLocaleDateString('en-IN',{weekday:'short',timeZone:'Asia/Kolkata'})}</span><b>{d.problems}</b></div>)}</div>
 <p>Counts problems you edited each day. Only verified submissions count as solved.</p></section>
 <div className="quickLinks"><button className="panel lineLink" onClick={()=>go('Coding')}><Icon/>Browse problems<b>↗</b></button>
 <button className="panel lineLink" onClick={()=>go('Profile')}><Icon i={2}/>My profile<b>↗</b></button></div></section></>
}
function Coding(){const [initial,setInitial]=useState('javascript');useEffect(()=>{
 const resume=sessionStorage.getItem('resume');
 if(resume){try{const last=JSON.parse(resume);if(last?.id&&Object.hasOwn(templates,last.language)){setSelected(last.id);setInitial(last.language)}}catch{}finally{sessionStorage.removeItem('resume')}}
 setQ(sessionStorage.getItem('practice')||'');sessionStorage.removeItem('practice')},[]);const {data,error,reload}=useData('/problems');const [q,setQ]=useState(''),[difficulty,setDifficulty]=useState('All'),[status,setStatus]=useState('All'),[selected,setSelected]=useState<string|null>(null);
 if(selected)return <Workspace key={selected} id={selected} initial={initial} close={()=>{setInitial("javascript");setSelected(null);reload();}}/>;
 const rows=(data||[]).filter((p:R)=>(difficulty==='All'||p.difficulty===difficulty)&&(status==='All'||(status==='Solved'?p.solved:!p.solved))&&(p.title+' '+p.topic).toLowerCase().includes(q.toLowerCase()));
 return <><div className="page-heading"><div><h1>Problems</h1><p className="library-caption">Choose a problem. Your drafts are saved as you type.</p></div><span className="library-progress">{(data||[]).filter((p:R)=>p.solved).length} / {(data||[]).length} solved</span></div><div className="filters"><input aria-label="Search problems" placeholder="Search problems" value={q} onChange={e=>setQ(e.target.value)}/><select aria-label="Difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}>{['All','Easy','Medium','Hard'].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)}>{['All','Solved','Unsolved'].map(x=><option key={x}>{x}</option>)}</select></div>{error&&<ErrorText error={error}/>}<div className="panel table-wrap"><table><thead><tr><th>Status</th><th>Title</th><th>Topic</th><th>Difficulty</th></tr></thead><tbody>{rows.map((p:R,i:number)=><tr key={p.id}><td><span className={p.solved?'solved':'muted'}>{p.solved?'✓':'○'}</span></td><td><button className="problem-link" onClick={()=>setSelected(p.id)}>{i+1}. {p.title}</button></td><td>{p.topic}</td><td><span className={'level '+p.difficulty.toLowerCase()}>{p.difficulty}</span></td></tr>)}</tbody></table>{data&&rows.length===0&&<p className="empty">No matching problems.</p>}{!data&&<p className="empty">Loading problems…</p>}</div></>}
function Workspace({id,close,initial}:{id:string,initial:string,close:()=>void}){
 const {data,error,reload}=useData('/problems/'+id);const {data:capabilities,reload:retryRunner}=useData('/languages');const [lang,setLang]=useState(initial),[drafts,setDrafts]=useState<Record<string,string>>({});const server=capabilities?.execution?.includes(lang)===true;
 const browserMode=lang==='javascript'&&!server&&!!capabilities;
 const canRun=server||browserMode;
 const pending=useRef(Promise.resolve()),saved=useRef<Record<string,string>>({});
 const [pane,showPane]=useState('Problem');
 const [code,setCode]=useState(starter),[input,setInput]=useState(''),[result,setResult]=useState<R|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[err,setErr]=useState(''),[plain,setPlain]=useState(false),[tab,setTab]=useState('Description'),[initialized,setInitialized]=useState(false),[consoleTab,setConsoleTab]=useState('Test cases'),[theme,setTheme]=useState<'vs-dark'|'light'>('vs-dark'),[expanded,setExpanded]=useState(false),[split,setSplit]=useState(43);
 useEffect(()=>{if(data&&!initialized){saved.current=Object.fromEntries((data.drafts||[]).map((d:R)=>[d.language,d.source]));setDrafts(saved.current);setCode((data.drafts||[]).find((d:R)=>d.language===initial)?.source??templates[initial]);setInput(data.examples[0]?.stdin||'');setInitialized(true);}},[data,initialized]);
 async function save(){
  const task=pending.current.catch(()=>{}).then(async()=>{
   if((saved.current[lang]??templates[lang])!==code){
    await api('/draft',{problemId:id,source:code,language:lang});
    saved.current={...saved.current,[lang]:code};
   }
  });
  pending.current=task;
  await task;if(pending.current===task)setMessage('Saved');
 }
 useEffect(()=>{
  if(!initialized)return;
  if((saved.current[lang]??templates[lang])===code){setMessage('Saved');return}
  setMessage('Unsaved');
  const t=setTimeout(()=>save().catch(()=>setMessage('Not saved · retry')),650);
  return()=>clearTimeout(t);
 },[code,initialized,id,lang]);
 async function execute(kind:'sample'|'custom'|'submit'){
  showPane('Tests');setBusy(true);setErr('');setResult(null);setConsoleTab(kind==='submit'?'Submission':'Results');
  try{
   await save();
   if(browserMode){
    const custom=kind==='custom';
    const checked=await practise(code,custom?[{stdin:input}]:data.examples,custom).catch(()=>{throw new UserNotice('Practice stopped. Check your input or reload the editor.')});
    setResult({...checked,practice:true});
   }else{
    setResult(await api(kind==='submit'?'/submit':kind==='sample'?'/run-samples':'/run',{problemId:id,source:code,input,language:lang}));
    if(kind==='submit')reload();
   }
  }catch(e){setErr(explain(e))}finally{setBusy(false)}
 }
 if(error)return <><button className="secondary" onClick={close}>Back</button><ErrorText error={error}/></>;
 if(!data||!initialized)return <p>Loading problem…</p>;
 return <div className="solve-workspace" data-pane={pane}><div className="solve-bar"><button className="solve-quiet" onClick={async()=>{try{await save();close();}catch(e){setErr(explain(e));}}}>← Problems</button><span className="solve-divider"/><strong>{data.title}</strong><span className="solve-save" role="status">{message}</span><label className="split-control">Panel width<input aria-label="Description panel width" type="range" min="30" max="60" value={split} onChange={e=>setSplit(Number(e.target.value))}/></label><button className="solve-quiet fullEditor" onClick={()=>setExpanded(!expanded)}>{expanded?'Show problem':'Expand editor'}</button></div>
 <div className="paneSwitch" role="group" aria-label="Practice panels">{['Problem','Code','Tests'].map(p=><button key={p} aria-pressed={pane===p} onClick={()=>showPane(p)}>{p}</button>)}</div>
 <div className={'solve-grid '+(expanded?'expanded':'')} style={{'--description-width':split+'%'} as CSSProperties}>
 <section className="solve-card solve-description"><div className="solve-tabs" role="tablist" aria-label="Problem details">{['Description','Editorial','Submissions'].map(t=><button role="tab" aria-selected={tab===t} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div><div className="solve-scroll" key={tab}>{tab==='Description'?<><h2>{data.title}</h2><div className="chips"><span className={'level '+data.difficulty.toLowerCase()}>{data.difficulty}</span><span>{data.topic}</span></div><h3>Problem statement</h3><p className="statement">{data.statement}</p><h3>Input</h3><p>{data.input_format}</p><h3>Output</h3><p>{data.output_format}</p><h3>Examples</h3>{data.examples.map((x:R,i:number)=><div className="sample-block" key={i}><span>Example {i+1} · Input</span><pre>{x.stdin}</pre><span>Expected output</span><pre>{x.expected}</pre><button className="solve-quiet" onClick={()=>{setInput(x.stdin);setConsoleTab('Custom input');showPane('Tests');}}>Use as custom input</button></div>)}<h3>Constraints</h3><p>{data.constraints_text}</p>{data.hints&&<details><summary>Hint</summary><p>{data.hints}</p></details>}</>:tab==='Editorial'?<><h2>Editorial</h2><p>{data.editorial||'No editorial available before solving.'}</p></>:<><h2>Submissions</h2>{data.submissions.length?data.submissions.map((s:R)=><div className="submission" key={s.id}><strong className={s.verdict==='Accepted'?'solved':''}>{s.verdict}</strong><span>{s.passed}/{s.total} · {names[s.language]||'JavaScript'}</span></div>):<p>No submissions yet.</p>}</>}</div></section>
 {!expanded&&<div className="panelGrip" role="separator" tabIndex={0} aria-label="Resize problem panel" aria-orientation="vertical" aria-valuenow={split} aria-valuemin={30} aria-valuemax={60}
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const box=e.currentTarget.parentElement!.getBoundingClientRect();setSplit(Math.max(30,Math.min(60,Math.round((e.clientX-box.left)*100/box.width))))}}
 onDoubleClick={()=>setSplit(43)}
 onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setSplit(Math.min(60,Math.max(30,split+(e.key==='ArrowLeft'?-2:2))))}}}/>}
 <div className="solve-right"><section className="solve-card solve-editor"><div className="solve-tool"><span className="codeHeading"><Icon/> Code</span><select className="language-select" aria-label="Programming language" value={lang} disabled={busy} onChange={async e=>{const next=e.target.value;try{await save();setDrafts(d=>({...d,[lang]:code}));setCode(drafts[next]??templates[next]);setLang(next);setResult(null);setErr('');}catch(e){setErr(explain(e));}}}>{Object.entries(names).map(([key,name])=><option value={key} key={key}>{name}</option>)}</select><div className="solve-tool-actions"><button className="solve-quiet" onClick={()=>setTheme(theme==='vs-dark'?'light':'vs-dark')}>{theme==='vs-dark'?'Light theme':'Dark theme'}</button><button className="solve-quiet" onClick={async()=>{try{await navigator.clipboard.writeText(code);setMessage('Copied');}catch{setErr('Clipboard unavailable');}}}>Copy</button><button className="solve-quiet" onClick={()=>{if(window.confirm('Reset your code to the starter template?'))setCode(templates[lang]);}}>Reset</button><button className="solve-quiet" onClick={()=>setPlain(!plain)}>{plain?'Code editor':'Plain text'}</button></div></div><div className={'solve-code '+(theme==='light'?'is-light':'')}>{plain?<textarea className="code-text" aria-label="Source code" value={code} onChange={e=>setCode(e.target.value)} spellCheck={false}/>:<Editor value={code} language={lang} onChange={setCode} height="100%" theme={theme}/>}</div></section>
 <section className="solve-card solve-console"><div className="solve-tabs" role="tablist" aria-label="Execution results">{['Test cases','Custom input','Results','Submission'].map(t=><button role="tab" aria-selected={consoleTab===t} key={t} onClick={()=>setConsoleTab(t)}>{t}</button>)}</div><div key={consoleTab} className="solve-console-body" aria-live="polite">{consoleTab==='Test cases'?data.examples.map((x:R,i:number)=><div className="sample-block compact" key={i}><div><span>Case {i+1} · Input</span><pre>{x.stdin}</pre></div><div><span>Expected</span><pre>{x.expected}</pre></div></div>):consoleTab==='Custom input'?<label>Test input<textarea aria-label="Test input" rows={3} value={input} onChange={e=>setInput(e.target.value)}/></label>:busy?<p>Processing…</p>:result?<>{result.practice&&<p className="practiceLabel">Browser practice · No graded submission</p>}<strong className={result.verdict==='Accepted'?'solved':''}>{result.verdict}</strong>{result.ms!==undefined&&<small> · {result.ms} ms</small>}{result.total!==undefined&&result.error&&<pre>{result.error}</pre>}{result.total!==undefined&&<p>{result.passed} / {result.total} tests passed</p>}{result.cases?.map((c:R,i:number)=><div className="case-result" key={i}><strong>Case {i+1} · {c.verdict}</strong><span>Expected</span><pre>{c.expected}</pre><span>Actual</span><pre>{[c.output,c.error].filter(Boolean).join('\n')||'(No output)'}</pre></div>)}{result.total===undefined&&<pre>{[result.output,result.error].filter(Boolean).join('\n')||'(No output)'}</pre>}</>:<p className="muted">No result yet.</p>}{err&&<ErrorText error={err}/>}</div></section><div className="solve-actions">{pane==='Code'&&err&&<span className="mobileError">{err}</span>}{browserMode&&<span className="exec-note">Browser practice · Samples only</span>}{!canRun&&<span className="exec-note">{capabilities?'Draft only · Use JavaScript to run samples':'Checking runner…'} <button onClick={()=>retryRunner()}>Retry</button></span>}<button className="secondary" onClick={()=>save().catch(e=>setErr(explain(e)))} disabled={busy}>Save</button><button className={browserMode?"primary":"secondary"} onClick={()=>execute(consoleTab==='Custom input'?'custom':'sample')} disabled={busy||!canRun||!code.trim()}>Run code</button>{server&&<button className="primary" onClick={()=>execute('submit')} disabled={busy||!code.trim()}>{busy?'Processing…':'Submit'}</button>}</div></div></div></div>
}
function Admin({page}:{page:string}){const {data,error,reload}=useData('/admin');const [err,setErr]=useState(''),[busy,setBusy]=useState(false),[form,setForm]=useState(false);useEffect(()=>{setForm(false);setErr('');},[page]);async function send(path:string,body:unknown){setBusy(true);setErr('');try{await api(path,body);setForm(false);await reload();}catch(e){setErr(explain(e));}finally{setBusy(false);}}
 if(!data)return <p>{error||'Loading…'}</p>;return <><div className="page-heading"><h1>{page==='Dashboard'?'Super Admin':page==='Coding'?'Problem library':'Student directory'}</h1>{page==='Coding'&&<button className="primary" onClick={()=>setForm(!form)}>{form?'Cancel':page==='Coding'?'New problem':'New drive'}</button>}</div>{err&&<ErrorText error={err}/>}
 {page==='Dashboard'&&<div className="metrics">{[['Students',data.students.length],['Problems',data.problems.length]].map(([l,v])=><div className="panel metric" key={l}><span>{l}</span><strong>{v}</strong></div>)}</div>}
 {page==='Students'&&<SimpleTable headers={['Name','Email','College','Course','Onboarding']} rows={data.students.map((s:R)=>[s.name,s.email,s.college,s.course,s.onboarding_complete?'Complete':'Pending'])}/>}
 {page==='Coding'&&<ProblemManager problems={data.problems} create={form} onClose={()=>setForm(false)} reload={reload}/>}
 </>}
function ProblemManager({problems,create,onClose,reload}:{problems:R[];create:boolean;onClose:()=>void;reload:()=>Promise<void>}){
 const [editing,setEditing]=useState<R|null>(null),[tests,setTests]=useState<R[]>([{input:'',expected:'',hidden:false},{input:'',expected:'',hidden:true}]),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{if(create){setEditing(null);setTests([{input:'',expected:'',hidden:false},{input:'',expected:'',hidden:true}]);setErr('');}},[create]);
 async function edit(id:string){setBusy(true);setErr('');try{const p=await api('/admin/problems/'+id);setEditing(p);setTests(p.tests);onClose();}catch(e){setErr(explain(e));}finally{setBusy(false);}}
 async function change(p:R,status:string){if(!window.confirm(status+' this problem?'))return;setBusy(true);setErr('');try{await api('/admin/problems/'+p.id+'/status',{status});await reload();setNotice('Problem '+status.toLowerCase());}catch(e){setErr(explain(e));}finally{setBusy(false);}}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setErr('');try{await api(editing?'/admin/problems/'+editing.id+'/edit':'/admin/problems',{...fields(e),tests});setEditing(null);onClose();await reload();setNotice('Draft saved. Publish when ready.');}catch(e){setErr(explain(e));}finally{setBusy(false);}}
 const p=editing||{};
 return <>{err&&<ErrorText error={err}/>} {notice&&<p role="status" className="admin-notice">{notice}</p>}{(create||editing)&&<form key={editing?.id||'new'} className="panel form-grid" onSubmit={submit}><h2>{editing?'Edit draft':'New problem draft'}</h2><Field label="Title" name="title" required defaultValue={p.title||''}/><label>Difficulty<select name="difficulty" defaultValue={p.difficulty||'Easy'}>{['Easy','Medium','Hard'].map(x=><option key={x}>{x}</option>)}</select></label><Field label="Topic" name="topic" required defaultValue={p.topic||''}/><label>Statement<textarea name="statement" required defaultValue={p.statement||''}/></label><Field label="Input format" name="inputFormat" required defaultValue={p.input_format||''}/><Field label="Output format" name="outputFormat" required defaultValue={p.output_format||''}/><Field label="Constraints" name="constraints" required defaultValue={p.constraints_text||''}/><label>Hint<textarea name="hints" defaultValue={p.hints||''}/></label><label>Editorial<textarea name="editorial" defaultValue={p.editorial||''}/></label><h3>Test cases</h3>{tests.map((t,i)=><div className="admin-test" key={i}><label>Input {i+1}<textarea value={t.input} onChange={e=>setTests(old=>old.map((x,j)=>j===i?{...x,input:e.target.value}:x))}/></label><label>Expected output {i+1}<textarea value={t.expected} onChange={e=>setTests(old=>old.map((x,j)=>j===i?{...x,expected:e.target.value}:x))}/></label><label className="inline-check"><input type="checkbox" checked={t.hidden} onChange={e=>setTests(old=>old.map((x,j)=>j===i?{...x,hidden:e.target.checked}:x))}/> Hidden test</label>{tests.length>2&&<button type="button" className="secondary" onClick={()=>setTests(old=>old.filter((_,j)=>j!==i))}>Remove test</button>}</div>)}<button type="button" className="secondary" disabled={tests.length>=10} onClick={()=>setTests(old=>[...old,{input:'',expected:'',hidden:true}])}>Add test case</button><div className="admin-actions"><button className="primary" disabled={busy}>Save draft</button><button type="button" className="secondary" onClick={()=>{setEditing(null);onClose();}}>Cancel</button></div></form>}
 <SimpleTable headers={['Title','Difficulty','Status','Actions']} rows={problems.map(p=>[p.title,p.difficulty,p.status,<div className="admin-actions" key={p.id}>{p.status==='Draft'&&<button className="secondary" disabled={busy} onClick={()=>edit(p.id)}>Edit</button>}<button className="secondary" disabled={busy} onClick={()=>change(p,p.status==='Published'?'Archived':'Published')}>{p.status==='Published'?'Archive':'Publish'}</button></div>])}/></>
}
function SimpleTable({headers,rows}:{headers:string[],rows:any[][]}){return <div className="panel table-wrap"><table><thead><tr>{headers.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="empty">No records yet.</p>}</div>}
