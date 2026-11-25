'use client';
import Link from 'next/link';
import {ArrowRight,Smartphone} from 'lucide-react';
import {useLanguage} from './Language';
import type {PhoneRole} from '../lib/phone-otp';

const copy={
 ru:{customer:'Войти по телефону',partner:'Вход для партнёра',driver:'Вход для водителя',courier:'Вход для курьера'},
 uz:{customer:'Telefon bilan kirish',partner:'Hamkor sifatida kirish',driver:'Haydovchi sifatida kirish',courier:'Kuryer sifatida kirish'},
 en:{customer:'Sign in by phone',partner:'Partner sign in',driver:'Driver sign in',courier:'Courier sign in'}
} as const;
export default function RolePhoneLink({role}:{role:PhoneRole}){
 const {locale}=useLanguage();
 return <Link className="bq-role-phone-link" href={'/phone-login?role='+encodeURIComponent(role)}
  style={{display:'inline-flex',alignItems:'center',gap:8,padding:'10px 14px',
   borderRadius:12,background:'var(--accent)',color:'var(--accent-on)',fontWeight:760,
   fontSize:12,textDecoration:'none',minHeight:43,maxWidth:'100%'}}>
   <Smartphone size={16} aria-hidden="true"/>{copy[locale][role]}<ArrowRight size={14} aria-hidden="true"/>
 </Link>;
}
