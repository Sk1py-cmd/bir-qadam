'use client';
import Link from 'next/link';
import {ArrowRight,LogIn} from 'lucide-react';
import {useLanguage} from './Language';
import type {PhoneRole} from '../lib/phone-otp';

const copy={
 ru:{customer:'Войти в аккаунт',partner:'Войти в кабинет',driver:'Войти в кабинет',courier:'Войти в кабинет'},
 uz:{customer:'Akkauntga kirish',partner:'Kabinetga kirish',driver:'Kabinetga kirish',courier:'Kabinetga kirish'},
 en:{customer:'Sign in',partner:'Open account',driver:'Open account',courier:'Open account'}
} as const;
export default function RolePhoneLink({role}:{role:PhoneRole}){
 const {locale}=useLanguage();
 return <Link className="bq-role-phone-link" href={'/phone-login?role='+encodeURIComponent(role)}
  style={{display:'inline-flex',alignItems:'center',gap:8,padding:'10px 14px',
   borderRadius:12,background:'var(--accent)',color:'var(--accent-on)',fontWeight:760,
   fontSize:12,textDecoration:'none',minHeight:43,maxWidth:'100%'}}>
   <LogIn size={16} aria-hidden="true"/>{copy[locale][role]}<ArrowRight size={14} aria-hidden="true"/>
 </Link>;
}
