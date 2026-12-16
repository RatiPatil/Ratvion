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
  await page.getByText('LOCAL DEVELOPMENT PREVIEW',{exact:false}).waitFor();
  await page.getByRole('link',{name:'Open admin workspace'}).click();
  await page.getByRole('heading',{name:'Workspace overview'}).waitFor({timeout:30000}).catch(async e=>{console.error('Page:',page.url(),(await page.locator('body').innerText()).slice(0,1500));throw e;});
  await page.getByText('Local preview · Synthetic data').waitFor();
  await page.getByRole('button',{name:'Colleges',exact:true}).click();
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
  await page.getByRole('button',{name:'Coding Arena',exact:true}).click();
  await page.getByRole('heading',{name:'Coding Arena',exact:true}).waitFor();
  await page.getByRole('button',{name:'View examples'}).waitFor();
  console.log('PASS browser student coding screen');
  await page.setViewportSize({width:390,height:844});
  await page.goto(base);
  await page.getByRole('heading',{name:/Build talent/}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth))throw Error('Mobile overflow');
  console.log('PASS mobile layout');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
