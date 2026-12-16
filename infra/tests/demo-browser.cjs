const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {execFileSync}=require('node:child_process');
(async()=>{
 let executablePath;try{executablePath=execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim()}catch{}
 const browser=await chromium.launch({headless:true,executablePath:executablePath||undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.on('pageerror',e=>console.error('Browser error',e));
 await p.goto('http://localhost:3001');
 await p.getByRole('button',{name:'Create account'}).click();
 await p.getByLabel('Full name').fill('Browser Student');
 await p.getByLabel('Email').fill('browser-'+Date.now()+'@example.test');
 await p.getByLabel('Password').fill('browser-test-password');
 await p.getByRole('button',{name:'Create account',exact:true}).click();
 await p.getByRole('heading',{name:'Complete your profile'}).waitFor();
 await p.getByLabel('College').fill('Test College');await p.getByLabel('Course').fill('BCA');await p.getByLabel('Graduation year').fill('2028');
 await p.getByRole('button',{name:'Finish setup'}).click();
 await p.getByRole('heading',{name:'Hi, Browser'}).waitFor();
 const nav=p.getByRole('navigation',{name:'Main navigation'});
 if(await nav.getByRole('button').count()!==4)throw Error('Expected exactly four modules');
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
 await nav.getByRole('button',{name:'Placement'}).click();
 await p.getByRole('heading',{name:'Placement',exact:true}).waitFor();
 await nav.getByRole('button',{name:'Profile'}).click();
 await p.getByRole('heading',{name:'Profile',exact:true}).waitFor();
 await p.getByRole('button',{name:'Sign out'}).click();
 await p.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
 console.log('PASS signup, onboarding, four navigation items, real submission, mobile and logout');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
