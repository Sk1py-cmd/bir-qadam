import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {destinationFor,eligiblePhone,normalizeOtpPhone,phoneOtpCsrf,phoneOtpReady,
 phoneSessionCookie,phoneTokenHash,randomPhoneToken,readOtpBody,reserveOtpAttempt,
 sourceFingerprint,validPhoneRole,verifyOtp} from '../../../../lib/phone-otp';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,code:string)=>NextResponse.json({error:code},{status,headers});
export async function POST(request:NextRequest){
 if(!phoneOtpReady())return fail(503,'phone_login_not_configured');
 if(!phoneOtpCsrf(request))return fail(403,'invalid_origin');
 let body:any;
 try{body=await readOtpBody(request);}catch{return fail(400,'invalid_json');}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='code,phone,role')
  return fail(400,'invalid_request');
 const phone=normalizeOtpPhone(body.phone);
 if(!phone||!validPhoneRole(body.role)||typeof body.code!=='string'||!/^[0-9]{4,10}$/.test(body.code))
  return fail(400,'invalid_request');
 if(body.role==='partner'&&process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'partner_portal_not_launched');
 let accepted=false;
 try{accepted=await reserveOtpAttempt(pool(),phone,sourceFingerprint(request),'check');}
 catch{return fail(503,'phone_login_unavailable');}
 if(!accepted)return fail(429,'try_again_later');
 let verified=false;
 try{verified=await verifyOtp(phone,body.code);}catch{return fail(503,'sms_service_unavailable');}
 if(!verified)return fail(401,'invalid_or_expired_code');

 const db=await pool().connect().catch(()=>null);
 if(!db)return fail(503,'phone_login_unavailable');
 try{
  await db.query('BEGIN');
  let user=await db.query('SELECT id::text AS id,role FROM users WHERE phone=$1 FOR UPDATE',[phone]);
  if(!user.rowCount&&body.role==='customer'){
   await db.query("INSERT INTO users(phone,role) VALUES($1,'customer') ON CONFLICT(phone) DO NOTHING",[phone]);
   user=await db.query('SELECT id::text AS id,role FROM users WHERE phone=$1 FOR UPDATE',[phone]);
  }
  const id=user.rows[0]?.id;
  const role=user.rows[0]?.role;
  const expected=body.role==='driver'?'customer':body.role;
  if(!id||role!==expected||!(await eligiblePhone(db,phone,body.role))){
   await db.query('ROLLBACK');
   return fail(403,'account_not_eligible');
  }
  const now=new Date();
  const identity=await db.query(`INSERT INTO auth_identities(user_id,provider,provider_subject,verified_at)
    VALUES($1,'phone_otp',$2,$3)
    ON CONFLICT(provider,provider_subject) DO UPDATE SET verified_at=EXCLUDED.verified_at
    WHERE auth_identities.user_id=EXCLUDED.user_id
    RETURNING verified_at`,[id,phone,now]);
  if(!identity.rowCount){await db.query('ROLLBACK');return fail(403,'identity_conflict');}
  const token=randomPhoneToken();
  const name=body.role==='courier'?'courier_sessions':body.role==='partner'?'partner_sessions':'customer_sessions';
  const foreign=body.role==='courier'?'courier_id':body.role==='partner'?'owner_id':'customer_id';
  // PostgreSQL table/column identifiers come from hardcoded known options, never caller input.
  await db.query(`INSERT INTO ${name}(token_hash,${foreign},phone_verified_at,expires_at)
   VALUES($1,$2,$3,now()+interval '24 hours')`,[phoneTokenHash(token),id,identity.rows[0].verified_at]);
  await db.query('COMMIT');
  const response=NextResponse.json({ok:true,next:destinationFor(body.role)},{headers});
  response.cookies.set(phoneSessionCookie(body.role,token));
  return response;
 }catch{
  await db.query('ROLLBACK').catch(()=>{});
  return fail(503,'phone_login_unavailable');
 }finally{db.release();}
}
