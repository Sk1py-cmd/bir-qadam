import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,scryptSync} from 'node:crypto';
import pg from 'pg';

const {chromium}=createRequire(process.env.RUNNER_TEMP+'/bq-browser/package.json')('playwright');
const url=new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,'localhost');
assert.equal(url.pathname,'/onboarding_test');
const db=new pg.Client({connectionString:url.href});
const base='http://localhost:3000';
async function account(role,phone,username){
 const {rows:[user]}=await db.query('INSERT INTO users(role,phone,username) VALUES($1,$2,$3) RETURNING id',[role,phone,username]);
 const password=randomBytes(24).toString('hex'),salt=randomBytes(16);
 const hash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
 await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[user.id,hash]);
 return {id:user.id,login:phone||username,password};
}
async function staff(browser,user){
 const context=await browser.newContext();
 const page=await context.newPage();
 await page.goto(base+'/admin/login');
 await page.locator('#bq-super-login').fill(user.login);
 await page.locator('#bq-super-pass').fill(user.password);
 await page.locator('form button[type=submit]').click();
 await page.waitForURL(base+'/admin');
 return page;
}
await db.connect();
const browser=await chromium.launch();
try {
 const manager=await account('admin','+998000000046',null);
 const supervisor=await account('super_admin',null,'test_director');
 const {rows:[customer]}=await db.query("INSERT INTO users(role,phone) VALUES('customer','+998000000047') RETURNING id");
 for(const [region,name] of [['UZB006','QA Namangan shop'],['UZB002','QA Bukhara shop']]){
   const {rows:[store]}=await db.query("INSERT INTO partners(owner_id,name,kind,city,region_code,is_active) VALUES($1,$2,'store',$3,$3,true) RETURNING id",[customer.id,name,region]);
   await db.query("INSERT INTO orders(customer_id,partner_id,total_uzs,delivery_address,status) VALUES($1,$2,18000,'QA','pending')",[customer.id,store.id]);
 }
 const client=await browser.newPage({viewport:{width:390,height:844}});
 await client.goto(base);
 for(const path of ['/shops','/restaurants','/services/education/tutors','/market/partners','/market/classifieds','/apply']){
   const link=client.locator('a[href="'+path+'"]').first();
   await link.click();
   await client.waitForURL(base+path);
   await client.goto(base);
 }
 const head=await staff(browser,supervisor);
 await head.goto(base+'/admin/access');
 const form=head.locator('form');
 await form.locator('select').nth(0).selectOption(manager.id);
 await form.locator('select').nth(1).selectOption('UZB006');
 await form.locator('input[type=checkbox]').first().check();
 await Promise.all([head.waitForResponse(r=>r.url().endsWith('/api/admin/access')&&r.request().method()==='POST'&&r.ok()),form.locator('button[type=submit]').click()]);
 const regional=await staff(browser,manager);
 await regional.goto(base+'/admin/orders');
 await regional.getByText('QA Namangan shop',{exact:true}).waitFor();
 assert.equal(await regional.getByText('QA Bukhara shop',{exact:true}).count(),0);
 await head.goto(base+'/admin/orders');
 await head.getByText('QA Namangan shop',{exact:true}).waitFor();
 await head.getByText('QA Bukhara shop',{exact:true}).waitFor();
 console.log('PASS: customer navigation, supervisor grants, regional and nationwide orders in Chromium.');
} finally {await browser.close();await db.end();}
