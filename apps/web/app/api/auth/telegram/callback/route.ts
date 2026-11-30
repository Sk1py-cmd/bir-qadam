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
 let stage='handshake';
 const report=(reason:string)=>{
  // Deliberately log only fixed diagnostic labels: never OAuth codes, JWTs,
  // phone numbers, personal data, cookies, exception messages or SQL text.
  console.error('telegram_oidc_callback_failure',{stage,reason});
 };
 const safeReason=(error:unknown)=>{
  const value=error instanceof Error?error.message:'';
  const allowed=new Set([
   'telegram_invalid_code','telegram_code_exchange_failed','telegram_missing_id_token',
   'telegram_invalid_token','telegram_unsupported_signature','telegram_invalid_claims',
   'telegram_jwks_unavailable','telegram_jwks_invalid','telegram_unknown_key',
   'telegram_invalid_public_key','telegram_invalid_signature',
   'telegram_verified_phone_required','telegram_uz_phone_required',
   'telegram_invalid_identity','telegram_account_not_eligible',
   'telegram_phone_mismatch','telegram_link_conflict'
  ]);
  if(allowed.has(value))return value;
  const pgCode=(error&&typeof error==='object'&&'code' in error)?String(error.code):'';
  if(['42P01','42703','23514','23502','23503','23505'].includes(pgCode))
   return 'database_schema_or_constraint';
  return 'unexpected_failure';
 };
 const errorRedirect=new URL('/phone-login',request.nextUrl.origin);
 errorRedirect.searchParams.set('role',role);
 const fail=(reason:string)=>{
  errorRedirect.searchParams.set('telegram',reason);
  const response=NextResponse.redirect(errorRedirect,{status:303,headers});
  response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
  return response;
 };
 if(info?.probe&&(process.env.VERCEL_ENV!=='preview'||process.env.BQ_TELEGRAM_PROBE_ENABLED!=='true')){
  report('probe_unavailable');return fail('unavailable');
 }
 if(!telegramOidcReady()||(info?.role==='partner'&&process.env.BQ_PARTNER_PORTAL_ENABLED!=='true'&&!info.probe))
  {report('login_unavailable');return fail('unavailable');}
 const code=request.nextUrl.searchParams.get('code')||'';
 const state=request.nextUrl.searchParams.get('state')||'';
 if(!info||!state||state!==info.state||request.nextUrl.searchParams.has('error')||!code){
  report(!info?'handshake_missing_or_expired':request.nextUrl.searchParams.has('error')?'provider_denied':'callback_state_or_code_missing');
  return fail('failed');
 }
 try{
  const callbackUrl=new URL('/api/auth/telegram/callback',request.nextUrl.origin).toString();
  stage='token_exchange';
  const idToken=await exchangeTelegramCode(code,info.verifier,callbackUrl);
  stage='token_verification';
  const identity=await verifyTelegramIdToken(idToken,info.nonce);
  if(info.probe){
   // Diagnostic only: no identity linking, session issuance or personal data in URL.
   stage='partner_eligibility_probe';
   const eligible=await eligiblePhone(pool(),identity.phone,'partner');
   const result=new URL('/admin/partner-auth-setup',request.nextUrl.origin);
   result.searchParams.set('telegramProbe',eligible?'linked':'unlinked');
   const response=NextResponse.redirect(result,{status:303,headers});
   response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
   return response;
  }
  stage='database_connect';
  const db=await pool().connect();
  try{
   stage='session_issue';
   const {token}=await issueTelegramRoleSession(db,identity,info.role);
   const response=NextResponse.redirect(new URL(destinationFor(info.role),request.nextUrl.origin),
    {status:303,headers});
   response.cookies.set({...telegramHandshakeCookie(''),maxAge:0});
   response.cookies.set(phoneSessionCookie(info.role,token));
   return response;
  }finally{db.release();}
 }catch(error){
  report(safeReason(error));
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
