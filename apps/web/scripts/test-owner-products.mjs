import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import pg from 'pg';

const url=new URL(process.env.DATABASE_URL);
assert.ok(url.hostname==='localhost' && url.pathname==='/onboarding_test');
const db=new pg.Client({connectionString:url.href});
const origin='http://localhost:3000';
async function call(path,status,{method='GET',cookie,body}={}){
  const form=body instanceof FormData;
  const response=await fetch(origin+path,{method,headers:{
    Origin:origin,'X-BQ-Partner':'1','X-BQ-Admin':'1',...(cookie?{Cookie:cookie}:{}),
    ...(!form?{'Content-Type':'application/json'}:{})
  },body:form?body:JSON.stringify(body)});
  const result=await response.json();
  assert.equal(response.status,status,method+' '+path+': '+JSON.stringify(result));
  return {result,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
// The isolated fixture models the state supplied by a successful OTP verifier.
async function owner(phone,name){
  const token=randomBytes(32).toString('hex');
  const hash=createHash('sha256').update(token).digest('hex');
  const {rows:[user]}=await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[phone]);
  await db.query(`WITH identity AS (INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at)
    VALUES($1,'phone_otp',$2,now()) RETURNING verified_at)
    INSERT INTO partner_sessions(owner_id,token_hash,phone_verified_at,expires_at)
    SELECT $1,$3,verified_at,now()+interval '15 minutes' FROM identity`,[user.id,phone,hash]);
  const {rows:[store]}=await db.query("INSERT INTO partners(owner_id,name,kind,city,region_code,is_active) VALUES($1,$2,'store','Namangan','UZB006',true) RETURNING id",[user.id,name]);
  return {id:store.id,cookie:'bq_partner_session='+token};
}
await db.connect();
try{
  const a=await owner('+998000000088','TEST shop A'),b=await owner('+998000000089','TEST shop B');
  for(const o of [a,b]){
    const workspace=await call('/api/partner/workspace',200,{cookie:o.cookie});
    assert.deepEqual(workspace.result.data.partners.map(p=>p.id),[o.id]);
  }
  const path='/api/partner/stores/'+a.id+'/offers',pub='/api/market/partners/'+a.id;
  await call(path,404,{cookie:b.cookie});
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  const form=new FormData();
  form.set('title','TEST product');form.set('price','18000');form.set('photo',new Blob([png],{type:'image/png'}),'product.png');
  const {result:{id}}=await call(path,201,{cookie:a.cookie,method:'POST',body:form});
  const item=(await call(path,200,{cookie:a.cookie})).result.offers.find(x=>x.id===id);
  assert.ok(item,'Owner can see the new product in their private list');
  assert.equal(item.price,'18000');assert.equal(item.active,false,'New products wait for admin review');
  assert.equal((await call(pub,200)).result.offers.length,0,'Draft products are not public');
  const update={method:'PATCH',body:{id,action:'price',price:21000}};
  await call(path,404,{...update,cookie:b.cookie});
  await call(path,200,{...update,cookie:a.cookie});
  const changed=(await call(path,200,{cookie:a.cookie})).result.offers.find(x=>x.id===id);
  assert.equal(changed.price,'21000');assert.equal(changed.active,false,'Price changes require re-review');
  assert.equal((await call(pub,200)).result.offers.length,0,'Edited products remain private until approval');
  await call(path,200,{cookie:a.cookie,method:'PATCH',body:{id,action:'withdraw'}});
  const withdrawn=(await call(path,200,{cookie:a.cookie})).result.offers.find(x=>x.id===id);
  assert.equal(withdrawn.active,false);
  assert.equal((await call(pub,200)).result.offers.length,0);
  console.log('PASS: owner scope, draft privacy, price re-review and withdrawal.');
}finally{await db.end();}
