import assert from 'node:assert/strict';
import {randomBytes,scryptSync} from 'node:crypto';
import pg from 'pg';

const dbUrl = new URL(process.env.DATABASE_URL);
assert.ok(['localhost','127.0.0.1'].includes(dbUrl.hostname) &&
 (dbUrl.pathname==='/onboarding_test'||process.env.BQ_ISOLATED_E2E==='1'&&dbUrl.pathname==='/postgres'),
 'Integration tests must NEVER connect to a remote or production database');
const db = new pg.Client({connectionString:dbUrl.href});
const base = process.env.BQ_TEST_BASE_URL||'http://localhost:3000';
async function request(path, status, {method='GET', body, cookie}={}) {
  const response = await fetch(base+path, {method, headers:{
    Origin:base, 'X-BQ-Admin':'1','Content-Type':'application/json', ...(cookie ? {Cookie:cookie} : {})
  },body:body && JSON.stringify(body)});
  const result = await response.json();
  if(response.status!==status)console.error('ISOLATED TEST HTTP FAILURE',method,path,{expected:status,actual:response.status,error:result?.error,requestUrl:response.url});
  assert.equal(response.status,status,method+' '+path+' '+JSON.stringify(result));
  return {result,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
async function manager(login, region, district=null) {
  const password=randomBytes(20).toString('hex'),salt=randomBytes(16);
  const hash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
  const {rows:[{id}]}=await db.query("INSERT INTO users(username,phone,role) VALUES($1,NULL,'admin') RETURNING id",[login]);
  await db.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[id,hash]);
  await db.query('INSERT INTO admin_territory_assignments(admin_id,region_code,district_code,can_review_applications,can_manage_partners,assigned_by) VALUES($1,$2,$3,true,true,$1)',[id,region,district]);
  const {cookie}=await request('/api/admin/session',200,{method:'POST',body:{login,password}});
  assert.ok(cookie);
  return cookie;
}
const queue='/api/admin/applications';
const listing='/api/market/partners?kind=service&category=education_tutors&region=';
const name='TEST ONLY — Namangan tutor';
const list=async(region)=>(await request(listing+region,200)).result.data;
await db.connect();
try {
  const namangan=await manager('qa_namangan','UZB006');
  const other=await manager('qa_bukhara','UZB002');
  const application={name,contactName:'TEST ONLY',phone:'+998000000013',kind:'service',category:'education_tutors',regionCode:'UZB006',city:'Namangan',address:'',description:'Synthetic onboarding test',consent:true};
  await request('/api/partner-applications',201,{method:'POST',body:application});
  const {result:{data}}=await request(queue,200,{cookie:namangan});
  const entry=data.find(a=>a.name===name);
  assert.equal(entry?.status,'pending');
  assert.equal(entry.regionCode,'UZB006');
  assert.equal((await request(queue,200,{cookie:other})).result.data.length,0);
  assert.equal((await list('UZB006')).length,0);
  console.log('Submitted through the public form API; routed to the Namangan manager.');
  await request(queue+'/'+entry.id,200,{method:'PATCH',cookie:namangan,body:{status:'approved'}});
  const approved=(await request(queue,200,{cookie:namangan})).result.data.find(a=>a.id===entry.id);
  assert.equal(approved.status,'approved');
  assert.equal(approved.isPublished,false);
  assert.equal((await list('UZB006')).length,0);
  const route='/api/admin/partners/'+approved.partnerId;
  await request(route,200,{method:'PATCH',cookie:namangan,body:{active:true}});
  const rows=await list('UZB006');
  assert.deepEqual(rows.map(r=>r.name),[name]);
  assert.equal((await list('UZB002')).length,0);
  assert.equal((await request('/api/market/partners?kind=restaurant',200)).result.data.length,0);
  await request('/api/market/partners/'+approved.partnerId,200);
  await request(route,200,{method:'PATCH',cookie:namangan,body:{active:false}});
  assert.equal((await list('UZB006')).length,0);
  console.log('Approval, separate publication, correct catalog placement and withdrawal passed.');
  const pop=await manager('qa_pop','UZB006','UZB006D001');
  const neighbor=await manager('qa_neighbor','UZB006','UZB006D002');
  const one={name:'QA Pop worker',contactName:'QA Owner',phone:'+998000000014',
   kind:'service',category:'electrician',regionCode:'UZB006',
   districtCode:'UZB006D001',city:'Pop',address:'QA',description:'TEST',consent:true};
  const two={...one,name:'QA Elsewhere worker',phone:'+998000000015',districtCode:'UZB006D002',city:'Namangan'};
  await request('/api/partner-applications',201,{method:'POST',body:one});
  await request('/api/partner-applications',201,{method:'POST',body:two});
  const popList=(await request(queue,200,{cookie:pop})).result.data;
  assert.equal(popList.length,1,'Pop administrator sees only Pop district');
  assert.equal(popList[0].name,one.name);
  const otherList=(await request(queue,200,{cookie:neighbor})).result.data;
  assert.equal(otherList.length,1,'Neighbor administrator sees only their district');
  await request(queue+'/'+otherList[0].id,403,{method:'PATCH',cookie:pop,body:{status:'approved'}});
  for(const path of ['/admin/applications','/admin/partners']){
   const page=await fetch(base+path,{headers:{Cookie:pop},redirect:'manual'});
   assert.equal(page.status,200,'District-only staff should open '+path);
  }
  await request(queue+'/'+popList[0].id,200,{method:'PATCH',cookie:pop,body:{status:'approved'}});
  const popApproved=(await request(queue,200,{cookie:pop})).result.data.find(a=>a.id===popList[0].id);
  assert.ok(popApproved.partnerId);
  await request('/api/admin/partners/'+popApproved.partnerId,403,{method:'PATCH',cookie:neighbor,body:{active:true}});
  await request('/api/admin/partners/'+popApproved.partnerId,200,{method:'PATCH',cookie:pop,body:{active:true}});
  const restricted=(await request('/api/admin/partners',200,{cookie:pop})).result.data;
  assert.ok(restricted.some(p=>p.id===popApproved.partnerId));
  assert.ok(!restricted.some(p=>p.name===two.name));
  console.log('PASS: district routing, authenticated staff pages and cross-district API denial.');

} finally {await db.end();}
