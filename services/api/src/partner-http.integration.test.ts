import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {getPool} from './db.js';

/** Full Next.js HTTP smoke test against disposable CI PostgreSQL.
 * No payment gateways, production DB, credentials or real users are involved.
 */
test('application -> regional review -> invitation -> owner offer -> publication -> re-review',async()=>{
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
  expectStatus(await json(invitePath,{method:'POST',cookie:cookieB,admin:true}),403,'wrong-region invitation');
  const invitation=await json(invitePath,{method:'POST',cookie:cookieA,admin:true});
  expectStatus(invitation,201,'authorized invitation');
  assert.match(invitation.body.code,/^[a-f0-9]{48}$/);
  const activate=await json('/api/partner/activate',{method:'POST',partner:true,
   data:{phone:ownerA,code:invitation.body.code,password:'CITest-Only-Password-2026!'}});
  expectStatus(activate,200,'partner activation');
  assert.ok(activate.cookie?.includes('bq_partner_session='),'Activation issues owner session');
  const partnerCookie=activate.cookie!.split(';')[0];
  const replay=await json('/api/partner/activate',{method:'POST',partner:true,
   data:{phone:ownerA,code:invitation.body.code,password:'CITest-Only-Password-2026!'}});
  expectStatus(replay,400,'single-use invitation');
  const partnerList=await json('/api/partner/companies',{cookie:partnerCookie});
  expectStatus(partnerList,200,'owner company list');
  assert.ok(partnerList.body.data.some((x:{id:string})=>x.id===companyId));

  // Another company's listings must be inaccessible to A.
  const anotherOwner=await pool.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[ownerB]);
  const anotherCompany=await pool.query(`INSERT INTO partners
   (owner_id,name,kind,city,service_category,region_code,is_active)
   VALUES($1,'Other merchant','store','Samarkand','other','UZB007',true) RETURNING id`,
   [anotherOwner.rows[0].id]);
  const companyB=anotherCompany.rows[0].id as string;
  expectStatus(await json('/api/partner/companies/'+companyB+'/offers',{cookie:partnerCookie}),404,'cross-owner offers');
  expectStatus(await json('/api/partner/companies/'+companyB+'/offers',{method:'POST',partner:true,cookie:partnerCookie,
   data:{title:'Cross-owner',description:'Denied',price:100,photoUrl:''}}),404,'cross-owner write');

  const offerPath='/api/partner/companies/'+companyId+'/offers';
  const offer=await json(offerPath,{method:'POST',partner:true,cookie:partnerCookie,
   data:{title:'CI Example item',description:'Integration fixture',price:15000,photoUrl:''}});
  expectStatus(offer,201,'owner created offer');
  const offerId=offer.body.id as string;
  const publicOffersPath='/api/market/offers?city=Namangan';
  const before=await json(publicOffersPath);
  expectStatus(before,200,'public offers draft');
  assert.ok(!before.body.data.some((x:{id:string})=>x.id===offerId),'Draft is never public');
  expectStatus(await json('/api/admin/partners/'+companyId+'/offers/'+offerId,{
   method:'PATCH',cookie:cookieB,admin:true,data:{active:true}}),403,'wrong-region publication');
  expectStatus(await json('/api/admin/partners/'+companyId+'/offers/'+offerId,{
   method:'PATCH',cookie:cookieA,admin:true,data:{active:true}}),200,'approved offer');
  const published=await json(publicOffersPath);
  expectStatus(published,200,'public approved offers');
  assert.ok(published.body.data.some((x:{id:string})=>x.id===offerId),'Published item visible');
  expectStatus(await json(offerPath+'/'+offerId,{method:'PUT',partner:true,cookie:partnerCookie,
   data:{title:'Updated fixture',description:'Changed price',price:17000,photoUrl:''}}),200,'owner edited offer');
  const edited=await json(publicOffersPath);
  expectStatus(edited,200,'public after edit');
  assert.ok(!edited.body.data.some((x:{id:string})=>x.id===offerId),'Edited item waits for new approval');
 }finally{
  await pool.end();
 }
});
