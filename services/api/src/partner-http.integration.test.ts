import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {getPool} from './db.js';

/** Full Next.js HTTP smoke test against disposable CI PostgreSQL.
 * No payment gateways, production DB, credentials or real users are involved.
 */
test('application review and separate publication; legacy partner portal stays disabled',async()=>{
 const url=process.env.DATABASE_URL||'';
 if(process.env.BQ_TEST_ISOLATED_DB!=='yes'||!url.endsWith('/birqadam_test'))
  throw Error('Refusing HTTP fixture test outside disposable CI database birqadam_test');
 const base=process.env.BQ_TEST_BASE_URL||'http://localhost:3000';
 const pool=getPool();
 const suffix=(parseInt(randomBytes(5).toString('hex'),16)%1000000).toString().padStart(6,'0');
 const phone=(prefix:number)=>'+998'+prefix.toString().padStart(3,'0')+suffix;
 const adminA=phone(180),adminB=phone(181),ownerA=phone(182),ownerB=phone(183);
 const hash=(t:string)=>createHash('sha256').update(t).digest('hex');
 const getCookie=(token:string)=>'bq_admin_session='+token;
 const json=async(path:string,options:{method?:string;cookie?:string;admin?:boolean;partner?:boolean;data?:unknown}={})=>{
  const headers:Record<string,string>={};
  if(options.cookie)headers.cookie=options.cookie;
  if(options.method&&options.method!=='GET'){
   headers.origin=base;headers['content-type']='application/json';
   if(options.admin)headers['x-bq-admin']='1';
   if(options.partner)headers['x-bq-partner']='1';
  }
  const res=await fetch(base+path,{method:options.method||'GET',headers,
   body:options.data===undefined?undefined:JSON.stringify(options.data),redirect:'manual'});
  const body=await res.json().catch(()=>null);
  return {status:res.status,body,cookie:res.headers.get('set-cookie')};
 };
 const expectStatus=(actual:Awaited<ReturnType<typeof json>>,status:number,stage:string)=>{
  assert.equal(actual.status,status,`${stage}: ${JSON.stringify(actual.body)}`);
 };
 try{
  for(const [i,p] of [adminA,adminB].entries()){
   const u=await pool.query(`INSERT INTO users(phone,role,display_name)
    VALUES($1,'admin',$2) RETURNING id`,[p,'CI region admin '+i]);
   const id=u.rows[0].id as string;
   await pool.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',
    [id,'scrypt-v1:'+('0'.repeat(32))+':'+('0'.repeat(128))]);
   const token=randomBytes(32).toString('hex');
   await pool.query(`INSERT INTO admin_sessions(admin_id,token_hash,expires_at)
    VALUES($1,$2,now()+interval '1 hour')`,[id,hash(token)]);
   if(i===0)(globalThis as any).__adminA=getCookie(token);
   else (globalThis as any).__adminB=getCookie(token);
   await pool.query(`INSERT INTO admin_territory_assignments
    (admin_id,region_code,assigned_by,can_review_applications,can_manage_partners)
    VALUES($1,$2,$1,true,true)`,[id,i===0?'UZB006':'UZB007']);
  }
  const cookieA=(globalThis as any).__adminA as string;
  const cookieB=(globalThis as any).__adminB as string;
  const app=(contact:string,city:string,region:string)=>({
   name:'CI merchant '+contact.slice(-9),contactName:'Example owner',phone:contact,
   kind:'store',category:'other',city,regionCode:region,districtCode:'',
   address:'',description:'Smoke test merchant',consent:true,website:''
  });
  expectStatus(await json('/api/partner-applications',{method:'POST',data:app(ownerA,'Namangan','UZB006')}),201,'customer submitted');
  const existing=await pool.query('SELECT id FROM partner_applications WHERE contact_phone=$1 ORDER BY created_at DESC LIMIT 1',[ownerA]);
  assert.equal(existing.rowCount,1);
  const applicationId=existing.rows[0].id as string;
  const queueA=await json('/api/admin/applications',{cookie:cookieA});
  const queueB=await json('/api/admin/applications',{cookie:cookieB});
  expectStatus(queueA,200,'regional queue A');
  expectStatus(queueB,200,'regional queue B');
  assert.ok(queueA.body.data.some((x:{id:string})=>x.id===applicationId),'Region A must see its application');
  assert.ok(!queueB.body.data.some((x:{id:string})=>x.id===applicationId),'Region B must not see A application');
  const reviewPath='/api/admin/applications/'+applicationId;
  expectStatus(await json(reviewPath,{method:'PATCH',cookie:cookieB,admin:true,data:{status:'approved',note:'CI'}}),403,'wrong-region review');
  expectStatus(await json(reviewPath,{method:'PATCH',cookie:cookieA,admin:true,data:{status:'approved',note:'CI'}}),200,'correct-region approval');
  const created=await pool.query('SELECT id,is_active FROM partners WHERE owner_id=(SELECT id FROM users WHERE phone=$1) ORDER BY created_at DESC LIMIT 1',[ownerA]);
  assert.equal(created.rowCount,1);
  assert.equal(created.rows[0].is_active,false,'Approved application does not auto-publish merchant');
  const companyId=created.rows[0].id as string;
  expectStatus(await json('/api/admin/partners/'+companyId,{method:'PATCH',cookie:cookieA,admin:true,data:{active:true}}),200,'publish merchant');
  const invitePath='/api/admin/partners/'+companyId+'/invite';
  const legacyPartnerCookie='bq_partner_session='+'0'.repeat(64);
  expectStatus(await json(invitePath,{method:'POST',cookie:cookieB,admin:true}),503,'legacy invitation stays disabled before role checks');
  expectStatus(await json(invitePath,{method:'POST',cookie:cookieA,admin:true}),503,'authorized staff cannot bypass legacy invitation barrier');
  expectStatus(await json('/api/partner/activate',{method:'POST',partner:true,
   data:{phone:ownerA,code:'0'.repeat(48),password:'CITest-Only-Password-2026!'}}),503,'legacy activation stays disabled');
  expectStatus(await json('/api/partner/companies',{cookie:legacyPartnerCookie}),503,'legacy company reads stay disabled');
  expectStatus(await json('/api/partner/companies/'+companyId+'/offers',{method:'POST',partner:true,cookie:legacyPartnerCookie,
   data:{title:'Legacy write',description:'Must remain unavailable',price:15000,photoUrl:''}}),503,'legacy owner writes stay disabled');
 }finally{
  await pool.end();
 }
});
