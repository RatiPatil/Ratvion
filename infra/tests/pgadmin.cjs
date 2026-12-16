const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {execFileSync}=require('node:child_process');
(async()=>{
 let executablePath;
 try { executablePath=execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim() } catch {}
 const browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});
 try {
  const page=await browser.newPage();
  page.on('pageerror', e=>console.error(e.message));
  await page.goto('http://localhost:5050/');
  await page.locator('input[type=email],input[name=email]').first().fill('admin@example.com');
  await page.locator('input[type=password]').first().fill(process.env.CODEVIA_PGADMIN_PASSWORD);
  await page.locator('input[type=password]').first().press('Enter');
  const expand=async label=>{
   const node=page.getByText(label,{exact:true}).first();
   await node.waitFor({timeout:45000});
   await node.dblclick();
  };
  await expand(/^Servers( \(\d+\))?$/);
  await expand('Codevia');
  await page.locator('input[type=password]:visible').first().fill(process.env.CODEVIA_READER_PASSWORD);
  await page.getByRole('button',{name:'OK',exact:true}).click();
  await page.getByText(/^Databases( \(\d+\))?$/).first().waitFor();
  console.log('PASS pgAdmin login and connection to Codevia');
 } catch(e){console.error((await browser.contexts()[0].pages()[0].locator("body").innerText()).slice(0,750));throw e} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
