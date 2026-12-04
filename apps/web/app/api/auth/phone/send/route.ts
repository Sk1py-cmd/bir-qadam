import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {eligiblePhone,normalizeOtpPhone,phoneOtpCsrf,phoneOtpReady,
 readOtpBody,requestOtp,reserveOtpAttempt,sourceFingerprint,validPhoneRole} from '../../../../lib/phone-otp';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,code:string)=>NextResponse.json({error:code},{status,headers});
export async function POST(request:NextRequest){
 if(!phoneOtpReady())return fail(503,'phone_login_not_configured');
 if(!phoneOtpCsrf(request))return fail(403,'invalid_origin');
 let body:any;
 try{body=await readOtpBody(request);}catch{return fail(400,'invalid_json');}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='phone,role')
  return fail(400,'invalid_request');
 const phone=normalizeOtpPhone(body.phone);
 if(!phone||!validPhoneRole(body.role))return fail(400,'invalid_request');
 if(body.role==='partner'&&process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'partner_portal_not_launched');
 try{
  const database=pool();
  const accepted=await reserveOtpAttempt(database,phone,sourceFingerprint(request),'send');
  if(!accepted)return fail(429,'try_again_later');
  const eligible=await eligiblePhone(database,phone,body.role);
  // Do not expose registered driver, courier or partner phone numbers to visitors.
  if(!eligible)return NextResponse.json({ok:true},{headers});
  const sent=await requestOtp(phone);
  return sent?NextResponse.json({ok:true},{headers}):fail(503,'sms_service_unavailable');
 }catch{return fail(503,'phone_login_unavailable');}
}
