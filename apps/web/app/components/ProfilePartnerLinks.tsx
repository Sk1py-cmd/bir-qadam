'use client';
import Link from 'next/link';
import {ChevronRight,Handshake,Store} from 'lucide-react';
import {useLanguage} from './Language';
const words={
 become:{ru:'Стать партнёром',uz:'Hamkor bo‘lish',en:'Become a partner'},
 workspace:{ru:'Кабинет партнёра',uz:'Hamkor kabineti',en:'Partner workspace'}
} as const;
export default function ProfilePartnerLinks(){
 const {locale}=useLanguage();
 return <>
  <Link className="bq-profile-page-link" href="/apply">
   <Handshake size={21}/><span>{words.become[locale]}</span><ChevronRight size={19}/>
  </Link>
  <Link className="bq-profile-page-link" href="/partner/login">
   <Store size={21}/><span>{words.workspace[locale]}</span><ChevronRight size={19}/>
  </Link>
 </>;
}
