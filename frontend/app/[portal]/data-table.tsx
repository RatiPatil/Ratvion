'use client';
import {useState} from 'react';
type Row=Record<string,unknown>;
const pageSize=10;
function display(value:unknown){if(value===null||value===undefined||value==='')return '—';if(typeof value==='boolean')return value?'Yes':'No';if(Array.isArray(value))return value.join(', ');if(typeof value==='object')return JSON.stringify(value);if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(value)){const date=new Date(value);if(!Number.isNaN(date.valueOf()))return date.toLocaleString();}return String(value);}
export default function DataTable({rows,empty='No records to display.'}:{rows:Row[],empty?:string}){
 const [query,setQuery]=useState(''),[page,setPage]=useState(1);
 if(!rows.length)return <div className="empty-state">{empty}</div>;
 const columns=Object.keys(rows[0]).filter(k=>k!=='id'&&!k.endsWith('_id')&&k!=='subject');
 const shown=columns.length?columns:Object.keys(rows[0]);
 const filtered=rows.filter(r=>shown.some(k=>display(r[k]).toLowerCase().includes(query.toLowerCase())));
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize)),current=Math.min(page,pages),start=(current-1)*pageSize;
 return <div className="data-table"><div className="table-tools"><strong>{filtered.length} of {rows.length} records</strong><label>Search records<input placeholder="Filter records..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label></div><div className="table"><table><thead><tr>{shown.map(k=><th scope="col" key={k}>{k.replaceAll('_',' ')}</th>)}</tr></thead><tbody>{filtered.slice(start,start+pageSize).map((r,i)=><tr key={String(r.id||r.application_id||start+i)}>{shown.map(k=><td key={k}>{display(r[k])}</td>)}</tr>)}</tbody></table></div>{!filtered.length&&<p className="empty-state">No matching records.</p>}{pages>1&&<div className="table-pagination"><span>Page {current} of {pages}</span><button disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button><button disabled={current===pages} onClick={()=>setPage(current+1)}>Next</button></div>}</div>;
}
