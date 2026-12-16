const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {execFileSync}=require('node:child_process');
(async()=>{
 let executablePath;try{executablePath=execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim()}catch{}
 const browser=await chromium.launch({headless:true,executablePath:executablePath||undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.on('pageerror',e=>console.error('Browser error',e));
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
 await narrow('Home');
 await p.locator('header').getByRole('button',{name:'Get started'}).click();
 await p.getByLabel('Full name').fill('Browser Student');
 const email='browser-'+Date.now()+'@example.test';
 await p.getByLabel('Email').fill(email);
 await p.getByLabel('Password').fill('browser-test-password');
 await p.getByRole('button',{name:'Create account',exact:true}).click();
 await p.getByRole('heading',{name:'About you'}).waitFor();
 await narrow('Setup');
 const next=()=>p.getByRole('button',{name:'Continue'}).click();
 await next();
 await p.getByLabel('College').waitFor();
 await p.reload();
 await p.getByLabel('College').fill('Test College');await p.getByLabel('Course').fill('BCA');await p.getByLabel('Graduation year').fill('2028');
 await next();
 await p.getByLabel('Coding experience').selectOption('Beginner');
 await p.getByLabel('Skills').fill('Java');
 await p.getByLabel('Learning goal').fill('Learn arrays');
 await p.getByLabel('Weekly target').fill('4');
 await next();
 await p.getByLabel('GitHub URL').waitFor();
 await next();
 await p.getByRole('button',{name:'Finish setup'}).click();
 await p.getByRole('heading',{name:'Profile',exact:true}).waitFor();
 await narrow('Profile');
 await p.getByRole('button',{name:'Dashboard',exact:true}).click();
 await p.getByText('Learn arrays',{exact:true}).waitFor();
 await narrow('Dashboard');
 await p.getByRole('heading',{name:'Hi, Browser'}).waitFor();
 const nav=p.getByRole('navigation',{name:'Main navigation'});
 if(await nav.getByRole('button').count()!==3)throw Error('Expected exactly three modules');
 await nav.getByRole('button',{name:'Coding'}).click();
 await p.getByRole('button',{name:/Sum two integers/}).click();
 await p.getByRole('button',{name:'Plain text'}).click();
 await p.getByLabel('Programming language').selectOption('java');
 await p.waitForFunction(()=>document.querySelector('textarea[aria-label="Source code"]')?.value.includes('Scanner'));
 await p.getByLabel('Source code').fill('public class Main {}');
 if(!await p.getByRole('button',{name:'Run code',exact:true}).isDisabled())throw Error('Unsupported execution enabled');
 await p.getByLabel('Programming language').selectOption('javascript');
 await p.waitForFunction(()=>document.querySelector('textarea[aria-label="Source code"]')?.value.includes('stdin'));
 await p.getByLabel('Source code').fill('const [a,b]=stdin.trim().split(/\\s+/).map(Number); print(a+b);');
 await p.getByLabel('Programming language').selectOption('java');
 await p.waitForFunction(()=>document.querySelector('textarea[aria-label="Source code"]')?.value==='public class Main {}');
 if(await p.getByLabel('Source code').inputValue()!=='public class Main {}')throw Error('Java draft was lost');
 await p.getByLabel('Programming language').selectOption('javascript');
 await p.waitForFunction(()=>document.querySelector('textarea[aria-label="Source code"]')?.value.includes('stdin'));
 await p.getByLabel('Source code').fill('const [a,b]=stdin.trim().split(/\\s+/).map(Number); print(a+b);');
 await p.getByRole('button',{name:'Run code',exact:true}).click();
 await p.getByText('1 / 1 tests passed').waitFor({timeout:30000});
 await p.getByRole('button',{name:'Submit',exact:true}).click();
 await p.getByText('3 / 3 tests passed').waitFor({timeout:30000});
 for(const width of [1440,1024,390]){await p.setViewportSize({width,height:844});await p.waitForTimeout(100);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Horizontal overflow at '+width);
 if(width>=1024){const stable=await p.evaluate(()=>{const top=document.querySelector('.top').getBoundingClientRect(), studio=document.querySelector('.solve-grid').getBoundingClientRect();return top.top===0&&studio.bottom<=innerHeight+1&&document.documentElement.scrollHeight<=innerHeight+1});if(!stable)throw Error('Desktop workspace escaped viewport at '+width);}}
 await p.setViewportSize({width:1440,height:900});await p.getByRole('button',{name:'Expand editor'}).click();if(await p.locator('.solve-description').isVisible())throw Error('Expand editor failed');await p.getByRole('button',{name:'Show problem'}).click();
 await p.getByRole('tab',{name:'Submissions'}).click();await p.getByText('3/3 · JavaScript',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Problems',exact:false}).click();
 await nav.getByRole('button',{name:'Profile'}).click();
 await p.getByRole('heading',{name:'Profile',exact:true}).waitFor();
 await p.getByRole('button',{name:'Sign out'}).click();
 await p.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
 await p.getByRole('button',{name:'Forgot password?'}).click();
 await p.getByLabel('Email').fill(email);
 await p.getByRole('button',{name:'Send reset link'}).click();
 await p.getByText(/If a student account exists/).waitFor();
 const inbox='http://localhost:8025/api/v1/';
 const messages=(await (await p.request.get(inbox+'messages')).json()).messages;
 const mail=messages.find(m=>m.To[0].Address===email);
 const text=(await (await p.request.get(inbox+'message/'+mail.ID)).json()).Text;
 await p.goto(text.match(/http:\/\/localhost:3001\/#reset=[a-f0-9]{64}/)[0]);
 await p.getByLabel('Password',{exact:true}).fill('browser-new-password');
 await p.getByLabel('Confirm password').fill('browser-new-password');
 await p.getByRole('button',{name:'Reset password',exact:true}).click();
 await p.getByText(/Password changed/).waitFor();
 await p.getByLabel('Email').fill(email);
 await p.getByLabel('Password',{exact:true}).fill('browser-new-password');
 await p.getByRole('button',{name:'Sign in',exact:true}).click();
 await p.getByText('Learn arrays',{exact:true}).waitFor();
 await p.getByText('1 of 4 problems solved this week.').waitFor();
 await p.getByRole('button',{name:/Continue practice/}).click();
 await p.getByRole('button',{name:'Plain text'}).click();
 await p.waitForFunction(()=>document.querySelector('textarea[aria-label="Source code"]')?.value.includes('print(a+b)'));
 console.log('PASS fonts, weekly progress and draft recovery');
 console.log('PASS password reset and sign in with saved profile');
 console.log('PASS signup, onboarding, three navigation items, real submission, mobile and logout');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
