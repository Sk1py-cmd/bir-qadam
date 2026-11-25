import {createHash,createHmac,randomBytes} from 'node:crypto';
import type {NextRequest} from 'next/server';
import type {Pool,PoolClient} from 'pg';

export type PhoneRole='customer'|'partner'|'courier'|'driver';
export const PHONE_ROLES=['customer','partner','courier','driver'] as const;
export const phonePattern=/^\+998[0-9]{9}$/;
const e164=(value:unknown)=>typeof value==='string'&&phonePattern.test(value)?value:null;
export const normalizeOtpPhone=e164;
export const validPhoneRole=(role:unknown):role is PhoneRole=>typeof role==='string'&&
 (PHONE_ROLES as readonly string[]).includes(role);

const verifyBase='https://verify.twilio.com/v2/Services/';
export function phoneOtpReady(){
 return process.env.BQ_PHONE_OTP_ENABLED==='true'
  && /^AC[a-f0-9]{32}$/i.test(process.env.TWILIO_ACCOUNT_SID||'')
  && /^VA[a-f0-9]{32}$/i.test(process.env.TWILIO_VERIFY_SERVICE_SID||'')
  && (process.env.TWILIO_AUTH_TOKEN||'').length>=20
  && (process.env.BQ_PHONE_OTP_RATE_SECRET||'').length>=32;
}
export function phoneOtpCsrf(request:NextRequest){
 return request.headers.get('origin')===request.nextUrl.origin
  && request.headers.get('x-bq-phone-otp')==='1'
  && (request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()==='application/json';
}
export async function readOtpBody(request:NextRequest):Promise<unknown>{
 const length=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(length)||length>320)throw Error('invalid_body');
 const text=await request.text();
 if(text.length>320)throw Error('invalid_body');
 return JSON.parse(text);
}
export function sourceFingerprint(request:NextRequest){
 // Only a platform-set header is accepted on the hosting platform.
 // On localhost a common bucket is conservative; Vercel WAF is still required for launch.
 const source=process.env.VERCEL==='1'
  ? (request.headers.get('x-vercel-forwarded-for')||'unknown').split(',')[0].trim()
  : 'local';
 const secret=process.env.BQ_PHONE_OTP_RATE_SECRET||'';
 if(secret.length<32)throw Error('rate_secret_missing');
 return createHmac('sha256',secret).update(source.slice(0,90)).digest('hex');
}
type Queryable=Pick<Pool,'query'>|Pick<PoolClient,'query'>;
export async function eligiblePhone(db:Queryable,phone:string,role:PhoneRole):Promise<boolean>{
 if(role==='customer'){
  const r=await db.query('SELECT role FROM users WHERE phone=$1 LIMIT 1',[phone]);
  return !r.rowCount||r.rows[0].role==='customer';
 }
 if(role==='partner'){
  const r=await db.query(`SELECT 1 FROM users u JOIN partners p ON p.owner_id=u.id
   WHERE u.phone=$1 AND u.role='partner' AND p.is_active=true LIMIT 1`,[phone]);
  return Boolean(r.rowCount);
 }
 if(role==='courier'){
  const r=await db.query(`SELECT 1 FROM users u JOIN courier_accounts c ON c.courier_id=u.id
   WHERE u.phone=$1 AND u.role='courier' AND c.approved_at IS NOT NULL
    AND c.suspended_at IS NULL LIMIT 1`,[phone]);
  return Boolean(r.rowCount);
 }
 // Existing BIR QADAM drivers are linked to a customer OTP identity by phone.
 const r=await db.query(`SELECT 1 FROM users u JOIN drivers d ON d.phone_e164=u.phone
  WHERE u.phone=$1 AND u.role='customer' AND d.deleted_at IS NULL
    AND d.status='active' AND d.city_rides=true LIMIT 1`,[phone]);
 return Boolean(r.rowCount);
}
export async function reserveOtpAttempt(db:Pool,phone:string,source:string,kind:'send'|'check'){
 const client=await db.connect();
 try{
  await client.query('BEGIN');
  // Serialize attempts per phone across concurrent Vercel workers.
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[phone,'phone_otp_'+kind]);
  const r=await client.query(`SELECT
   count(*) FILTER(WHERE phone_e164=$1 AND kind=$3 AND created_at>now()-interval '15 minutes')::int AS "phone15",
   count(*) FILTER(WHERE phone_e164=$1 AND kind=$3 AND created_at>now()-interval '24 hours')::int AS "phone24",
   count(*) FILTER(WHERE source_hash=$2 AND kind=$3 AND created_at>now()-interval '15 minutes')::int AS "source15"
   FROM phone_otp_attempts
   WHERE created_at>now()-interval '24 hours' AND kind=$3 AND
    (phone_e164=$1 OR source_hash=$2)`,[phone,source,kind]);
  const count=r.rows[0];
  const max15=kind==='send'?3:6;
  const max24=kind==='send'?10:30;
  const maxSource=kind==='send'?20:60;
  if(count.phone15>=max15||count.phone24>=max24||count.source15>=maxSource){
   await client.query('ROLLBACK');return false;
  }
  await client.query('INSERT INTO phone_otp_attempts(phone_e164,kind,source_hash) VALUES($1,$2,$3)',[phone,kind,source]);
  // Keep operational hashes/phone history for a short window; do not retain forever.
  await client.query("DELETE FROM phone_otp_attempts WHERE created_at<now()-interval '7 days'");
  await client.query('COMMIT');return true;
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}
 finally{client.release();}
}
async function twilioRequest(path:'Verifications'|'VerificationCheck',body:URLSearchParams){
 const sid=process.env.TWILIO_ACCOUNT_SID!,token=process.env.TWILIO_AUTH_TOKEN!,service=process.env.TWILIO_VERIFY_SERVICE_SID!;
 const response=await fetch(verifyBase+service+'/'+path,{
  method:'POST',headers:{Authorization:'Basic '+Buffer.from(sid+':'+token).toString('base64'),
   'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},
  body:body.toString(),cache:'no-store',signal:AbortSignal.timeout(10000)
 });
 if(!response.ok)return {ok:false,status:response.status,statusText:''};
 const data=await response.json() as {status?:unknown};
 return {ok:true,status:response.status,statusText:typeof data.status==='string'?data.status:''};
}
export async function requestOtp(phone:string){
 const result=await twilioRequest('Verifications',new URLSearchParams({To:phone,Channel:'sms'}));
 return result.ok&&result.statusText==='pending';
}
export async function verifyOtp(phone:string,code:string){
 const result=await twilioRequest('VerificationCheck',new URLSearchParams({To:phone,Code:code}));
 return result.ok&&result.statusText==='approved';
}
export function randomPhoneToken(){return randomBytes(32).toString('hex');}
export function phoneTokenHash(token:string){return createHash('sha256').update(token).digest('hex');}
export function phoneSessionCookie(role:PhoneRole,token:string){
 const name=role==='courier'?'bq_courier_session':role==='partner'?'bq_partner_session':'bq_customer_session';
 return {name,value:token,httpOnly:true,secure:process.env.NODE_ENV==='production',
  sameSite:'strict' as const,path:'/',maxAge:24*60*60};
}
export function destinationFor(role:PhoneRole){
 return role==='driver'?'/taxi/driver':role==='courier'?'/courier':role==='partner'?'/partner':'/profile';
}
