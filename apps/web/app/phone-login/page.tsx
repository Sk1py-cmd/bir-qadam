import type {Metadata} from 'next';
import PhoneLogin from './PhoneLogin';
import type {PhoneRole} from '../lib/phone-otp';

export const metadata:Metadata={title:'BIR QADAM — Вход по телефону'};
export default async function PhoneLoginPage({
 searchParams
}:{searchParams:Promise<{role?:string}>}){
 const {role}=await searchParams;
 const allowed:PhoneRole[]=['customer','driver','courier','partner'];
 const kind=allowed.includes(role as PhoneRole)?role as PhoneRole:'customer';
 return <PhoneLogin role={kind}/>;
}
