import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {eligiblePhone} from '../../../../lib/phone-otp';
import {destinationFor} from '../../../../lib/phone-otp';
import {TELEGRAM_HANDSHAKE_COOKIE,exchangeTelegramCode,issueTelegramRoleSession,
 phoneSessionCookie,readTelegramHandshake,telegramHandshakeCookie,
 telegramOidcReady,verifyTelegramIdToken} from '../../../../lib/telegram-oidc';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};

export async function GET(request:NextRequest){
 const info=telegramOidcReady()
  ?readTelegramHandshake(request.cookies.get(TELEGRAM_HANDSHAKE_COOKIE)?.value):null;
 const role=info?.role||'customer';
 const errorRedirect=new URL('/phone-login',request.nextUrl.origin);
 errorRedirect.searchParams.set('role',role);
 const fail=(reason:string)=>{
  errorRedirect.searchParams.set('telegram',reason);
  const response=NextResponse.redirect(errorRedirect,{status:303,headers});
  response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
  return response;
 };
 if(info?.probe&&(process.env.VERCEL_ENV!=='preview'||process.env.BQ_TELEGRAM_PROBE_ENABLED!=='true'))return fail('unavailable');
 if(!telegramOidcReady()||(info?.role==='partner'&&process.env.BQ_PARTNER_PORTAL_ENABLED!=='true'&&!info.probe))
  return fail('unavailable');
 const code=request.nextUrl.searchParams.get('code')||'';
 const state=request.nextUrl.searchParams.get('state')||'';
 if(!info||!state||state!==info.state||request.nextUrl.searchParams.has('error')||!code)
  return fail('failed');
 try{
  const callbackUrl=new URL('/api/auth/telegram/callback',request.nextUrl.origin).toString();
  const idToken=await exchangeTelegramCode(code,info.verifier,callbackUrl);
  const identity=await verifyTelegramIdToken(idToken,info.nonce);
  if(info.probe){
   // Diagnostic only: no identity linking, session issuance or personal data in URL.
   const eligible=await eligiblePhone(pool(),identity.phone,'partner');
   const result=new URL('/admin/partner-auth-setup',request.nextUrl.origin);
   result.searchParams.set('telegramProbe',eligible?'linked':'unlinked');
   const response=NextResponse.redirect(result,{status:303,headers});
   response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
   return response;
  }
  const db=await pool().connect();
  try{
   const {token}=await issueTelegramRoleSession(db,identity,info.role);
   const response=NextResponse.redirect(new URL(destinationFor(info.role),request.nextUrl.origin),
    {status:303,headers});
   response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
   response.cookies.set(phoneSessionCookie(info.role,token));
   return response;
  }finally{db.release();}
 }catch(error){
  if(info?.probe){
   const result=new URL('/admin/partner-auth-setup',request.nextUrl.origin);
   result.searchParams.set('telegramProbe','failed');
   const response=NextResponse.redirect(result,{status:303,headers});
   response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
   return response;
  }
  const code=error instanceof Error?error.message:'telegram_login_failed';
  if(code==='telegram_verified_phone_required'||code==='telegram_uz_phone_required')
   return fail('phone');
  if(code==='telegram_account_not_eligible'||code==='telegram_phone_mismatch'||code==='telegram_link_conflict')
   return fail('ineligible');
  return fail('failed');
 }
}
