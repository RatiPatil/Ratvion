const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {execFileSync}=require('node:child_process');
(async()=>{
 let executablePath;try{executablePath=execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim()}catch{}
 const browser=await chromium.launch({headless:true,executablePath:executablePath||undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.on('pageerror',e=>console.error('Browser error',e));
 async function checkBrand(page,selector) {
  const logo=page.locator(selector+' .cvLogo');
  await logo.waitFor({state:'visible'});
  await logo.locator('img').evaluate(img=>img.decode());
  const ok=await logo.evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   return el.textContent==='CodeFledge' && bounds.left>=0 && bounds.right<=innerWidth
    && el.querySelector('img').naturalWidth>0 && el.querySelector('.cvWord').offsetWidth>0;
  });
  if(!ok || !(await page.title()).includes('CodeFledge'))throw Error('Check CodeFledge branding on '+selector);
 }
 async function narrow(screen){
  await p.setViewportSize({width:375,height:812});
  await p.waitForTimeout(400);
  if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('button,input,select,textarea')].some(e=>e.getBoundingClientRect().right>innerWidth+1)))throw Error(screen+' overflow');
  await p.setViewportSize({width:1440,height:900});
 }
 await p.goto('http://localhost:3001');
 await p.locator('header').getByRole('button',{name:'Get started'}).waitFor();
 await p.evaluate(async()=>{
  for(const [selector,family] of [['body','DM Sans Variable'],['h1','Manrope Variable']]){
   if(!getComputedStyle(document.querySelector(selector)).fontFamily.includes(family) || !(await document.fonts.load('16px "'+family+'"')).length)throw Error('Missing font '+family);
  }
 });
 await checkBrand(p,'.landing header');
 await checkBrand(p,'.cvFooter');
 await p.setViewportSize({width:320,height:700});
 await checkBrand(p,'.landing header');
 if(await p.locator('.landing header').evaluate(el=>el.scrollWidth>el.clientWidth+1))throw Error('Small phone branding overflow');
 await narrow('Home');
 await p.locator('.categoryStrip button').filter({hasText:'Arrays'}).click();
 await p.locator('.boardGrid').getByText('Signal balance').waitFor();
 if(await p.locator('.boardGrid').getByText('Campus shuttle').count())throw Error('Arrays filter included a sliding window problem');
 await p.locator('.boardTabs').getByText('Hard',{exact:true}).click();
 await p.locator('.boardGrid').getByText('Shortest study sprint').waitFor();
 await p.locator('header').getByRole('button',{name:'Get started'}).click();
 await checkBrand(p,'.entryStory');
 await p.getByLabel('Full name').fill('Browser Student');
 const email='browser-'+Date.now()+'@example.test';
 await p.getByLabel('Email',{exact:true}).fill(email);
 await p.getByLabel('Password',{exact:true}).fill('browser-test-password');
 await p.getByRole('button',{name:'Show password',exact:true}).click();
 if(await p.locator('#password').getAttribute('type')!=='text')throw Error('Reveal password failed');
 await p.getByRole('button',{name:'Hide password',exact:true}).click();
 await p.getByLabel('Confirm password',{exact:true}).fill('different-password');
 await p.getByRole('button',{name:'Create account',exact:true}).click();
 await p.getByText('Passwords must match.').waitFor();
 await p.getByLabel('Confirm password',{exact:true}).fill('browser-test-password');
 await p.getByRole('button',{name:'Create account',exact:true}).click();
 await p.getByRole('heading',{name:'About you'}).waitFor();
 await narrow('Setup');
 const next=()=>p.getByRole('button',{name:'Continue'}).click();
 await p.getByLabel('Mobile number').fill('9876543210');
 await next();
 await p.getByLabel('PIN code').fill('682028');
 await p.getByLabel('Post office').selectOption({index:1});
 await p.getByLabel('Area type').selectOption('City');
 await p.getByLabel('City or village').fill('Vennala');
 await narrow('Location');
 await next();
 await p.getByRole('textbox',{name:'College',exact:true}).waitFor();
 await p.reload();
 await p.getByRole('textbox',{name:'College',exact:true}).fill('Test College');
 await p.getByLabel('University / board').fill('Test University');
 await p.getByLabel('Course').selectOption('BCA');
 await p.getByLabel('Specialisation').selectOption('Computer Applications');
 await p.getByLabel('Admission year').selectOption({index:2});
 await p.getByLabel('Graduation year').selectOption({index:3});
 await p.getByLabel('Semester').selectOption('3');
 await next();
 await p.getByLabel('Coding experience').selectOption('Beginner');
 await p.getByRole('checkbox',{name:'Java',exact:true}).check();
 await p.getByRole('checkbox',{name:'Web development'}).check();
 await p.getByLabel('Learning goal').selectOption('Learn arrays');
 await p.getByLabel('Weekly target').selectOption('4');
 await next();
 await p.getByLabel('GitHub URL').waitFor();
 await next();
 await p.getByText('Vennala',{exact:true}).first().waitFor();
 await p.getByRole('checkbox',{name:/I confirm/}).check();
 await p.getByRole('button',{name:'Finish setup'}).click();
 await p.getByRole('heading',{name:'Profile',exact:true}).waitFor();
 await p.getByRole('button',{name:'Edit Education',exact:true}).click();
 await p.getByRole('textbox',{name:'College',exact:true}).fill('Changed College');
 await p.getByRole('button',{name:'Cancel',exact:true}).click();
 await p.getByText('Test College',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Edit About & links',exact:true}).click();
 await p.getByLabel('About me').fill('Learning Java and SQL');
 await p.getByRole('button',{name:'Save changes',exact:true}).click();
 await p.getByText('Profile saved.',{exact:true}).waitFor();
 await p.reload();
 await p.getByText('Learning Java and SQL',{exact:true}).waitFor();
 await p.getByText('Test College',{exact:true}).waitFor();
 await checkBrand(p,'.top');
 await narrow('Profile');
 await p.getByRole('button',{name:'Dashboard',exact:true}).click();
 await p.getByText('Learn arrays',{exact:true}).waitFor();
 await narrow('Dashboard');
 await p.getByRole('heading',{name:'Hi, Browser'}).waitFor();
 const nav=p.getByRole('navigation',{name:'Main navigation'});
 if(await nav.getByRole('button').count()!==5)throw Error('Expected exactly five modules');
 await nav.getByRole('button',{name:'Placements'}).click();
 await p.getByText('Java Intern',{exact:true}).waitFor();
 await narrow('Placements');
 await p.getByRole('button',{name:'View details'}).first().click();
 await p.getByRole('button',{name:'Apply now'}).click();
 await p.getByText('Application submitted.').waitFor();
 await p.getByText('Applied',{exact:true}).waitFor();
 console.log('PASS placement details and application tracking');
 await nav.getByRole('button',{name:'Notes',exact:true}).click();
 await p.getByRole('heading',{name:'Your first program'}).waitFor();
 await checkBrand(p,'.readerBar');
 const paths={java:'java-programming',python:'python-programming',javascript:'javascript',cpp:'cpp-programming',c:'c-programming'};
 const languageLabels={java:'Java',python:'Python',javascript:'JavaScript',cpp:'C++',c:'C'};
 async function checkEditor(key){
  const link=p.getByRole('link',{name:'Open '+languageLabels[key]+' editor on Programiz in a new tab',exact:true});
  await link.waitFor();
  if(await link.getAttribute('href')!=='https://www.programiz.com/'+paths[key]+'/online-compiler/'||await link.getAttribute('target')!=='_blank')throw Error('Incorrect link '+key);
 }
 for(const key in paths){
  await p.getByRole('navigation',{name:'Languages'}).getByRole('link',{name:languageLabels[key],exact:true}).click();
  await checkEditor(key);
  if(await p.getByRole('navigation',{name:'Lesson list'}).getByRole('link').count()!==14)throw Error('Lesson list incomplete');
 }
 await p.getByLabel('Search lessons').fill('Pointers');
 await p.getByRole('link',{name:/Pointers/}).click();
 await p.getByRole('heading',{name:'Pointers',exact:true}).waitFor();
 await p.getByText('Check your answer').click();
 await p.getByText(/The address stayed/).waitFor();
 await narrow('Notes');
 await p.goto('http://localhost:3001/notes#python/loops');
 await p.getByRole('heading',{name:'Loops',exact:true}).waitFor();
 await checkEditor('python');
 await p.getByRole('link',{name:'Next lesson →'}).click();
 await p.getByRole('heading',{name:'Arrays and lists',exact:true}).waitFor();
 await p.getByRole('link',{name:'Coding practice →'}).click();
 await p.getByRole('heading',{name:'Problems',exact:true}).waitFor();
 const rows=await (await p.request.get('http://localhost:3001/api/simple/problems')).json();
 const problemId=rows.find(r=>r.title==='Sum two integers').id;
 const draft=await p.request.post('http://localhost:3001/api/simple/draft',{headers:{'X-Ratvion-Request':'ratvion'},data:{problemId,language:'python',source:'print(3 + 5)'}});
 if(!draft.ok())throw Error('Could not seed previous work');
 await p.getByRole('button',{name:/Sum two integers/}).click();
 await p.getByRole('heading',{name:'Problem statement'}).waitFor();
 await p.getByText('Read two integers and print their sum.',{exact:true}).waitFor();
 if(await p.locator('.monaco-editor,textarea[aria-label="Source code"]').count()||await p.getByRole('button',{name:'Run code'}).count())throw Error('Old editor on problem screen');
 for(const key in paths){
  await p.getByLabel('Programming language').selectOption(key);
  await checkEditor(key);
 }
 await p.getByText('Saved draft · Python').click();
 await p.getByText('print(3 + 5)',{exact:true}).waitFor();
 await narrow('Problem with external links');
 await p.getByRole('button',{name:'Mark as practised'}).click();
 await p.getByRole('button',{name:/Practised today/}).waitFor();
 await p.getByRole('button',{name:/All problems/}).click();
 await nav.getByRole('button',{name:'Profile'}).click();
 await p.getByRole('heading',{name:'Profile',exact:true}).waitFor();
 await p.getByRole('button',{name:'Sign out'}).click();
 await p.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
 await p.getByRole('button',{name:'Forgot password?'}).click();
 await p.getByLabel('Email',{exact:true}).fill(email);
 await p.getByRole('button',{name:'Send reset link'}).click();
 await p.getByText(/If an account exists/).waitFor();
 const inbox='http://localhost:8025/api/v1/';
 const messages=(await (await p.request.get(inbox+'messages')).json()).messages;
 const mail=messages.find(m=>m.To[0].Address===email);
 const text=(await (await p.request.get(inbox+'message/'+mail.ID)).json()).Text;
 await p.goto(text.match(/http:\/\/localhost:3001\/#reset=[a-f0-9]{64}/)[0]);
 await p.getByLabel('Password',{exact:true}).fill('browser-new-password');
 await p.getByLabel('Confirm password',{exact:true}).fill('browser-new-password');
 await p.getByRole('button',{name:'Reset password',exact:true}).click();
 await p.getByText(/Password changed/).waitFor();
 await p.getByLabel('Email',{exact:true}).fill(email);
 await p.getByLabel('Password',{exact:true}).fill('browser-new-password');
 await p.getByRole('button',{name:'Sign in',exact:true}).click();
 await p.getByText('Learn arrays',{exact:true}).waitFor();
 await p.getByText('1 of 4 problems practised this week.').waitFor();
 await p.getByRole('button',{name:/Saved draft/}).click();
 await checkEditor('python');
 await p.getByRole('button',{name:/Practised today/}).waitFor();
 await nav.getByRole('button',{name:'Dashboard',exact:true}).click();
 await p.getByRole('heading',{name:'Practice activity'}).waitFor();
 await narrow('Activity');
 console.log('PASS lessons, editor destinations, previous drafts, private practice marks and mobile layouts');
 console.log('PASS password reset and sign in with saved profile');
 async function signIn(address,password){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto('http://localhost:3001/#login');
  await page.getByLabel('Email',{exact:true}).fill(address);
  await page.getByLabel('Password',{exact:true}).fill(password);
  const submit=page.getByRole('button',{name:'Sign in',exact:true});
  const login=page.waitForResponse(res=>res.url().endsWith('/api/simple/login'));
  await submit.click();
  const status=(await login).status();
  if(status===429){
   // API tests share this CI host's 12 logins/minute budget.
   await page.getByText('Too many requests. Wait a minute and try again.',{exact:true}).waitFor();
   console.log('PASS login rate limit feedback. Waiting for next window.');
   await page.waitForTimeout(61000);
   await submit.click();
  }else if(status!==200)throw Error('Unexpected login status '+status);
  await page.getByRole('heading',{name:'Student requests'}).waitFor();
  await checkBrand(page,'.adminShell .top');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Admin overflow');
  return page;
 }
 const owner=await signIn('admin@ratvion.local',process.env.SIMPLE_ADMIN_PASSWORD);
 await owner.setViewportSize({width:1366,height:768});
 await checkBrand(owner,'.adminShell .top');
 if(await owner.locator('.top-inner').evaluate(el=>el.scrollWidth>el.clientWidth+1))throw Error('Admin branding overflow');
 await owner.setViewportSize({width:390,height:844});
 await owner.getByRole('button',{name:'Register college',exact:true}).click();
 await owner.getByLabel('College name').fill('West Campus');
 await owner.getByLabel('College code').fill('WEST');
 await owner.getByLabel('City',{exact:true}).fill('Pune');
 await owner.getByLabel('Administrator name').fill('Test Admin');
 await owner.getByLabel('Administrator email').fill('west@example.test');
 await owner.getByRole('button',{name:'Register and send invitation'}).click();
 await owner.getByText(/College registered/).waitFor();
 const applicant=await browser.newPage({viewport:{width:375,height:812}});
 await applicant.goto('http://localhost:3001/#signup');
 await applicant.getByLabel('Full name').fill('New applicant');
 await applicant.getByLabel('Email',{exact:true}).fill('new-applicant@example.test');
 await applicant.locator('select[name=collegeId]').selectOption({label:'Campus ALPHA · Pune (ALPHA)'});
 await applicant.getByLabel('Password',{exact:true}).fill('test-applicant-123');
 await applicant.getByLabel('Confirm password',{exact:true}).fill('test-applicant-123');
 await applicant.getByRole('button',{name:'Create account',exact:true}).click();
 await applicant.getByText('Awaiting approval').waitFor();
 const campus=await signIn('alpha@example.test','test-campus-password');
 if(await campus.getByRole('button',{name:'Register college'}).count())throw Error('College saw owner tools');
 await campus.getByRole('button',{name:'Approve',exact:true}).click();
 await campus.getByText('Approved New applicant').waitFor();
 await applicant.getByRole('button',{name:'Check status'}).click();
 await applicant.getByRole('heading',{name:'About you'}).waitFor();
 await campus.getByRole('button',{name:'Placements',exact:true}).click();
 await campus.getByRole('button',{name:'New drive'}).click();
 await campus.getByLabel('Company',{exact:true}).fill('Alpha Labs');
 await campus.getByLabel('Job title').fill('Engineer');
 await campus.getByLabel('Location').fill('Pune');
 await campus.getByLabel('Apply by').fill('2031-04-01');
 await campus.getByLabel('Description, eligibility').fill('Open to graduates');
 await campus.getByRole('button',{name:'Publish drive'}).click();
 await campus.getByText('Engineer',{exact:true}).waitFor();
 console.log('PASS shared login, admin onboarding, signup selection and campus approval');
 // Simulate an unavailable mail relay in the disposable GitHub CI stack only.
 if(process.env.GITHUB_ACTIONS==='true'){
  const inboxService=action=>require('node:child_process').execFileSync('docker',['compose','-p','ratvion-demo','-f','compose.demo.yaml',action,'inbox']);
  inboxService('stop');
  try{
   await owner.getByRole('button',{name:'Register college',exact:true}).click();
   await owner.getByLabel('College name').fill("Test College's Campus");
   await owner.getByLabel('College code').fill('202243');
   await owner.getByLabel('City',{exact:true}).fill('Pune');
   await owner.getByLabel('Administrator name').fill("College's Admin");
   await owner.getByLabel('Administrator email').fill('west@example.test');
   const register=owner.getByRole('button',{name:'Register and send invitation'});
   await register.click();
   await owner.getByText('This email is already registered.',{exact:true}).waitFor();
   await owner.getByLabel('Administrator email').fill('manual@example.test');
   await register.click();
   await owner.getByText('College registered. Email unavailable.',{exact:true}).waitFor();
   const link=await owner.getByLabel('Private setup link').inputValue();
   if(!/^http:\/\/localhost:3001\/#reset=[a-f0-9]{64}$/.test(link))throw Error('Missing private link');
   const activation=await browser.newPage();
   await activation.goto(link);
   await activation.getByLabel('Password',{exact:true}).fill('test-campus-password');
   await activation.getByLabel('Confirm password',{exact:true}).fill('test-campus-password');
   await activation.getByRole('button',{name:'Reset password',exact:true}).click();
   await activation.getByText(/Password changed/).waitFor();
   await signIn('manual@example.test','test-campus-password');
   console.log('PASS duplicate email feedback and college registration through manual activation during SMTP outage');
  }finally{inboxService('start')}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
