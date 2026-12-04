// Real Next.js HTTP flows against a disposable in-memory PostgreSQL instance.
// The database never uses any preview or production credentials.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {createHash,randomBytes,scryptSync} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const web=join(root,'apps/web'),sqlDir=join(root,'services/api/sql');
const base='http://localhost:3076';
const dbUrl='postgres://postgres:postgres@127.0.0.1:55499/postgres';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let db,server,site;
async function request(path,status,{method='GET',cookie,body}={}){
 const response=await fetch(base+path,{
  method,redirect:'manual',
  headers:{Origin:base,'X-BQ-Admin':'1',
   ...(cookie?{Cookie:cookie}:{}),
   ...(body!==undefined?{'Content-Type':'application/json'}:{})},
  ...(body!==undefined?{body:JSON.stringify(body)}:{})
 });
 const data=await response.json().catch(()=>null);
 if(response.status!==status)console.error('TEST HTTP FAILED',method,path,'expected',status,'actual',response.status,'error',data?.error);
 assert.equal(response.status,status,method+' '+path+' '+JSON.stringify(data));
 return {data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
async function login(login,password){
 const r=await request('/api/admin/session',200,{method:'POST',body:{login,password}});
 assert.ok(r.cookie?.startsWith('bq_admin_session='));
 return r.cookie;
}
async function createStaff(cookie,username,districtCode,{canManagePartners=true,canReviewApplications=true}={}){
 const password=randomBytes(24).toString('hex');
 const r=await request('/api/admin/admin-accounts',201,{method:'POST',cookie,body:{
  name:'QA '+username,login:username,password,regionCode:'UZB006',districtCode,
  canManagePartners,canReviewApplications}});
 return {cookie:await login(username,password),id:r.data.id};
}
async function main(){
 assert.equal(new URL(dbUrl).hostname,'127.0.0.1');
 db=await PGlite.create();
 const manifest=await readFile(join(root,'services/api/src/migration-list.ts'),'utf8');
 const canonical=manifest.split('export const legacyDraftMigrations=')[0];
 const names=[...canonical.matchAll(/'(\d{3}_[^']+\.sql)'/g)].map(match=>match[1]);
 assert.ok(names.length>=28);
 const known=new Set(await readdir(sqlDir));
 for(const name of names){
  assert.ok(known.has(name));
  const sql=(await readFile(join(sqlDir,name),'utf8'))
   .replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;','');
  await db.exec(sql);
 }
 console.log('PASS: '+names.length+' canonical schema migrations in disposable HTTP database.');
 const salt=randomBytes(16),password=randomBytes(24).toString('hex');
 const digest='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
 const {rows:[superAdmin]}=await db.query(
  "INSERT INTO users(username,phone,display_name,role) VALUES('qa_owner',NULL,'QA Owner','super_admin') RETURNING id");
 await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[superAdmin.id,digest]);
 server=new PGLiteSocketServer({db,host:'127.0.0.1',port:55499});
 await server.start();
 const env={...process.env,DATABASE_URL:dbUrl,BQ_DATABASE_NAME:'postgres',
  BQ_ISOLATED_E2E:'1',BQ_TEST_BASE_URL:base,NODE_ENV:'development',
  BQ_CUSTOMER_ORDERING_ENABLED:'true',BQ_PARTNER_PORTAL_ENABLED:'true',BQ_DELIVERY_ENABLED:'true',
  BQ_TELEGRAM_LOGIN_ENABLED:'false',BQ_PHONE_OTP_ENABLED:'false',
  NEXT_TELEMETRY_DISABLED:'1'};
 delete env.PGSSLMODE;delete env.PGSSLROOTCERT;
 site=spawn(process.execPath,[createRequire(import.meta.url).resolve('next/dist/bin/next'),
  'dev','--hostname','localhost','--port','3076'],{
   cwd:web,env,stdio:['ignore','pipe','pipe']});
 let recent='';
 for(const stream of [site.stdout,site.stderr])stream.on('data',chunk=>{
  recent=(recent+chunk.toString()).slice(-5000);
 });
 let started=false;
 for(let i=0;i<75;i++){
  if(site.exitCode!==null)throw Error('Next server stopped: '+recent);
  try{if((await fetch(base+'/apply',{signal:AbortSignal.timeout(1500)})).ok){started=true;break}}catch{}
  await sleep(1000);
 }
 if(!started)throw Error('Next dev not responding: '+recent);
 try{
  // The launch checklist contains no provider credentials and is Super Admin only.
  const setupNoSession=await fetch(base+'/admin/partner-auth-setup',{redirect:'manual'});
  const setupAnonymousBody=await setupNoSession.text();
  assert.ok(!setupAnonymousBody.includes('Подключение входа партнёров'),
   'Unauthenticated visitor must not read partner auth readiness');
  const ownerSetup=await fetch(base+'/admin/partner-auth-setup',{headers:{Cookie:await login('qa_owner',password)}});
  assert.equal(ownerSetup.status,200);
  const setupText=await ownerSetup.text();
  assert.ok(setupText.includes('Подключение входа партнёров'));
  assert.ok(!setupText.includes('test_only_hmac_secret')&&!setupText.includes('TWILIO_AUTH_TOKEN='),
   'Readiness page must never display credential values');
  console.log('PASS: partner login checklist is Super Admin protected and contains no secrets.');

  // Public OTP routes fail closed while no trusted SMS provider is configured.
  for(const role of ['customer','driver','courier','partner']){
   const page=await fetch(base+'/phone-login?role='+role);
   assert.equal(page.status,200,'Phone login page must be reachable: '+role);
   if(role==='partner'){
    const html=await page.text();
    // Even if partner portal is in QA mode, no verifier means no fake login affordance.
    assert.equal(html.includes('href="/api/auth/telegram/start?role=partner"'),false,
      'Partner sign-in must not offer unavailable Telegram OAuth');
    assert.ok(html.includes('href="/apply"'),'Unavailable verifier must offer legitimate application route');
   }
  }
  for(const action of ['send','check']){
   const response=await fetch(base+'/api/auth/phone/'+action,{
    method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-bq-phone-otp':'1'},
    body:JSON.stringify(action==='send'?{phone:'+998901234567',role:'customer'}:
     {phone:'+998901234567',role:'customer',code:'123456'})
   });
   assert.equal(response.status,503,'OTP must not issue a session without a provider');
   assert.equal((await response.json()).error,'phone_login_not_configured');
   assert.equal(response.headers.get('set-cookie'),null,'Disabled phone login must not set cookies');
  }
  const maliciousLogout=await fetch(base+'/api/auth/phone/logout',{
   method:'POST',headers:{Origin:'https://untrusted.example',
    'Content-Type':'application/json','x-bq-phone-otp':'1'},
   body:JSON.stringify({role:'customer'})
  });
  assert.equal(maliciousLogout.status,403);
  const otpRows=await db.query('SELECT count(*)::int AS total FROM phone_otp_attempts');
  assert.equal(otpRows.rows[0].total,0,'Disabled OTP must not consume attempts or touch identities');
  console.log('PASS: all four SMS login pages render and unconfigured OTP stays fail-closed.');

  // Telegram OIDC must remain impossible without a registered BotFather client.
  for(const role of ['customer','driver','courier','partner']){
   const redirect=await fetch(base+'/api/auth/telegram/start?role='+role,{redirect:'manual'});
   assert.equal(redirect.status,303,'Telegram must refuse when no bot is configured');
   const to=new URL(redirect.headers.get('location'));
   assert.equal(to.pathname,'/phone-login');
   assert.equal(to.searchParams.get('role'),role);
   assert.equal(to.searchParams.get('telegram'),'unavailable');
   assert.equal(redirect.headers.get('set-cookie'),null);
  }
  const rawCallback=await fetch(base+'/api/auth/telegram/callback?state=fake&code=fake',{redirect:'manual'});
  assert.equal(rawCallback.status,303);
  assert.equal(new URL(rawCallback.headers.get('location')).searchParams.get('telegram'),'unavailable');

  // A trusted Telegram OIDC event is distinct from an SMS verification and
  // is accepted only when auth_provider matches that exact verified identity.
  const {rows:[telegramBuyer]}=await db.query(
   "INSERT INTO users(role,phone,display_name) VALUES('customer','+998000000088','QA Telegram Buyer') RETURNING id");
  const {rows:[telegramIdentity]}=await db.query(
   "INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at) "+
   "VALUES($1,'telegram_oidc','9000099',date_trunc('second',now())) RETURNING verified_at",
   [telegramBuyer.id]);
  const telegramSessionToken=randomBytes(32).toString('hex');
  await db.query(
   "INSERT INTO customer_sessions(token_hash,customer_id,phone_verified_at,auth_provider,expires_at) "+
   "VALUES($1,$2,$3,'telegram_oidc',now()+interval '1 hour')",
   [createHash('sha256').update(telegramSessionToken).digest('hex'),telegramBuyer.id,telegramIdentity.verified_at]);
  const tgHeaders={Cookie:'bq_customer_session='+telegramSessionToken};
  const telegramOrders=await fetch(base+'/api/orders',{headers:tgHeaders});
  assert.equal(telegramOrders.status,200,'Telegram verified customer must read own order history');
  assert.deepEqual((await telegramOrders.json()).data,[]);
  const telegramProfile=await fetch(base+'/profile',{headers:tgHeaders});
  assert.equal(telegramProfile.status,200);
  assert.ok((await telegramProfile.text()).includes('QA Telegram Buyer'),
   'Profile must not display an authenticated Telegram customer as Guest');
  await db.query(
   "UPDATE customer_sessions SET auth_provider='phone_otp' WHERE customer_id=$1",[telegramBuyer.id]);
  const spoofed=await fetch(base+'/api/orders',{headers:tgHeaders});
  assert.equal(spoofed.status,401,'Telegram verification is not a fake SMS OTP identity');
  console.log('PASS: Telegram OIDC disabled flow; authorized profile and provider-isolated customer sessions.');

  const ownerCookie=await login('qa_owner',password);
  const pop=await createStaff(ownerCookie,'qa_pop_admin','UZB006D001');
  const neighbor=await createStaff(ownerCookie,'qa_neighbor_admin','UZB006D002');
  const reviewer=await createStaff(ownerCookie,'qa_review_only','UZB006D001',{canManagePartners:false});
  // Full HTTP onboarding checks against disposable PGlite.
  const termsBase={kind:'hotel',category:'other',storeCategories:[],regionCode:'UZB006',
   districtCode:'UZB006D001',city:'Namangan',address:'',description:'Disposable tariff test',
   photoUrl:'',publicPhone:'',contactName:'',workingHours:'',landmark:'',websiteUrl:'',telegramUrl:''};
  const free={trialDays:30,commissionBps:300,monthlyFeeUzs:'80000',connectionFeeUzs:'0',contractMonths:12};
  const paid={trialDays:0,commissionBps:500,monthlyFeeUzs:'120000',connectionFeeUzs:'20000',contractMonths:6};
  const freeBody={...termsBase,name:'QA FREE HOTEL',ownerPhone:'+998000000231',onboardingTariff:free};
  const paidBody={...termsBase,name:'QA PAID HOTEL',ownerPhone:'+998000000232',onboardingTariff:paid};
  await request('/api/admin/partners',403,{method:'POST',cookie:pop.cookie,body:freeBody});
  const {data:{id:freeId}}=await request('/api/admin/partners',201,{method:'POST',cookie:ownerCookie,body:freeBody});
  const {data:{id:paidId}}=await request('/api/admin/partners',201,{method:'POST',cookie:ownerCookie,body:paidBody});
  for(const [id,terms] of [[freeId,free],[paidId,paid]]){
   const initial=(await db.query('SELECT * FROM partner_tariff_terms WHERE partner_id=$1',[id])).rows[0];
   assert.equal(initial.trial_days,terms.trialDays);
   assert.equal(initial.commission_bps,terms.commissionBps);
   assert.equal(String(initial.monthly_fee_uzs),terms.monthlyFeeUzs);
   assert.equal(initial.contract_months,terms.contractMonths);
   assert.equal(initial.activated_at,null);
   await request('/api/admin/partners/'+id,200,{method:'PATCH',cookie:ownerCookie,body:{active:true}});
   const active=(await db.query('SELECT * FROM partner_tariff_terms WHERE partner_id=$1',[id])).rows[0];
   const time=v=>new Date(v).getTime();
   assert.ok(Math.abs((time(active.trial_ends_at)-time(active.activated_at))-terms.trialDays*86400000)<1000);
   assert.ok(time(active.contract_ends_at)-time(active.activated_at)>terms.contractMonths*27*86400000);
   assert.equal(active.consent_confirmed_at,null);
   await request('/api/admin/partners/'+id,200,{method:'PATCH',cookie:ownerCookie,body:{active:false}});
   await request('/api/admin/partners/'+id,200,{method:'PATCH',cookie:ownerCookie,body:{active:true}});
   const after=(await db.query('SELECT activated_at,trial_ends_at FROM partner_tariff_terms WHERE partner_id=$1',[id])).rows[0];
   assert.equal(time(after.activated_at),time(active.activated_at));
   assert.equal(time(after.trial_ends_at),time(active.trial_ends_at));
  }
  const tariffRows=(await request('/api/admin/partner-terms',200,{cookie:ownerCookie})).data.data;
  assert.equal(tariffRows.find(r=>r.id===freeId)?.trialDays,30);
  assert.equal(tariffRows.find(r=>r.id===paidId)?.trialDays,0);
  console.log('PASS: free/paid onboarding, saved commission, trial and contract periods, non-reset on reactivation.');
  const form=(name,phone,districtCode)=>({
   name,contactName:'QA Owner',phone,kind:'service',category:'electrician',
   regionCode:'UZB006',districtCode,city:'Namangan',address:'',description:'Disposable test',
   consent:true
  });
  await request('/api/partner-applications',400,{method:'POST',
   body:form('QA bad district','+998000000041','UZB002D001')});
  await request('/api/partner-applications',201,{method:'POST',
   body:form('QA Pop electrician','+998000000042','UZB006D001')});
  await request('/api/partner-applications',201,{method:'POST',
   body:form('QA Neighbor electrician','+998000000043','UZB006D002')});
  const popRows=(await request('/api/admin/applications',200,{cookie:pop.cookie})).data.data;
  const nearRows=(await request('/api/admin/applications',200,{cookie:neighbor.cookie})).data.data;
  const reviewerRows=(await request('/api/admin/applications',200,{cookie:reviewer.cookie})).data.data;
  assert.equal(popRows.length,1);assert.equal(popRows[0].name,'QA Pop electrician');
  assert.equal(nearRows.length,1);assert.equal(nearRows[0].name,'QA Neighbor electrician');
  assert.equal(reviewerRows.length,1);
  assert.equal(reviewerRows[0].canPublish,false);
  assert.equal(popRows[0].canPublish,false,'Unapproved application cannot be published');
  // A submitted request must never appear in public search until reviewed
  // AND separately published by an authorized district administrator.
  const privateElectrician=(await request('/api/market/partners?kind=service&category=electrician&region=UZB006',200)).data;
  assert.deepEqual(privateElectrician.data,[],'Unreviewed electrician must not be visible');
  const neighborId=nearRows[0].id,popId=popRows[0].id;
  await request('/api/admin/applications/'+neighborId,403,
   {method:'PATCH',cookie:pop.cookie,body:{status:'approved'}});
  for(const path of ['/admin','/admin/partners','/admin/applications']){
   const r=await fetch(base+path,{redirect:'manual',headers:{Cookie:pop.cookie}});
   assert.equal(r.status,200,'Regional staff page denied: '+path);
  }
  await request('/api/admin/applications/'+popId,200,
   {method:'PATCH',cookie:pop.cookie,body:{status:'approved'}});
  const processed=(await request('/api/admin/applications',200,{cookie:pop.cookie})).data.data;
  const partnerId=processed.find(x=>x.id===popId)?.partnerId;
  assert.ok(partnerId);
  assert.equal(processed.find(x=>x.id===popId)?.canPublish,true);
  const limited=(await request('/api/admin/applications',200,{cookie:reviewer.cookie})).data.data;
  assert.equal(limited.find(x=>x.id===popId)?.canPublish,false,'Review-only staff cannot publish');
  await request('/api/admin/partners/'+partnerId,403,
   {method:'PATCH',cookie:reviewer.cookie,body:{active:true}});
  await request('/api/admin/partners/'+partnerId,403,
   {method:'PATCH',cookie:neighbor.cookie,body:{active:true}});
  await request('/api/admin/partners/'+partnerId,200,
   {method:'PATCH',cookie:pop.cookie,body:{active:true}});
  const partner=(await request('/api/admin/partners',200,{cookie:pop.cookie})).data.data;
  assert.ok(partner.some(x=>x.id===partnerId));
  // Complete the real public HTTP cycle for each newly added service.
  // Each new request uses a unique disposable number; no production data is touched.
  const newCategories=['plumber','electrician','repairs','cleaning','car_wash','laundry','veterinary','fitness'];
  for(const [index,category] of newCategories.entries()){
   if(category==='electrician'){
    const published=(await request('/api/market/partners?kind=service&category=electrician&region=UZB006',200)).data;
    assert.equal(published.data.length,1,'Approved and published electrician must be searchable');
    assert.equal(published.data[0].id,partnerId);
    continue;
   }
   const phone='+9980000001'+String(index).padStart(2,'0');
   const title='QA '+category+' service';
   const submission={...form(title,phone,'UZB006D001'),category};
   await request('/api/partner-applications',201,{method:'POST',body:submission});
   const pending=(await request('/api/admin/applications',200,{cookie:pop.cookie})).data.data
    .find(x=>x.name===title&&x.status==='pending');
   assert.ok(pending?.id,'Submitted '+category+' must be in the correct district review queue');
   const before=(await request('/api/market/partners?kind=service&category='+category+'&region=UZB006',200)).data;
   assert.deepEqual(before.data,[],'Pending '+category+' must be invisible publicly');
   await request('/api/admin/applications/'+pending.id,403,
    {method:'PATCH',cookie:neighbor.cookie,body:{status:'approved'}});
   await request('/api/admin/applications/'+pending.id,200,
    {method:'PATCH',cookie:pop.cookie,body:{status:'approved'}});
   const reviewed=(await request('/api/admin/applications',200,{cookie:pop.cookie})).data.data
    .find(x=>x.id===pending.id);
   assert.ok(reviewed?.partnerId,'Approved '+category+' must create a partner');
   const notYetPublished=(await request('/api/market/partners?kind=service&category='+category+'&region=UZB006',200)).data;
   assert.deepEqual(notYetPublished.data,[],'Reviewed but unpublished '+category+' must remain private');
   await request('/api/admin/partners/'+reviewed.partnerId,403,
    {method:'PATCH',cookie:reviewer.cookie,body:{active:true}});
   await request('/api/admin/partners/'+reviewed.partnerId,403,
    {method:'PATCH',cookie:neighbor.cookie,body:{active:true}});
   await request('/api/admin/partners/'+reviewed.partnerId,200,
    {method:'PATCH',cookie:pop.cookie,body:{active:true}});
   const published=(await request('/api/market/partners?kind=service&category='+category+'&region=UZB006',200)).data;
   assert.equal(published.data.length,1,'Published '+category+' must appear in the matching public category');
   assert.equal(published.data[0].id,reviewed.partnerId);
   assert.equal(published.data[0].category,category);
   const search=(await request('/api/market/partners?kind=service&category='+category+'&q='+encodeURIComponent(title)+'&region=UZB006',200)).data;
   assert.equal(search.data.length,1,'Published '+category+' must be discoverable by name');
   const foreignRegion=(await request('/api/market/partners?kind=service&category='+category+'&region=UZB005',200)).data;
   assert.deepEqual(foreignRegion.data,[],'Published '+category+' must not leak across region filters');
  }
  // Directly-created partner also starts inactive, even for a valid new category.
  const direct=await request('/api/admin/partners',201,{
   method:'POST',cookie:pop.cookie,body:{
    name:'QA manually added cleaning',ownerPhone:'+998000000199',kind:'service',category:'cleaning',
    storeCategories:[],regionCode:'UZB006',districtCode:'UZB006D001',city:'Namangan',
    address:'',description:'Disposable admin-only test partner',photoUrl:'',publicPhone:''
   }
  });
  const directId=direct.data.id;
  assert.ok(directId);
  const beforeDirect=(await request('/api/market/partners?kind=service&category=cleaning&region=UZB006',200)).data;
  assert.equal(beforeDirect.data.length,1,'Direct admin creation must not publish the new cleaning partner');
  await request('/api/admin/partners/'+directId,200,{method:'PATCH',cookie:pop.cookie,body:{active:true}});
  const afterDirect=(await request('/api/market/partners?kind=service&category=cleaning&region=UZB006',200)).data;
  assert.equal(afterDirect.data.length,2,'Explicit approval must publish the direct admin partner');
  console.log('PASS: Eight service categories traverse application, district review, activation and filtered public HTTP search; direct admin creation remains private.');

  // Upload six real gallery entries plus a logo and a cover through Next.js.
  // All bytes live in the disposable database and must remain district-private.
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/HRAAAAAASUVORK5CYII=','base64');
  const mediaForm=new FormData();
  mediaForm.set('order',JSON.stringify({
   logo:['new:logo:0'],cover:['new:cover:0'],
   gallery:Array.from({length:6},(_,i)=>'new:gallery:'+i)
  }));
  for(const role of ['logo','cover'])mediaForm.append(role,new File([png],role+'.png',{type:'image/png'}));
  for(let i=0;i<6;i++)mediaForm.append('gallery',new File([png],'gallery-'+i+'.png',{type:'image/png'}));
  const upload=await fetch(base+'/api/admin/partners/'+partnerId+'/media',{
   method:'PUT',headers:{Origin:base,'X-BQ-Admin':'1',Cookie:pop.cookie},body:mediaForm
  });
  const uploadData=await upload.json().catch(()=>null);
  assert.equal(upload.status,200,'Partner image upload failed: '+JSON.stringify(uploadData));
  const withImages=(await request('/api/admin/partners',200,{cookie:pop.cookie})).data.data.find(x=>x.id===partnerId);
  assert.equal(withImages.galleryCount,6);
  assert.ok(withImages.logoUrl?.endsWith('/media/'+withImages.logoUrl.split('/').at(-1)));
  assert.ok(withImages.coverUrl?.includes('/media/'));
  assert.equal(withImages.active,false,'Editing photos must return partner to moderation');
  const hiddenAfterPhoto=(await request('/api/market/partners?kind=service&category=electrician&region=UZB006',200)).data;
  assert.deepEqual(hiddenAfterPhoto.data,[],'Changing partner images must unpublish from new service directory');

  const ownerLogo=await fetch(base+withImages.logoUrl,{headers:{Cookie:pop.cookie}});
  assert.equal(ownerLogo.status,200);
  assert.equal(ownerLogo.headers.get('content-type'),'image/png');
  const foreignLogo=await fetch(base+withImages.logoUrl,{headers:{Cookie:neighbor.cookie}});
  assert.equal(foreignLogo.status,403,'Other district must not see private partner photos');
  const excessive=new FormData();
  excessive.set('order',JSON.stringify({logo:[],cover:[],gallery:Array.from({length:7},(_,i)=>'new:gallery:'+i)}));
  for(let i=0;i<7;i++)excessive.append('gallery',new File([png],'gallery-'+i+'.png',{type:'image/png'}));
  const seventh=await fetch(base+'/api/admin/partners/'+partnerId+'/media',{
   method:'PUT',headers:{Origin:base,'X-BQ-Admin':'1',Cookie:pop.cookie},body:excessive
  });
  assert.equal(seventh.status,400,'Partner editor must reject more than 6 gallery photos');
  // One private vehicle photo is uploaded from a device, not an external URL.
  // Driver activity must stay disabled until the administrator enables it.
  const driverInput={
   first:'QA',last:'Vehicle',phone:'+998000000066',region:'UZB006',
   make:'Chevrolet',model:'Cobalt',plate:'01 A 777 BC',city:true,intercity:false
  };
  await request('/api/admin/drivers',403,{cookie:pop.cookie,method:'POST',body:driverInput});
  const createdDriver=await request('/api/admin/drivers',201,
   {cookie:ownerCookie,method:'POST',body:driverInput});
  const driverId=createdDriver.data.id;
  assert.ok(driverId);
  const initialDriver=(await request('/api/admin/drivers',200,
   {cookie:ownerCookie})).data.data.find(row=>row.id===driverId);
  assert.equal(initialDriver.active,false,'New driver must start disabled');
  const mediaCapability=(await request('/api/admin/drivers',200,{cookie:ownerCookie})).data;
  assert.equal(mediaCapability.vehiclePhotosEnabled,true,'Schema migration must enable vehicle uploads');
  assert.equal(initialDriver.vehiclePhotoUrl,null);
  const driverPhotoPath='/api/admin/drivers/'+driverId+'/photo';
  const imageForm=new FormData();
  imageForm.append('photo',new File([png],'cobalt.png',{type:'image/png'}));
  const imageUpload=await fetch(base+driverPhotoPath,{method:'PUT',
   headers:{Origin:base,'X-BQ-Admin':'1',Cookie:ownerCookie},body:imageForm});
  assert.equal(imageUpload.status,200,'Authenticated vehicle photo upload must work');
  const withVehicle=(await request('/api/admin/drivers',200,
   {cookie:ownerCookie})).data.data.find(row=>row.id===driverId);
  assert.equal(withVehicle.vehiclePhotoUrl,driverPhotoPath);
  assert.equal(withVehicle.active,false,'Vehicle image must not auto-activate driver');
  const ownerVehicle=await fetch(base+driverPhotoPath,{headers:{Cookie:ownerCookie}});
  assert.equal(ownerVehicle.status,200);
  assert.equal(ownerVehicle.headers.get('content-type'),'image/png');
  const otherVehicle=await fetch(base+driverPhotoPath,{headers:{Cookie:pop.cookie}});
  assert.equal(otherVehicle.status,403,'Regional partner admin must not read private vehicle photo');
  const noVehicle=await fetch(base+driverPhotoPath);
  assert.equal(noVehicle.status,401,'Anonymous visitor must not read vehicle photo');
  const invalidImageForm=new FormData();
  invalidImageForm.append('photo',new File([Buffer.from('invalid pixels')],'fake.png',{type:'image/png'}));
  const invalidVehicle=await fetch(base+driverPhotoPath,{method:'PUT',
   headers:{Origin:base,'X-BQ-Admin':'1',Cookie:ownerCookie},body:invalidImageForm});
  assert.equal(invalidVehicle.status,400,'Fake image bytes must be rejected');
  await request(driverPhotoPath,200,{cookie:ownerCookie,method:'DELETE'});
  const afterRemoval=(await request('/api/admin/drivers',200,
   {cookie:ownerCookie})).data.data.find(row=>row.id===driverId);
  assert.equal(afterRemoval.vehiclePhotoUrl,null);
  await request(driverPhotoPath,404,{cookie:ownerCookie});
  const driverAfterDeletion=(await request('/api/admin/drivers',200,
   {cookie:ownerCookie})).data.data.find(row=>row.id===driverId);
  assert.equal(driverAfterDeletion.active,false);
  // Simulate an older production database on this disposable instance only.
  // Driver pages must remain operational, with uploads disabled, until migration.
  await db.exec('DROP TABLE driver_vehicle_media');
  const legacyDrivers=(await request('/api/admin/drivers',200,{cookie:ownerCookie})).data;
  assert.equal(legacyDrivers.vehiclePhotosEnabled,false,'Pre-migration UI must hide vehicle photo upload');
  assert.equal(legacyDrivers.data.find(row=>row.id===driverId)?.vehiclePhotoUrl,null);
  // Classifier staff operations are Super Admin only, and customer-facing
  // visibility is never enabled by these disposable HTTP tests.
  const listing={
   title:'QA gently used furniture',description:'A genuine sample item for private review only.',
   category:'items',city:'Namangan',phone:'+998000000055',price:185000
  };
  await request('/api/admin/classifieds',403,{cookie:pop.cookie,method:'POST',body:listing});
  const createdAd=await request('/api/admin/classifieds',201,
   {cookie:ownerCookie,method:'POST',body:listing});
  const adId=createdAd.data.id;
  assert.ok(adId);
  const beforeAd=(await request('/api/admin/classifieds',200,{cookie:ownerCookie})).data.data;
  assert.equal(beforeAd.find(x=>x.id===adId)?.status,'pending');
  await request('/api/admin/classifieds/'+adId,403,
   {cookie:pop.cookie,method:'PUT',body:listing});
  await request('/api/admin/classifieds/'+adId,200,
   {cookie:ownerCookie,method:'PATCH',body:{status:'approved'}});
  const unchangedAd=await request('/api/admin/classifieds/'+adId,200,
   {cookie:ownerCookie,method:'PUT',body:listing});
  assert.equal(unchangedAd.data.unchanged,true);
  assert.equal(unchangedAd.data.status,'approved','No-op save should keep approval');
  const updatedAd=await request('/api/admin/classifieds/'+adId,200,
   {cookie:ownerCookie,method:'PUT',body:{...listing,price:210000}});
  assert.equal(updatedAd.data.unchanged,false);
  assert.equal(updatedAd.data.status,'pending','Edited listing must return to review');
  await request('/api/admin/classifieds/'+adId,200,
   {cookie:ownerCookie,method:'PATCH',body:{status:'approved'}});
  // Admin image uploads go one file at a time and do not grant publication.
  const addAdImage=async()=>{
   const form=new FormData();
   form.append('photo',new File([png],'listing.png',{type:'image/png'}));
   return fetch(base+'/api/admin/classifieds/'+adId+'/media',{
    method:'POST',headers:{Origin:base,'X-BQ-Admin':'1',Cookie:ownerCookie},body:form});
  };
  for(let i=0;i<6;i++){
   const response=await addAdImage();
   const data=await response.json().catch(()=>null);
   assert.equal(response.status,200,'Add private ad photo '+i+': '+JSON.stringify(data));
  }
  const photos=(await request('/api/admin/classifieds/'+adId+'/media',200,
   {cookie:ownerCookie})).data.data;
  assert.equal(photos.length,6);
  const photoBytes=await fetch(base+photos[0].url,{headers:{Cookie:ownerCookie}});
  assert.equal(photoBytes.status,200);
  assert.equal(photoBytes.headers.get('content-type'),'image/png');
  const noDistrictAccess=await fetch(base+photos[0].url,{headers:{Cookie:pop.cookie}});
  assert.equal(noDistrictAccess.status,403,'Regional admin must never view central classifieds photos');
  const seventhAd=await addAdImage();
  assert.equal(seventhAd.status,409,'More than six admin photos must be rejected');
  const unreviewedAd=(await request('/api/admin/classifieds',200,
   {cookie:ownerCookie})).data.data.find(x=>x.id===adId);
  assert.equal(unreviewedAd.status,'pending');
  assert.equal(unreviewedAd.photos.length,6);
  await request('/api/admin/classifieds/'+adId+'/media/'+photos[2].id,200,
   {cookie:ownerCookie,method:'DELETE'});
  const reduced=(await request('/api/admin/classifieds/'+adId+'/media',200,
   {cookie:ownerCookie})).data.data;
  assert.deepEqual(reduced.map(p=>p.position),[0,1,2,3,4]);
  assert.equal((await addAdImage()).status,200,'Readding sixth photo after delete should work');
  const fullAgain=(await request('/api/admin/classifieds/'+adId+'/media',200,
   {cookie:ownerCookie})).data.data;
  assert.equal(fullAgain.length,6);
  // Full courier assignment chain, with verified identities ONLY in in-memory PGlite.
  // This is intentionally a real HTTP test; no external SMS or production writes.
  const makeVerified=async(role,phone,name)=>{
   const {rows:[user]}=await db.query(
    'INSERT INTO users(role,phone,display_name) VALUES($1,$2,$3) RETURNING id',[role,phone,name]);
   const {rows:[identity]}=await db.query(
    "INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at) VALUES($1,'phone_otp',$2,date_trunc('second',now())) RETURNING verified_at",
    [user.id,phone]);
   return {id:user.id,verified:identity.verified_at};
  };
  const ownerA=await makeVerified('partner','+998000000071','QA Store owner');
  const ownerB=await makeVerified('partner','+998000000072','QA Other owner');
  const buyer=await makeVerified('customer','+998000000073','QA Buyer');
  const driverA=await makeVerified('courier','+998000000074','QA Namangan courier');
  const driverB=await makeVerified('courier','+998000000075','QA Bukhara courier');
  const session=async(role,user)=>{
   const token=randomBytes(32).toString('hex');
   const digest=createHash('sha256').update(token).digest('hex');
   const table=role==='partner'?'partner_sessions':role==='courier'?'courier_sessions':'customer_sessions';
   const column=role==='partner'?'owner_id':role==='courier'?'courier_id':'customer_id';
   await db.query(`INSERT INTO ${table}(token_hash,${column},phone_verified_at,expires_at)
    VALUES($1,$2,$3,now()+interval '1 hour')`,[digest,user.id,user.verified]);
   return {token,cookie:'bq_'+role+'_session='+token};
  };
  const a=await session('partner',ownerA),b=await session('partner',ownerB);
  const courierSession=await session('courier',driverA),buyerSession=await session('customer',buyer);
  const {rows:[shop]}=await db.query(
   "INSERT INTO partners(owner_id,name,kind,city,region_code,is_active,address,public_phone) "+
   "VALUES($1,'QA Dispatch Store','store','Namangan','UZB006',true,'QA pickup street','+998000000076') RETURNING id",
   [ownerA.id]);
  // Check in-app reminders, owner-only tariff consent, and renewal authorization.
  await db.query(`INSERT INTO partner_tariff_terms(partner_id,trial_days,commission_bps,monthly_fee_uzs,
     connection_fee_uzs,contract_months,activated_at,trial_ends_at,contract_ends_at)
     VALUES($1,30,300,80000,0,12,now(),
     ((now() AT TIME ZONE 'Asia/Tashkent')::date + interval '1 day 12 hours') AT TIME ZONE 'Asia/Tashkent',
     now()+interval '12 months')`,[shop.id]);
  await request('/api/admin/partner-notifications',403,{method:'POST',cookie:pop.cookie});
  const first=(await request('/api/admin/partner-notifications',200,{method:'POST',cookie:ownerCookie})).data;
  assert.equal(first.inserted,2,'One admin event plus one owner event');
  assert.equal((await request('/api/admin/partner-notifications',200,{method:'POST',cookie:ownerCookie})).data.inserted,0);
  const ownNotices=(await request('/api/admin/partner-notifications',200,{cookie:ownerCookie})).data.data;
  assert.ok(ownNotices.some(n=>n.partnerId===shop.id&&n.eventType==='trial_1d'));
  const ownerConsent=async(cookie,partnerId)=>fetch(base+'/api/partner/terms',{method:'POST',
   headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},
   body:JSON.stringify({partnerId,accept:true})});
  assert.equal((await ownerConsent(b.cookie,shop.id)).status,403);
  assert.equal((await ownerConsent(a.cookie,shop.id)).status,200);
  assert.equal((await ownerConsent(a.cookie,shop.id)).status,200);
  assert.equal(Number((await db.query('SELECT COUNT(*) AS c FROM partner_tariff_consents WHERE partner_id=$1',[shop.id])).rows[0].c),1);
  const rate={partnerId:shop.id,commissionBps:450,monthlyFeeUzs:'95000',connectionFeeUzs:'0',contractMonths:6};
  await request('/api/admin/partner-renewals',403,{method:'POST',cookie:pop.cookie,body:rate});
  const proposal=(await request('/api/admin/partner-renewals',200,{method:'POST',cookie:ownerCookie,body:rate})).data;
  assert.equal((await db.query('SELECT commission_bps FROM partner_tariff_terms WHERE partner_id=$1',[shop.id])).rows[0].commission_bps,300);
  const respond=async(cookie,accept)=>fetch(base+'/api/partner/renewals',{method:'POST',
   headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},
   body:JSON.stringify({proposalId:proposal.id,accept})});
  assert.equal((await respond(b.cookie,true)).status,404);
  assert.equal((await respond(a.cookie,true)).status,200);
  assert.equal((await respond(a.cookie,true)).status,409);
  const updated=(await db.query('SELECT commission_bps,monthly_fee_uzs FROM partner_tariff_terms WHERE partner_id=$1',[shop.id])).rows[0];
  assert.equal(updated.commission_bps,450);assert.equal(String(updated.monthly_fee_uzs),'95000');
  assert.equal(Number((await db.query('SELECT COUNT(*) AS c FROM partner_tariff_consents WHERE partner_id=$1',[shop.id])).rows[0].c),2);
  console.log('PASS: reminder deduplication, restricted scheduling, verified consent and renewal audit.');
  const {rows:[dispatchOrder]}=await db.query(
   "INSERT INTO orders(customer_id,partner_id,total_uzs,delivery_address,recipient_name,recipient_phone,status) "+
   "VALUES($1,$2,22500,'QA buyer street','QA recipient','+998000000077','preparing') RETURNING id",
   [buyer.id,shop.id]);
  // Report must not leak another district's accrued financial rows.
  await db.query("UPDATE partners SET district_code='UZB006D001' WHERE id=$1",[shop.id]);
  const {rows:[otherShop]}=await db.query(
   "INSERT INTO partners(owner_id,name,kind,city,region_code,district_code,is_active) VALUES($1,'QA FINANCE OTHER DISTRICT','store','Namangan','UZB006','UZB006D002',true) RETURNING id",[ownerB.id]);
  const {rows:[otherOrder]}=await db.query("INSERT INTO orders(customer_id,partner_id,total_uzs,status,delivery_address) VALUES($1,$2,200000,'delivered','QA adjacent district') RETURNING id",[buyer.id,otherShop.id]);
  const financeInsert=`INSERT INTO order_financials(order_id,payment_route,commission_rate_bps,regional_share_bps,commission_uzs,regional_share_uzs,platform_share_uzs,accrued_at)
   VALUES($1,'platform',500,3000,10000,3000,7000,now())`;
  const {rows:[scopedOrder]}=await db.query(
    "INSERT INTO orders(customer_id,partner_id,total_uzs,status,delivery_address) VALUES($1,$2,180000,'delivered','QA scoped finance order') RETURNING id",
    [buyer.id,shop.id]);
  await db.query(financeInsert,[scopedOrder.id]);await db.query(financeInsert,[otherOrder.id]);
  const regionalIncome=await fetch(base+'/admin/my-income',{headers:{Cookie:pop.cookie}});
  assert.equal(regionalIncome.status,200);
  const regionalHtml=await regionalIncome.text();
  assert.ok(regionalHtml.includes('QA Dispatch Store'),'Assigned district partner must appear');
  assert.equal(regionalHtml.includes('QA FINANCE OTHER DISTRICT'),false,'Foreign district income must remain hidden');
  const otherIncome=await fetch(base+'/admin/my-income',{headers:{Cookie:neighbor.cookie}});
  assert.equal(otherIncome.status,200);
  const otherHtml=await otherIncome.text();
  assert.equal(otherHtml.includes('QA Dispatch Store'),false,'Neighbor must not see Pop district income');
  assert.ok(otherHtml.includes('QA FINANCE OTHER DISTRICT'));
  const noSession=await fetch(base+'/admin/my-income',{redirect:'manual'});
  const noSessionHtml=await noSession.text();
  assert.ok((noSession.status>=300&&noSession.status<400)||
    (noSession.status===200&&!noSessionHtml.includes('QA Dispatch Store')&&
      !noSessionHtml.includes('QA FINANCE OTHER DISTRICT')),
    'Anonymous request must not expose regional commission data');
  console.log('PASS: regional commission report scopes partner orders by district and rejects anonymous access.');
  await db.query('INSERT INTO courier_accounts(courier_id,region_code,approved_by) VALUES($1,$2,$3)',
   [driverA.id,'UZB006',superAdmin.id]);
  await db.query('INSERT INTO courier_accounts(courier_id,region_code,approved_by) VALUES($1,$2,$3)',
   [driverB.id,'UZB002',superAdmin.id]);
  const path='/api/partner/couriers?partnerId='+shop.id;
  await request(path,401);
  await request('/api/partner/couriers?partnerId=not-a-uuid',400,{cookie:a.cookie});
  const available=(await request(path,200,{cookie:a.cookie})).data;
  assert.deepEqual(available.data.map(c=>c.id),[driverA.id],
   'Partner must see only verified couriers of its own exact region');
  assert.equal(available.data[0].name,'QA Namangan courier');
  assert.equal('phone' in available.data[0],false,'Courier directory must not disclose private phone');
  const foreign=(await request(path,200,{cookie:b.cookie})).data;
  assert.deepEqual(foreign.data,[],'Another partner owner must not enumerate this store couriers');
  const assignment=async(cookie,courierId)=>fetch(base+'/api/partner/orders/'+dispatchOrder.id+'/courier',{
   method:'POST',headers:{Cookie:cookie,Origin:base,'Content-Type':'application/json','X-BQ-Partner':'1'},
   body:JSON.stringify({courierId})
  });
  assert.equal((await assignment(b.cookie,driverA.id)).status,404,'Foreign partner cannot assign courier');
  assert.equal((await assignment(a.cookie,driverB.id)).status,409,'Wrong-region courier must be rejected');
  assert.equal((await assignment(a.cookie,driverA.id)).status,200);
  assert.equal((await assignment(a.cookie,driverA.id)).status,200,'Repeat assignment must be idempotent');
  const workspace=(await request('/api/partner/workspace',200,{cookie:a.cookie})).data;
  const linked=workspace.data.orders.find(x=>x.id===dispatchOrder.id);
  assert.equal(linked.assignedCourierId,driverA.id,'Business must see assigned courier in the order card');
  assert.equal(linked.assignedCourierName,'QA Namangan courier');
  const noOrders=(await request('/api/partner/workspace',200,{cookie:b.cookie})).data;
  assert.equal(noOrders.data.orders.find(x=>x.id===dispatchOrder.id),undefined,
   'Other business cannot see dispatched customer recipient');
  const courierResponse=await fetch(base+'/api/courier/orders',{
   headers:{Authorization:'Bearer '+courierSession.token}});
  assert.equal(courierResponse.status,200);
  const courierData=await courierResponse.json();
  const assigned=courierData.data.find(x=>x.id===dispatchOrder.id);
  assert.equal(assigned.pickupAddress,'QA pickup street');
  assert.equal(assigned.deliveryAddress,'QA buyer street');
  assert.equal(assigned.recipientName,'QA recipient');
  const pickupResponse=await fetch(base+'/api/courier/orders/'+dispatchOrder.id+'/pickup',{
   method:'POST',headers:{Authorization:'Bearer '+courierSession.token,Origin:base}});
  assert.equal(pickupResponse.status,200,'Assigned courier must be allowed to collect the parcel');
  const receipt=await fetch(base+'/api/orders/'+dispatchOrder.id+'/receipt',{
   method:'POST',headers:{Cookie:buyerSession.cookie,Origin:base}});
  assert.equal(receipt.status,200,'Verified buyer confirms handoff, never courier alone');
  const state=(await db.query('SELECT status FROM orders WHERE id=$1',[dispatchOrder.id])).rows[0];
  assert.equal(state.status,'delivered');
  const financials=await db.query('SELECT count(*)::int AS count FROM order_financials WHERE order_id=$1',[dispatchOrder.id]);
  assert.equal(financials.rows[0].count,0,'Test delivery must not create payouts');
  console.log('PASS: isolated HTTP business courier picker, regional scope, assignment, pickup, buyer receipt and privacy.');

  const access=(await request('/api/admin/access',200,{cookie:ownerCookie})).data;
  const grant=access.assignments.find(x=>x.adminId===pop.id);
  assert.ok(grant?.id,'Pop assignment missing');
  await request('/api/admin/access',200,
   {method:'PATCH',cookie:ownerCookie,body:{assignmentId:grant.id}});
  const revoked=(await request('/api/admin/applications',200,{cookie:pop.cookie})).data.data;
  assert.deepEqual(revoked,[]);
  await request('/api/admin/partners/'+partnerId,403,
   {method:'PATCH',cookie:pop.cookie,body:{active:false}});
  const reviewerAfter=(await request('/api/admin/applications',200,{cookie:reviewer.cookie})).data.data;
  assert.equal(reviewerAfter.length,newCategories.length,'Review-only staff sees all applications in their assigned district');
  assert.ok(reviewerAfter.every(entry=>entry.canPublish===false),'Review-only staff must not publish any service');
  console.log('PASS: HTTP admin role separation, partner gallery, vehicle photo upload/private read/delete, image validation, classified edits, six-photo moderation and district access revocation.');
 }catch(e){console.error('NEXT TEST SERVER DIAGNOSTIC:',recent);throw e;}
}
try{await main()}finally{
 if(site){site.kill('SIGTERM');await sleep(300)}
 if(server)await server.stop().catch(()=>{});
 if(db)await db.close().catch(()=>{});
}
