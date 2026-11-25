import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// Exercise the real TypeScript helper without deploying any OTP endpoint
// or using a real provider/database in tests.
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const helper=read('app/lib/phone-otp.ts');
const compiled=ts.transpileModule(helper,{compilerOptions:{
 module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022
}}).outputText;
const otp=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
const phone='+998901234567';
assert.equal(otp.normalizeOtpPhone(phone),phone);
for(const invalid of [null,3,'998901234567','+998900','+99890123456x','+998 90 1234567'])
 assert.equal(otp.normalizeOtpPhone(invalid),null);
for(const role of ['customer','driver','partner','courier'])assert.ok(otp.validPhoneRole(role));
for(const invalid of ['admin','super_admin','',null,'shop'])assert.equal(otp.validPhoneRole(invalid),false);
assert.equal(otp.phoneSessionCookie('driver','test').name,'bq_customer_session');
assert.equal(otp.phoneSessionCookie('courier','test').name,'bq_courier_session');
assert.equal(otp.phoneSessionCookie('partner','test').name,'bq_partner_session');
assert.equal(otp.phoneSessionCookie('customer','test').httpOnly,true);
assert.equal(otp.phoneSessionCookie('customer','test').sameSite,'strict');
assert.equal(otp.phoneSessionCookie('customer','test').maxAge,86400);
assert.equal(otp.destinationFor('driver'),'/taxi/driver');
assert.equal(otp.destinationFor('partner'),'/partner');
assert.ok(!otp.phoneOtpReady(),'OTP must stay disabled when no credentials are configured');
const origin='https://bir-qadam.example';
const req=(headers,body='{}')=>({headers:new Headers(headers),nextUrl:new URL(origin+'/api/auth/phone/send'),text:async()=>body});
const headers={origin,'x-bq-phone-otp':'1','content-type':'application/json'};
assert.ok(otp.phoneOtpCsrf(req(headers)));
assert.ok(!otp.phoneOtpCsrf(req({...headers,origin:'https://evil.example'})));
assert.ok(!otp.phoneOtpCsrf(req({...headers,'x-bq-phone-otp':'0'})));
assert.ok(!otp.phoneOtpCsrf(req({...headers,'content-type':'text/plain'})));
assert.deepEqual(await otp.readOtpBody(req(headers,'{"role":"customer"}')),{role:'customer'});
await assert.rejects(otp.readOtpBody(req({...headers,'content-length':'600'},'{}')));

let calls=[];
function mockPool(stats={phone15:0,phone24:0,source15:0}){
 calls=[];
 const client={query:async(sql,params)=>{
  calls.push({sql,params});
  if(sql.includes('SELECT\n   count(*)'))return {rows:[stats],rowCount:1};
  return {rows:[],rowCount:0};
 },release:()=>{}};
 return {connect:async()=>client};
}
assert.equal(await otp.reserveOtpAttempt(mockPool(),phone,'f'.repeat(64),'send'),true);
assert.ok(calls.some(x=>x.sql.includes('INSERT INTO phone_otp_attempts')));
assert.ok(calls.some(x=>x.sql==='COMMIT'));
assert.equal(await otp.reserveOtpAttempt(mockPool({phone15:3,phone24:3,source15:0}),phone,'f'.repeat(64),'send'),false);
assert.ok(calls.some(x=>x.sql==='ROLLBACK'));
assert.equal(await otp.reserveOtpAttempt(mockPool({phone15:0,phone24:0,source15:60}),phone,'f'.repeat(64),'check'),false);

let sql='';
const user=(rows)=>({query:async(q)=>{sql=q;return {rows,rowCount:rows.length}}});
assert.equal(await otp.eligiblePhone(user([]),phone,'customer'),true);
assert.equal(await otp.eligiblePhone(user([{role:'admin'}]),phone,'customer'),false);
assert.equal(await otp.eligiblePhone(user([{role:'partner'}]),phone,'partner'),true);
assert.match(sql,/p.is_active=true/);
assert.equal(await otp.eligiblePhone(user([]),phone,'courier'),false);
assert.match(sql,/c.approved_at IS NOT NULL/);
assert.equal(await otp.eligiblePhone(user([{id:1}]),phone,'driver'),true);
assert.match(sql,/d.status='active'/);

const originalEnv={};
for(const name of ['BQ_PHONE_OTP_ENABLED','TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_VERIFY_SERVICE_SID','BQ_PHONE_OTP_RATE_SECRET','VERCEL']){
 originalEnv[name]=process.env[name];
}
const originalFetch=globalThis.fetch;
try{
 process.env.BQ_PHONE_OTP_ENABLED='true';
 process.env.TWILIO_ACCOUNT_SID='AC'+'a'.repeat(32);
 process.env.TWILIO_VERIFY_SERVICE_SID='VA'+'b'.repeat(32);
 process.env.TWILIO_AUTH_TOKEN='c'.repeat(32);
 process.env.BQ_PHONE_OTP_RATE_SECRET='d'.repeat(40);
 assert.equal(otp.phoneOtpReady(),true);
 const fp=otp.sourceFingerprint(req(headers));
 assert.match(fp,/^[a-f0-9]{64}$/);
 assert.equal(fp,otp.sourceFingerprint(req(headers)));
 const requested=[];
 globalThis.fetch=async(url,options)=>{
  requested.push({url,options});
  assert.equal(new URL(url).host,'verify.twilio.com');
  assert.equal(options.method,'POST');
  assert.ok(options.headers.Authorization.startsWith('Basic '));
  return new Response(JSON.stringify({status:new URL(url).pathname.endsWith('VerificationCheck')?'approved':'pending'}),
   {status:200,headers:{'Content-Type':'application/json'}});
 };
 assert.ok(await otp.requestOtp(phone));
 assert.ok(await otp.verifyOtp(phone,'123456'));
 assert.equal(requested.length,2);
 assert.equal(new URLSearchParams(requested[0].options.body).get('To'),phone);
 assert.equal(new URLSearchParams(requested[1].options.body).get('Code'),'123456');
 globalThis.fetch=async()=>new Response(JSON.stringify({status:'pending'}),{status:200});
 assert.equal(await otp.verifyOtp(phone,'000000'),false,'Unapproved OTP cannot mint sessions');
}finally{
 globalThis.fetch=originalFetch;
 for(const [key,value] of Object.entries(originalEnv)){
  if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
}
const migration=readFileSync(new URL('../../../services/api/sql/031_phone_otp_rate_limits.sql',import.meta.url),'utf8');
assert.match(migration,/CREATE TABLE IF NOT EXISTS phone_otp_attempts/);
const check=read('app/api/auth/phone/check/route.ts');
for(const required of ['phoneOtpReady()','verifyOtp(phone,body.code)','eligiblePhone(db,phone,body.role)',
 'ON CONFLICT(provider,provider_subject)','identity.rows[0].verified_at','phoneSessionCookie','auth_identities']){
 assert.ok(check.includes(required),'Missing security contract: '+required);
}
const send=read('app/api/auth/phone/send/route.ts');
assert.ok(send.includes('reserveOtpAttempt')&&send.includes('eligiblePhone'));
const logout=read('app/api/auth/phone/logout/route.ts');
assert.ok(logout.includes('revoked_at=now()')&&logout.includes('maxAge:0'));
console.log('PASS: OTP is disabled by default, role-scoped, CSRF-guarded, rate-limited, provider-verified and never bypassed by mock codes.');
