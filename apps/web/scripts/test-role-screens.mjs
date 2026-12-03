import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,randomBytes,randomUUID,scryptSync} from 'node:crypto';
import pg from 'pg';

const {chromium}=createRequire(process.env.RUNNER_TEMP+'/bq-browser/package.json')('playwright');
const url=new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,'localhost');
assert.equal(url.pathname,process.env.BQ_ANDROID_PASSENGER==='1'?'/android_ride_test':'/onboarding_test');
const db=new pg.Client({connectionString:url.href});
const base=process.env.BQ_ANDROID_PASSENGER==='1'?'http://localhost:3100':'http://localhost:3000';
async function account(role,phone,username){
 const {rows:[user]}=await db.query('INSERT INTO users(role,phone,username) VALUES($1,$2,$3) RETURNING id',[role,phone,username]);
 const password=randomBytes(24).toString('hex'),salt=randomBytes(16);
 const hash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
 await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[user.id,hash]);
 return {id:user.id,login:phone||username,password};
}
async function staff(browser,user){
 const context=await browser.newContext();
 const page=await context.newPage();page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(30000);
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
 const manager=await account('admin',null,'qa_namangan_staff');
 const supervisor=await account('super_admin',null,'test_director');
 const {rows:[customer]}=await db.query("INSERT INTO users(role,phone) VALUES('customer','+998000000047') RETURNING id");
 const {rows:[owner]}=await db.query("INSERT INTO users(role,phone) VALUES('partner','+998000000048') RETURNING id");
 for(const [region,name] of [['UZB006','QA Namangan shop'],['UZB002','QA Bukhara shop']]){
   const {rows:[store]}=await db.query("INSERT INTO partners(owner_id,name,kind,city,region_code,is_active) VALUES($1,$2,'store',$3,$3,true) RETURNING id",[owner.id,name,region]);
   if(region==='UZB002')await db.query("INSERT INTO orders(customer_id,partner_id,total_uzs,delivery_address,status) VALUES($1,$2,18000,'QA','pending')",[customer.id,store.id]);
 }
 let client=await browser.newPage({viewport:{width:390,height:844}});client.setDefaultTimeout(20000);client.setDefaultNavigationTimeout(30000);
 console.log('Checking customer navigation');
 await client.goto(base);
 const onboardingSkip=client.getByRole('button',{name:/^(O‘tkazib yuborish|Пропустить|Skip)$/});
 try{await onboardingSkip.waitFor({state:'visible',timeout:5000});await onboardingSkip.click()}catch{}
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
 const partner=await browser.newPage();partner.setDefaultTimeout(20000);
 console.log('Checking quote price consent and partner workspace');
 await partner.context().addCookies([{name:'bq_partner_session',value:seller.split('=')[1],url:base,httpOnly:true}]);
 await partner.goto(base+'/partner');
 await partner.locator('#bq-partner-orders').waitFor();
 // Price changes after review must not create an order or silently alter consent.
 await db.query('UPDATE partner_offers SET price_uzs=22000 WHERE id=$1',[offer.id]);
 const staleReply=client.waitForResponse(r=>r.url()===base+'/api/orders'&&r.request().method()==='POST');
 await client.locator('.bq-checkout-review .bq-estimate-action').click();
 const stale=await staleReply;
 assert.equal(stale.status(),409);
 // The visible rejection and unchanged database are the user-facing contract.
 console.log('Changed price rejected with 409');
 await client.locator('.bq-checkout-review').getByRole('alert').waitFor();
 assert.equal((await db.query('SELECT count(*)::int AS n FROM orders WHERE partner_id=$1',[store.id])).rows[0].n,0);
 await db.query('UPDATE partner_offers SET price_uzs=21000 WHERE id=$1',[offer.id]);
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
 // Ownership and state guards also apply to direct requests.
 await request('/api/orders/'+order.id,'PATCH',buyer,{status:'cancelled'},409);
 const {rows:[outsider]}=await db.query("INSERT INTO users(role,phone) VALUES('customer','+998000000054') RETURNING id");
 const foreignBuyer=await verifiedSession(outsider.id,'+998000000054','customer');
 await request('/api/orders/'+order.id,'PATCH',foreignBuyer,{status:'cancelled'},404);

 console.log('Checking customer order history and persisted receipt');
 await client.goto(base+'/orders');
 const historyRow=client.locator('.bq-order-history-card').filter({hasText:order.id.slice(0,8)});
 await historyRow.waitFor();
 await historyRow.locator('button.bq-order-history-details').click();
 await historyRow.getByText('QA grocery product',{exact:false}).waitFor();
 await client.reload();
 await client.locator('.bq-order-history-card').filter({hasText:order.id.slice(0,8)}).waitFor();
 const absentHistory=await fetch(base+'/api/orders',{headers:{Cookie:foreignBuyer}});
 assert.equal(absentHistory.status,200);
 const otherOrders=await absentHistory.json();
 assert.equal(otherOrders.data.some(row=>row.id===order.id),false);
 const badCursor=await fetch(base+'/api/orders?cursor=invalid!',{headers:{Cookie:buyer}});
 assert.equal(badCursor.status,400);
 console.log('PASS: customer history survives reload and never reveals another buyer orders.');

 await request('/api/orders/'+order.id,'PATCH','',{status:'cancelled'},401);
 await request('/api/orders/'+order.id,'PATCH',buyer,{status:'delivered'},400);
 const csrf=await fetch(base+'/api/orders/'+order.id,{method:'PATCH',headers:{Cookie:buyer,Origin:'https://foreign.invalid','Content-Type':'application/json'},body:JSON.stringify({status:'cancelled'})});
 assert.equal(csrf.status,403);
 await db.query('UPDATE partner_offers SET is_active=false WHERE id=$1',[offer.id]);
 await request('/api/orders','POST',buyer,{...checkout,idempotencyKey:randomUUID()},409);
 await db.query('UPDATE partner_offers SET is_active=true WHERE id=$1',[offer.id]);
 const cancellable=await request('/api/orders','POST',buyer,{...checkout,idempotencyKey:randomUUID()},201);
 // Reopen the receipt through the ordinary form with a retried, existing request.
 const cancellationPage=await browser.newPage({viewport:{width:390,height:844}});cancellationPage.setDefaultTimeout(20000);
 console.log('Checking buyer cancellation in browser');
 await cancellationPage.context().addCookies([{name:cookieName,value:cookieValue,url:base,httpOnly:true}]);
 await cancellationPage.goto(base+'/market/partners/'+store.id);
 await cancellationPage.locator('.bq-estimate-stepper button').last().click();
 await cancellationPage.locator('.bq-estimate-summary > button.bq-estimate-action').click();
 await cancellationPage.locator('.bq-estimate-draft-toggle').click();
 const cancelFields=cancellationPage.locator('.bq-checkout-fields');
 await cancelFields.locator('input').first().fill('QA Customer');
 await cancelFields.locator('input[type=tel]').fill('+998000000047');
 await cancelFields.locator('textarea').first().fill('QA Namangan street 10');
 await cancelFields.getByRole('button').click();
 const cancellationCreated=cancellationPage.waitForResponse(r=>r.url()===base+'/api/orders'&&r.request().method()==='POST');
 await cancellationPage.locator('.bq-checkout-review .bq-estimate-action').click();
 const cancelResponse=await cancellationCreated;
 assert.equal(cancelResponse.status(),201);
 const cancelOrder=await cancelResponse.json();
 const receipt=cancellationPage.getByRole('status').filter({hasText:'#'+cancelOrder.id.slice(0,8)});
 await receipt.getByRole('button',{name:/Отменить заказ|Buyurtmani bekor qilish|Cancel order/}).click();
 await receipt.getByText(/^(Отменён|Bekor qilindi|Cancelled)$/).waitFor();
 await request('/api/orders/'+cancelOrder.id,'PATCH',buyer,{status:'cancelled'},200);
 assert.equal((await db.query("SELECT count(*)::int AS n FROM order_events WHERE order_id=$1 AND to_status='cancelled'",[cancelOrder.id])).rows[0].n,1);
 // Concurrent partner acceptance and buyer cancellation serialize on the order row.
 const race=await Promise.all([
  fetch(base+'/api/orders/'+cancellable.id,{method:'PATCH',headers:{Cookie:buyer,Origin:base,'Content-Type':'application/json'},body:JSON.stringify({status:'cancelled'})}).then(r=>r.status),
  fetch(base+'/api/partner/orders/'+cancellable.id+'/status',{method:'PATCH',headers:{Cookie:seller,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},body:JSON.stringify({status:'accepted',expectedStatus:'pending'})}).then(r=>r.status)
 ]);
 assert.deepEqual([...race].sort(),[200,409]);
 assert.equal((await db.query("SELECT count(*)::int AS n FROM order_events WHERE order_id=$1 AND from_status='pending'",[cancellable.id])).rows[0].n,1);
 console.log('PASS: price changes, missing offers, duplicate submits, buyer cancellation, ownership, CSRF and accept/cancel race.');

 // Delivery integration is deliberately exercised only against the disposable
 // localhost PostgreSQL database set up by the test harness.
 if(process.env.BQ_DELIVERY_ENABLED==='true'){
  console.log('Checking regional courier assignment, pickup and buyer-confirmed delivery');
  const deliveryOrder=await request('/api/orders','POST',buyer,{...checkout,idempotencyKey:randomUUID()},201);
  const statusChange=async(expectedStatus,status)=>{
   const reply=await request('/api/partner/orders/'+deliveryOrder.id+'/status','PATCH',seller,
    {expectedStatus,status},200);
   assert.equal(reply.data.status,status);
  };
  await statusChange('pending','accepted');
  await statusChange('accepted','preparing');

  const {rows:[courierUser]}=await db.query(
   "INSERT INTO users(role,phone) VALUES('courier','+998000000061') RETURNING id");
  const {rows:[courierIdentity]}=await db.query(
   "INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at) "+
   "VALUES($1,'phone_otp','+998000000061',date_trunc('second',now())) RETURNING verified_at",
   [courierUser.id]);
  await db.query(
   'INSERT INTO courier_accounts(courier_id,region_code,approved_by) VALUES($1,$2,$3)',
   [courierUser.id,'UZB006',supervisor.id]);
  const courierToken=randomBytes(32).toString('hex');
  await db.query(
   "INSERT INTO courier_sessions(token_hash,courier_id,phone_verified_at,expires_at) "+
   "VALUES($1,$2,$3,now()+interval '1 hour')",
   [createHash('sha256').update(courierToken).digest('hex'),courierUser.id,courierIdentity.verified_at]);
  const courierHeaders={Authorization:'Bearer '+courierToken,Origin:base};
  const assign=async(courierId)=>fetch(base+'/api/partner/orders/'+deliveryOrder.id+'/courier',{
   method:'POST',headers:{Cookie:seller,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},
   body:JSON.stringify({courierId})
  });
  assert.equal((await assign(owner.id)).status,409,'Unapproved partner must not be a courier');
  const firstAssignment=await assign(courierUser.id);
  assert.equal(firstAssignment.status,200,await firstAssignment.text());
  assert.equal((await assign(courierUser.id)).status,200,'Same courier assignment must be idempotent');
  const queued=await fetch(base+'/api/courier/orders',{headers:courierHeaders});
  assert.equal(queued.status,200);
  assert.ok((await queued.json()).data.some(item=>item.id===deliveryOrder.id),
   'Approved courier cannot see their own assigned order');

  const buyerReceipt=async(cookie)=>fetch(base+'/api/orders/'+deliveryOrder.id+'/receipt',{
   method:'POST',headers:{Cookie:cookie,Origin:base}
  });
  assert.equal((await buyerReceipt(buyer)).status,409,'Receipt must be unavailable before pickup');
  const pickup=async(headers=courierHeaders)=>fetch(base+'/api/courier/orders/'+deliveryOrder.id+'/pickup',{
   method:'POST',headers
  });
  assert.equal((await pickup({Authorization:'Bearer '+randomBytes(32).toString('hex'),Origin:base})).status,401,
   'Unknown courier must not claim a pickup');
  assert.equal((await pickup()).status,200);
  assert.equal((await pickup()).status,200,'Duplicate pickup must not create another event');
  assert.equal((await buyerReceipt(foreignBuyer)).status,404,'Other buyers cannot confirm this handoff');
  assert.equal((await buyerReceipt(buyer)).status,200);
  assert.equal((await buyerReceipt(buyer)).status,200,'Duplicate confirmation must not duplicate events');
  const delivered=await db.query('SELECT status FROM orders WHERE id=$1',[deliveryOrder.id]);
  assert.equal(delivered.rows[0].status,'delivered');
  const proofs=await db.query('SELECT count(*)::int AS n FROM buyer_delivery_confirmations WHERE order_id=$1',
   [deliveryOrder.id]);
  assert.equal(proofs.rows[0].n,1);
  const events=await db.query("SELECT count(*)::int AS n FROM order_events WHERE order_id=$1 AND to_status='delivered'",
   [deliveryOrder.id]);
  assert.equal(events.rows[0].n,1);
  const money=await db.query('SELECT count(*)::int AS n FROM order_financials WHERE order_id=$1',
   [deliveryOrder.id]);
  assert.equal(money.rows[0].n,0,'Delivery must not automatically settle commissions');
  await db.query('UPDATE courier_accounts SET suspended_at=now() WHERE courier_id=$1',[courierUser.id]);
  assert.equal((await fetch(base+'/api/courier/orders',{headers:courierHeaders})).status,401,
   'Suspended courier must lose access immediately');
  console.log('PASS: courier, partner and buyer complete a delivery without cross-account access or payments.');
 }

 await Promise.all([client.waitForResponse(r=>r.url().includes('/api/market/partners?')&&r.url().includes('electronics')&&r.ok()),client.goto(base+'/shops/electronics')]);
 assert.equal(await client.getByText('QA Namangan shop',{exact:true}).count(),0);
 console.log('Checking regional order journals');
 const head=await staff(browser,supervisor);
 await head.goto(base+'/admin/access');
 const form=head.locator('.bq-access-form');
 await form.locator('select').nth(0).selectOption(manager.id);
 await form.locator('select').nth(1).selectOption('UZB006');
 await form.locator('input[type=checkbox]').first().check();
 await Promise.all([head.waitForResponse(r=>r.url().endsWith('/api/admin/access')&&r.request().method()==='POST'&&r.ok()),form.locator('button[type=submit]').click()]);
 const regional=await staff(browser,manager);
 await regional.goto(base+'/admin/orders');
 await regional.getByText('QA Namangan shop',{exact:true}).first().waitFor();
 assert.equal(await regional.getByText('QA Bukhara shop',{exact:true}).count(),0);
 await head.goto(base+'/admin/orders');
 await head.getByText('QA Namangan shop',{exact:true}).first().waitFor();
 await head.getByText('QA Bukhara shop',{exact:true}).waitFor();
 for(const page of [regional,head]){
   const row=page.getByRole('listitem').filter({hasText:'#'+order.id.slice(0,8)});
   await row.getByText(/Принят|Qabul qilindi|Accepted/i).waitFor();
   assert.match(await row.innerText(),/42\D?000 UZS/);
 }
 // Real browser check of per-staff password rotation, current-session continuity and revocation.
 async function checkOwnPasswordRotation(staffPage,identity){
  const otherDevice=await staff(browser,identity);
  const previousPassword=identity.password;
  const newPassword=randomBytes(24).toString('hex');
  await staffPage.goto(base+'/admin/security');
  await staffPage.locator('#bq-admin-current').fill(previousPassword);
  await staffPage.locator('#bq-admin-new').fill(newPassword);
  await staffPage.locator('#bq-admin-repeat').fill(newPassword);
  const responsePromise=staffPage.waitForResponse(r=>r.url()===base+'/api/admin/password'&&r.request().method()==='POST');
  await staffPage.locator('.bq-admin-sec-submit').click();
  assert.equal((await responsePromise).status(),200);
  await staffPage.locator('.bq-admin-sec-success').waitFor();
  await otherDevice.goto(base+'/admin/security');
  await otherDevice.waitForURL(base+'/admin/login');
  const oldCredentials=identity.login.startsWith('+')
   ?{phone:identity.login,password:previousPassword}
   :{login:identity.login,password:previousPassword};
  const oldLogin=await fetch(base+'/api/admin/session',{
   method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-BQ-Admin':'1'},
   body:JSON.stringify(oldCredentials)
  });
  assert.equal(oldLogin.status,401);
  identity.password=newPassword;
  const fresh=await staff(browser,identity);
  await fresh.goto(base+'/admin/security');
  await fresh.locator('#bq-admin-current').waitFor();
  await staffPage.goto(base+'/admin/orders');
  await staffPage.waitForURL(base+'/admin/orders');
  await otherDevice.context().close();
  await fresh.context().close();
 }
 console.log('Checking own-password security for central and regional staff');
 await checkOwnPasswordRotation(head,supervisor);
 await checkOwnPasswordRotation(regional,manager);
 console.log('PASS: own-password rotation preserves current session and revokes other devices for both staff roles.');
 if(process.env.BQ_CHECKOUT_ONLY==='1'){console.log('PASS: browser checkout, partner acceptance, customer status and regional admin visibility.');process.exitCode=0;}else{
 // Exercise dispatch with independent passenger, driver and administrator sessions.
 let mobileBrowser;
 if(process.env.BQ_ANDROID_PASSENGER==='1'){
  mobileBrowser=await chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:20000});
  const context=mobileBrowser.contexts()[0];
  await context.addCookies([{name:cookieName,value:cookieValue,url:base,httpOnly:true}]);
  client=context.pages()[0]||await context.newPage();
  client.setDefaultTimeout(30000);
  await client.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  console.log('Passenger browser running on Android',await client.evaluate(()=>navigator.userAgent));
 }
 client.setDefaultTimeout(25000);
 client.on('response',r=>{if(r.url().includes('/api/taxi/')&&r.status()>=400)console.log('Passenger API:',r.status());});
 const watchdog=setTimeout(async()=>{
   console.error('Dispatch check exceeded two minutes');
   for(const ctx of browser.contexts())for(const page of ctx.pages())console.error('Open page:',page.url());
   process.exit(1);
 },120000);
 watchdog.unref();
 console.log('Starting city taxi flow');
 const taxi='/api/taxi/';
 async function driverPage(phone,region,plate){
  const user=await db.query("INSERT INTO users(role,phone) VALUES('customer',$1) RETURNING id",[phone]);
  const session=await verifiedSession(user.rows[0].id,phone,'customer');
  await db.query(`INSERT INTO drivers(first_name,last_name,phone_e164,region_code,vehicle_make,vehicle_model,license_plate,city_rides,intercity_rides,created_by,status)
    VALUES('QA','Driver',$1,$2,'Chevrolet','Cobalt',$3,true,false,$4,'active')`,[phone,region,plate,supervisor.id]);
  console.log('Opening driver session',plate);
  const page=await browser.newPage();
  await page.context().addCookies([{name:'bq_customer_session',value:session.split('=')[1],url:base,httpOnly:true}]);
  page.setDefaultTimeout(25000);
  page.on('response',r=>{if(r.url().includes('/api/taxi/')&&r.status()>=400)console.log('Driver API:',r.status());});
  await page.goto(base+'/taxi/driver');
  await page.locator('[data-action=online]').click();
  await page.locator('[data-action=offline]').waitFor();
  console.log('Driver is online',plate);
  return {page,session,plate};
 }
 const drivers=[];
 for(const [phone,region,plate] of [['+998000000051','UZB006','50A111AA'],['+998000000052','UZB006','50A112AA'],['+998000000053','UZB002','80A113AA']]){
  drivers.push(await driverPage(phone,region,plate));
 }
 await client.evaluate(()=>localStorage.setItem('birqadam-taxi-city','UZB006D001'));
 console.log('Entering taxi page');
 await client.goto(base+'/services/transport');
 await client.locator('#bq-city-pickup').fill('QA Namangan station');
 await client.locator('#bq-city-dropoff').fill('QA Namangan market');
 const created=client.waitForResponse(r=>r.url()===base+taxi+'passenger'&&r.request().method()==='POST');
 await client.locator('[data-action=book]').click();
 const creation=await created;
 assert.equal(creation.status(),200);
 console.log('Trip created');
 const trip=await client.locator('[data-trip]').first().getAttribute('data-trip',{timeout:15000});
 assert.ok(trip);
 console.log('Passenger receipt visible');
 const card='[data-trip="'+trip+'"]';
 await Promise.all(drivers.slice(0,2).map(d=>d.page.locator(card).waitFor()));
 console.log('Both eligible drivers received the trip');
 const elsewhere=drivers[2].page;
 await elsewhere.waitForResponse(r=>r.url()===base+taxi+'driver'&&r.ok(),{timeout:15000});
 assert.equal(await elsewhere.locator(card).count(),0);
 console.log('Both drivers can see the trip');
 const attempts=await Promise.all(drivers.slice(0,2).map(async d=>{
  const reply=d.page.waitForResponse(r=>r.url()===base+taxi+'driver'&&r.request().method()==='POST');
  await d.page.locator(card+' [data-action=accept]').click();
  return (await reply).status();
 }));
 assert.deepEqual([...attempts].sort(),[200,409]);
 console.log('Race finished');
 const winner=drivers[attempts.indexOf(200)];
 await client.locator(card).getByText(new RegExp(winner.plate)).waitFor();
 await winner.page.locator(card+' [data-action=start]').click();
 await client.locator(card).getByText(/^(В пути|Yo‘lda|On the way)$/).waitFor();
 await winner.page.locator(card+' [data-action=finish]').click();
 await client.locator(card).getByText(/^(Поездка завершена|Safar yakunlandi|Trip completed)$/).waitFor();
 console.log('Passenger saw completion');
 const foreign=await db.query("INSERT INTO city_rides(customer_id,request_key,region_code,area,pickup,destination,seats,status) VALUES($1,gen_random_uuid(),'UZB002','QA','QA Bukhara station','QA Bukhara market',1,'completed') RETURNING id",[customer.id]);
 for(const staffPage of [head,regional]){
  staffPage.setDefaultTimeout(20000);
  await staffPage.goto(base+'/admin/rides');
  console.log('Ride journal',staffPage.url(),await staffPage.locator('body').innerText().then(x=>x.slice(0,220)));
  await staffPage.locator(card).waitFor();
  assert.equal(await staffPage.locator('[data-trip="'+foreign.rows[0].id+'"]').count(),staffPage===head?1:0);
 }
 clearTimeout(watchdog);
 if(mobileBrowser)await mobileBrowser.close();
 console.log('PASS: city taxi online, region dispatch, single winner, passenger updates, completion and admin scope.');
 console.log('PASS: customer navigation, supervisor grants, regional and nationwide orders in Chromium.');
 }
} catch(error){
 for(const context of browser.contexts())for(const page of context.pages())console.error('CHECK FAILED AT',page.url(),await page.locator('body').innerText({timeout:3000}).then(t=>t.slice(0,2500)).catch(()=>''));
 throw error;
} finally {await browser.close();await db.end();}
