// Build only. India-Pincode-Lookup 1.0.3 (MIT), postal data from data.gov.in.
const fs=require('node:fs');
const root='node_modules/india-pincode-lookup';
const groups=new Map();
function index(row){
 if(!row||typeof row!=='object')return;
 if(Array.isArray(row)){for(const child of row)index(child);return}
 const r=Object.fromEntries(Object.entries(row).map(([k,v])=>[k.toLowerCase().replace(/[^a-z]/g,''),v]));
 const pin=String(r.pincode);
 if(!/^[1-9]\d{5}$/.test(pin)){for(const child of Object.values(row))index(child);return}
 const fields=[pin,r.officename,r.taluk||r.block||'',r.districtname||r.district,r.statename||r.state];
 if(!fields[1]||!fields[3]||!fields[4])return;
 const prefix=pin.slice(0,3);
 if(!groups.has(prefix))groups.set(prefix,new Set());
 groups.get(prefix).add(fields.map(x=>String(x).replace(/\s+/g,' ').trim()).join('\t'));
}
index(JSON.parse(fs.readFileSync(root+'/pincodes.json','utf8').replace(/^\uFEFF/,'')));
if(groups.size<300)throw Error('Incomplete postal directory');
fs.mkdirSync('/postal');
for(const [prefix,rows] of groups)fs.writeFileSync('/postal/'+prefix+'.tsv',[...rows].sort().join('\n'));
fs.writeFileSync('/postal/NOTICE','India-Pincode-Lookup 1.0.3 by Mithun Sasidharan (MIT). Data from data.gov.in. https://github.com/mithunsasidharan/India-Pincode-Lookup\n');
for(const f of fs.readdirSync(root))if(/^licen[cs]e/i.test(f))fs.copyFileSync(root+'/'+f,'/postal/'+f);
