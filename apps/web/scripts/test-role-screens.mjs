import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,randomBytes,scryptSync} from 'node:crypto';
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
// Model verified test identities only in the disposable CI database.
async function verifiedSession(id,phone,role){
 const token=randomBytes(32).toString('hex');
 const hash=createHash('sha256').update(token).digest('hex');
 const {rows:[identity]}=await db.query("INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at) VALUES($1,'phone_otp',$2,date_trunc('second',now())) RETURNING verified_at",[id,phone]);
 const sql=role==='customer'
  ? "INSERT INTO customer_sessions(customer_id,phone_verified_at,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')"
  : "INSERT INTO partner_sessions(owner_id,phone_verified_at,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')";
 await db.query(sql,[id,identity.verified_at,hash]);
 return 'bq_'+role+'_session='+token;
}
async function request(path,method,cookie,body,status){
 const response=await fetch(base+path,{method,headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},body:JSON.stringify(body)});
 const result=await response.json();
 assert.equal(response.status,status,JSON.stringify(result));
 return result;
}
await db.connect();
const browser=await chromium.launch();
try {
 const manager=await account('admin','+998000000046',null);
 const supervisor=await account('super_admin',null,'test_director');
 const {rows:[customer]}=await db.query("INSERT INTO users(role,phone) VALUES('customer','+998000000047') RETURNING id");
 const {rows:[owner]}=await db.query("INSERT INTO users(role,phone) VALUES('partner','+998000000048') RETURNING id");
 for(const [region,name] of [['UZB006','QA Namangan shop'],['UZB002','QA Bukhara shop']]){
   const {rows:[store]}=await db.query("INSERT INTO partners(owner_id,name,kind,city,region_code,is_active) VALUES($1,$2,'store',$3,$3,true) RETURNING id",[owner.id,name,region]);
   if(region==='UZB002')await db.query("INSERT INTO orders(customer_id,partner_id,total_uzs,delivery_address,status) VALUES($1,$2,18000,'QA','pending')",[customer.id,store.id]);
 }
 const client=await browser.newPage({viewport:{width:390,height:844}});
 await client.goto(base);
 for(const path of ['/shops','/restaurants','/services/education/tutors','/market/partners','/market/classifieds','/apply']){
   const link=client.locator('a[href="'+path+'"]').first();
   await link.click();
   await client.waitForURL(base+path);
   await client.goto(base);
 }
 const store=(await db.query("UPDATE partners SET store_categories=ARRAY['groceries'] WHERE name='QA Namangan shop' RETURNING id")).rows[0];
 const {rows:[offer]}=await db.query("INSERT INTO partner_offers(partner_id,title,price_uzs,is_active) VALUES($1,'QA grocery product',21000,true) RETURNING id",[store.id]);
 const buyer=await verifiedSession(customer.id,'+998000000047','customer');
 const seller=await verifiedSession(owner.id,'+998000000048','partner');
 await client.goto(base+'/shops/groceries');
 await client.getByText('QA Namangan shop',{exact:true}).click();
 await client.waitForURL(base+'/market/partners/'+store.id);
 await client.getByText('QA grocery product',{exact:true}).first().waitFor();
 const [cookieName,cookieValue]=buyer.split('=');
 await client.context().addCookies([{name:cookieName,value:cookieValue,url:base,httpOnly:true}]);
 const plus=client.locator('.bq-estimate-stepper button').last();
 await plus.click();await plus.click();
 await client.locator('.bq-estimate-summary > button.bq-estimate-action').click();
 await client.locator('.bq-estimate-draft-toggle').click();
 const fields=client.locator('.bq-checkout-fields');
 await fields.locator('input').first().fill('QA Customer');
 await fields.locator('input[type=tel]').fill('+998000000047');
 await fields.locator('textarea').first().fill('QA Namangan street 10');
 await fields.getByRole('button').click();
 const partner=await browser.newPage();
 await partner.context().addCookies([{name:'bq_partner_session',value:seller.split('=')[1],url:base,httpOnly:true}]);
 await partner.goto(base+'/partner');
 await partner.locator('#bq-partner-orders').waitFor();
 const [submitted]=await Promise.all([client.waitForResponse(r=>r.url()===base+'/api/orders'),client.locator('.bq-checkout-review .bq-estimate-action').click()]);
 assert.equal(submitted.status(),201);
 const checkout=submitted.request().postDataJSON();
 const order=await submitted.json();
 await client.getByRole('status').filter({hasText:'#'+order.id.slice(0,8)}).waitFor();
 assert.equal(order.status,'pending');
 assert.equal(order.totalUzs,'42000');
 const retry=await request('/api/orders','POST',buyer,checkout,200);
 assert.equal(retry.id,order.id);
 const incoming=partner.locator('.bq-partner-order').filter({hasText:order.id.slice(0,8)});
 await incoming.getByText('QA Namangan street 10',{exact:false}).waitFor();
 await incoming.getByText(/QA grocery product × 2/).waitFor();
 await incoming.getByRole('button',{name:/Принять заказ|Qabul qilish|Accept order/i}).click();
 await client.getByRole('status').filter({hasText:'#'+order.id.slice(0,8)}).getByText(/^(Принят|Accepted|Qabul qilindi)$/).waitFor();
 await Promise.all([client.waitForResponse(r=>r.url().includes('/api/market/partners?')&&r.url().includes('electronics')&&r.ok()),client.goto(base+'/shops/electronics')]);
 assert.equal(await client.getByText('QA Namangan shop',{exact:true}).count(),0);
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
 for(const page of [regional,head]){
   const row=page.getByRole('listitem').filter({hasText:'#'+order.id.slice(0,8)});
   await row.getByText(/Принят|Qabul qilindi|Accepted/i).waitFor();
   assert.match(await row.innerText(),/42\D?000 UZS/);
 }
 console.log('PASS: customer navigation, supervisor grants, regional and nationwide orders in Chromium.');
} finally {await browser.close();await db.end();}
