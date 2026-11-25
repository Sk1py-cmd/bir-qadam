import type {Metadata} from 'next';
import PhoneLogin from './PhoneLogin';
import type {PhoneRole} from '../lib/phone-otp';

export const metadata:Metadata={title:'BIR QADAM — Вход через Telegram или SMS'};
export default async function PhoneLoginPage({
 searchParams
}:{searchParams:Promise<{role?:string;telegram?:string}>}){
 const {role,telegram}=await searchParams;
 const allowed:PhoneRole[]=['customer','driver','courier','partner'];
 const kind=allowed.includes(role as PhoneRole)?role as PhoneRole:'customer';
 return <PhoneLogin role={kind} telegramError={telegram}/>;
}
