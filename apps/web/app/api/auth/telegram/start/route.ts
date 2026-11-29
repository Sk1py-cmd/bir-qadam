import {NextRequest,NextResponse} from 'next/server';
import {validPhoneRole} from '../../../../lib/phone-otp';
import {createTelegramHandshake,serializeTelegramHandshake,
 telegramAuthorizeUrl,telegramHandshakeCookie,telegramOidcReady} from '../../../../lib/telegram-oidc';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};

export async function GET(request:NextRequest){
 const requested=request.nextUrl.searchParams.get('role')||'customer';
 const role=validPhoneRole(requested)?requested:'customer';
 const unavailable=new URL('/phone-login',request.nextUrl.origin);
 unavailable.searchParams.set('role',role);
 unavailable.searchParams.set('telegram','unavailable');
 if(!telegramOidcReady()||(role==='partner'&&process.env.BQ_PARTNER_PORTAL_ENABLED!=='true'))
  return NextResponse.redirect(unavailable,{status:303,headers});
 if(process.env.NODE_ENV==='production'&&request.nextUrl.protocol!=='https:')
  return NextResponse.redirect(unavailable,{status:303,headers});
 try{
  const info=createTelegramHandshake(role);
  const callbackUrl=new URL('/api/auth/telegram/callback',request.nextUrl.origin).toString();
  const response=NextResponse.redirect(telegramAuthorizeUrl(info,callbackUrl),{status:303,headers});
  response.cookies.set(telegramHandshakeCookie(serializeTelegramHandshake(info)));
  return response;
 }catch{return NextResponse.redirect(unavailable,{status:303,headers});}
}
