import type {Metadata} from 'next';
import PhoneLogin from './PhoneLogin';
import {phoneOtpReady,type PhoneRole} from '../lib/phone-otp';
import {telegramOidcReady} from '../lib/telegram-oidc';

export const metadata:Metadata={title:'BIR QADAM — Вход через Telegram или SMS'};
export default async function PhoneLoginPage({
 searchParams
}:{searchParams:Promise<{role?:string;telegram?:string}>}){
 const {role,telegram}=await searchParams;
 const allowed:PhoneRole[]=['customer','driver','courier','partner'];
 const kind=allowed.includes(role as PhoneRole)?role as PhoneRole:'customer';
 // Readiness flags are only booleans; never expose providers' keys or secrets.
 // A partner can sign in only when the portal AND a trusted verifier are enabled.
 const active=kind!=='partner'||process.env.BQ_PARTNER_PORTAL_ENABLED==='true';
 return <PhoneLogin role={kind} telegramError={telegram}
  availability={{sms:active&&phoneOtpReady(),telegram:active&&telegramOidcReady()}}/>;
}
