const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {execFileSync}=require('node:child_process');
(async()=>{
 let executablePath;
 try{executablePath=execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim()}catch{}
 const browser=await chromium.launch({headless:true,executablePath:executablePath||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>console.error('Browser error:',e.message));
  page.on('requestfailed',r=>console.error('Request failed:',r.url(),r.failure()?.errorText));
  page.on('console',m=>{if(m.type()==='error')console.error('Console:',m.text())});
  const base='http://localhost:3001';
  await page.goto(base);
  await page.getByText('Local preview uses synthetic records',{exact:false}).waitFor();
  await page.getByRole('link',{name:'Open admin workspace'}).click();
  await page.getByRole('heading',{name:'Workspace overview'}).waitFor({timeout:30000}).catch(async e=>{console.error('Page:',page.url(),(await page.locator('body').innerText()).slice(0,1500));throw e;});
  await page.getByText('Development preview · Synthetic records only',{exact:true}).waitFor();
  await page.getByRole('navigation',{name:'Workspace navigation'}).getByRole('button',{name:/Colleges/}).click();
  await page.getByRole('heading',{name:'Register college'}).waitFor();
  const code='UI-'+Date.now();
  await page.getByLabel('College name',{exact:true}).fill('Browser integration college');
  await page.getByLabel('College code',{exact:true}).fill(code);
  await page.getByLabel('City',{exact:true}).fill('Pune');
  await page.getByRole('button',{name:'Register',exact:true}).click();
  await page.getByRole('cell',{name:code,exact:true}).waitFor();
  console.log('PASS browser registration persisted in API table');
  for(const route of ['college','placement','department','faculty','problems','company','recruiter','student','support']){
   await page.goto(base+'/'+route);
   await page.getByRole('heading',{name:'Workspace overview'}).waitFor({timeout:30000}).catch(async e=>{console.error('Page:',page.url(),(await page.locator('body').innerText()).slice(0,1500));throw e;});
   console.log('PASS browser workspace '+route);
  }
  await page.goto(base+'/student');
  await page.getByRole('navigation',{name:'Workspace navigation'}).getByRole('button',{name:/Coding Arena/}).click();
  await page.getByRole('heading',{name:'Coding Arena',exact:true}).first().waitFor();
  await page.getByLabel('Search problems').fill('Sum two integers');
  await page.getByRole('button',{name:'Open Sum two integers'}).click();
  await page.getByRole('button',{name:'Plain text',exact:true}).click();
  await page.getByLabel('Source code',{exact:true}).fill('const [a,b]=stdin.trim().split(/\\s+/).map(Number); print(a+b);');
  await page.getByLabel('Custom input',{exact:true}).fill('6 7');
  await page.getByRole('button',{name:'Run code',exact:true}).click();
  await page.getByRole('heading',{name:'Run completed'}).waitFor({timeout:30000});
  await page.getByRole('button',{name:'Submit solution'}).click();
  await page.getByRole('heading',{name:'Accepted',exact:true}).waitFor({timeout:30000});
  await page.setViewportSize({width:390,height:844});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Mobile arena overflow');
  await page.setViewportSize({width:1440,height:900});
  console.log('PASS browser student coding screen');
  await page.setViewportSize({width:390,height:844});
  await page.goto(base);
  await page.getByRole('heading',{name:/From campus/}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Mobile overflow');
  await page.goto(base+'/student');await page.getByRole('heading',{name:'Workspace overview'}).waitFor({timeout:30000});
  await page.getByRole('button',{name:'Open navigation'}).click();
  await page.getByRole('navigation',{name:'Workspace navigation'}).getByRole('button',{name:/Education/}).click();
  await page.getByRole('heading',{name:'Add qualification'}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Mobile workspace overflow');
  console.log('PASS mobile layout and navigation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
