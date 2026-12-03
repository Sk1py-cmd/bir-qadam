// Real HTTP + mobile Chromium verification, restricted to a disposable LOCAL CI database.
// Not designed to run against a preview or production Neon project.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,scryptSync} from 'node:crypto';
import pg from 'pg';

const dbUrl=new URL(process.env.DATABASE_URL||'');
assert.ok(['localhost','127.0.0.1'].includes(dbUrl.hostname),'Must use local PostgreSQL');
assert.equal(dbUrl.pathname,'/onboarding_test','Never seed production or preview data');
assert.ok(process.env.RUNNER_TEMP,'A disposable CI runner is required');
const {chromium}=createRequire(process.env.RUNNER_TEMP+'/bq-browser/package.json')('playwright');
const base='http://localhost:3000',db=new pg.Client({connectionString:dbUrl.href});

async function call(path,expected,{method='GET',body,cookie}={}){
 const multipart=body instanceof FormData;
 const response=await fetch(base+path,{method,headers:{Origin:base,'X-BQ-Admin':'1',
  ...(multipart?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},
  ...(body===undefined?{}:{body:multipart?body:JSON.stringify(body)})});
 const data=await response.json().catch(()=>({}));
 assert.equal(response.status,expected,method+' '+path+' -> '+JSON.stringify(data));
 return {data,response};
}
async function manager(phone,region){
 const pwd=randomBytes(20).toString('hex'),salt=randomBytes(16);
 const hashed='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(pwd,salt,64).toString('hex');
 const {rows:[{id}]}=await db.query("INSERT INTO users(role,phone) VALUES('admin',$1) RETURNING id",[phone]);
 await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[id,hashed]);
 await db.query('INSERT INTO admin_territory_assignments(admin_id,region_code,can_manage_partners,can_review_applications,assigned_by) VALUES($1,$2,true,true,$1)',[id,region]);
 const {response}=await call('/api/admin/session',200,{method:'POST',body:{phone,password:pwd}});
 const cookie=response.headers.get('set-cookie')?.split(';')[0];
 assert.ok(cookie?.startsWith('bq_admin_session='),'Admin needs an authenticated server session');
 return cookie;
}
const storeBase={name:'QA district groceries',ownerPhone:'+998000000095',kind:'store',
 category:'other',storeCategories:['groceries','flowers'],regionCode:'UZB006',city:'To‘raqo‘rg‘on',
 address:'QA test street 1',description:'Disposable catalog fixture',photoUrl:'',
 publicPhone:'+998000000097'};
const cafeBase={...storeBase,name:'QA district restaurant',kind:'restaurant',category:'cafe',
 storeCategories:[],ownerPhone:'+998000000096',address:'QA test street 2'};
const market=filters=>'/api/market/partners?'+new URLSearchParams(filters);
const region={kind:'store',region:'UZB006',place:'UZB006D006',store_category:'groceries'};
const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
await db.connect();
let browser;
try{
 const local=await manager('+998000000093','UZB006');
 const other=await manager('+998000000094','UZB002');
 assert.equal((await call(market(region),200)).data.data.length,0);
 // A district and store departments must match the region and the official taxonomy.
 await call('/api/admin/partners',400,{method:'POST',cookie:local,body:{...storeBase,city:'Jondor'}});
 await call('/api/admin/partners',400,{method:'POST',cookie:local,body:{...storeBase,storeCategories:[]}});
 await call('/api/admin/partners',400,{method:'POST',cookie:local,body:{...storeBase,storeCategories:['not-a-category']}});
 await call('/api/admin/partners',403,{method:'POST',cookie:other,body:storeBase});
 const {data:{id}}=await call('/api/admin/partners',201,{method:'POST',cookie:local,body:storeBase});
 assert.ok(id);
 const staffRows=(await call('/api/admin/partners',200,{cookie:local})).data.data;
 assert.deepEqual(staffRows.find(p=>p.id===id)?.storeCategories,['groceries','flowers']);
 assert.equal((await call('/api/admin/partners',200,{cookie:other})).data.data.some(p=>p.id===id),false);
 assert.equal((await call(market(region),200)).data.data.length,0);
 await call('/api/market/partners/'+id,404);
 const offersUrl='/api/admin/partners/'+id+'/offers';
 const offerData={title:'QA approved groceries',description:'Only an approved offer is public',
  price:18000,photoUrl:''};
 const {data:{id:offerId}}=await call(offersUrl,201,{method:'POST',cookie:local,body:offerData});
 // Test a real uploaded cover/logo and moderation-triggered reapproval.
 const media=new FormData();
 media.set('order',JSON.stringify({logo:['new:logo:0'],cover:['new:cover:0'],gallery:[]}));
 media.append('logo',new Blob([photo],{type:'image/png'}),'logo.png');
 media.append('cover',new Blob([photo],{type:'image/png'}),'cover.png');
 await call('/api/admin/partners/'+id+'/media',403,{method:'PUT',cookie:other,body:media});
 await call('/api/admin/partners/'+id+'/media',200,{method:'PUT',cookie:local,body:media});
 await call('/api/admin/partners/'+id,403,{method:'PATCH',cookie:other,body:{active:true}});
 await call('/api/admin/partners/'+id,200,{method:'PATCH',cookie:local,body:{active:true}});
 const entries=(await call(market(region),200)).data.data;
 assert.deepEqual(entries.map(e=>e.id),[id]);
 assert.deepEqual(entries[0].store_categories,['groceries','flowers']);
 assert.equal(entries[0].city,storeBase.city);
 assert.equal(entries[0].regionCode,storeBase.regionCode);
 assert.ok(entries[0].logoUrl&&entries[0].photoUrl);
 const image=await fetch(base+entries[0].photoUrl);
 assert.equal(image.status,200);
 assert.deepEqual(Buffer.from(await image.arrayBuffer()),photo);
 assert.equal((await call('/api/market/partners/'+id,200)).data.offers.length,0,
  'Private pending offer must not leak through approved business');
 await call(offersUrl+'/'+offerId,403,{method:'PATCH',cookie:other,body:{active:true}});
 await call(offersUrl+'/'+offerId,200,{method:'PATCH',cookie:local,body:{active:true}});
 const live=(await call('/api/market/partners/'+id,200)).data;
 assert.equal(live.partner.regionCode,'UZB006');
 assert.equal(live.offers[0].title,'QA approved groceries');
 assert.equal(live.offers[0].price,'18000');
 for(const department of ['groceries','flowers']){
  assert.deepEqual((await call(market({...region,store_category:department}),200)).data.data.map(p=>p.id),[id]);
 }
 assert.equal((await call(market({...region,region:'UZB002',place:'UZB006D006'}),400)).data.error,'Invalid place');
 assert.equal((await call(market({...region,place:'UZB006D005'}),200)).data.data.length,0);
 assert.equal((await call(market({...region,region:'UZB002',place:'UZB002D001'}),200)).data.data.length,0);
 browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(18000);
 await page.goto(base+'/shops/groceries');
 await page.locator('.bq-cat-region select').selectOption('UZB006');
 await page.locator('.bq-cat-location-controls select').nth(1).selectOption('UZB006D006');
 await page.locator('.bq-cat-partner-profile').filter({hasText:storeBase.name}).waitFor();
 const card=page.locator('.bq-cat-partner-profile').filter({hasText:storeBase.name});
 assert.equal(await card.locator('.bq-cat-partner-cover img').count(),1);
 await card.click();
 await page.waitForURL(base+'/market/partners/'+id);
 await page.getByRole('heading',{name:'QA approved groceries',exact:true}).waitFor();
 assert.equal(await page.locator('a[href="tel:+998000000097"]').count(),1);
 assert.equal(await page.locator('a[href^="https://www.google.com/maps/search/"]').count(),1);
 // A restaurant goes through the same scoped approval workflow but not store departments.
 const {data:{id:cafeId}}=await call('/api/admin/partners',201,{method:'POST',cookie:local,body:cafeBase});
 assert.equal((await call(market({kind:'restaurant',region:'UZB006',place:'UZB006D006'}),200)).data.data.length,0);
 await call('/api/admin/partners/'+cafeId,200,{method:'PATCH',cookie:local,body:{active:true}});
 await page.goto(base+'/restaurants');
 await page.locator('.bq-cat-region select').selectOption('UZB006');
 await page.locator('.bq-cat-location-controls select').nth(1).selectOption('UZB006D006');
 await page.getByText(cafeBase.name,{exact:true}).waitFor();
 assert.deepEqual((await call(market({kind:'restaurant',region:'UZB006',place:'UZB006D006'}),200)).data.data.map(p=>p.id),[cafeId]);
 // Later disabling a partner must revoke its public profile immediately.
 await call('/api/admin/partners/'+id,200,{method:'PATCH',cookie:local,body:{active:false}});
 assert.equal((await call(market(region),200)).data.data.length,0);
 await call('/api/market/partners/'+id,404);
 console.log('PASS: real admin create/review, region and district isolation, store categories, image upload, offers, mobile customer discovery and partner withdrawal.');
}finally{if(browser)await browser.close();await db.end();}
