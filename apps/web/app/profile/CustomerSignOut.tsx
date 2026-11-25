'use client';
import {useState} from 'react';
import {LogOut} from 'lucide-react';
import {useLanguage} from '../components/Language';

const text={ru:'Выйти из аккаунта',uz:'Akkauntdan chiqish',en:'Sign out'} as const;
export default function CustomerSignOut(){
 const {locale}=useLanguage();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 async function exit(){
  if(busy)return;
  setBusy(true);setError(false);
  try{
   const response=await fetch('/api/auth/phone/logout',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','x-bq-phone-otp':'1'},
    body:JSON.stringify({role:'customer'})
   });
   if(!response.ok)throw Error('logout_failed');
   window.location.assign('/profile');
  }catch{setBusy(false);setError(true);}
 }
 return <div style={{display:'grid',justifyItems:'start',gap:8,margin:'0 0 22px'}}>
  <button type="button" disabled={busy} onClick={()=>void exit()} style={{
   display:'inline-flex',alignItems:'center',gap:9,
   background:'var(--card)',color:'var(--ink)',border:'1px solid var(--border)',
   minHeight:43,borderRadius:11,padding:'9px 14px',cursor:'pointer',fontWeight:700
  }}><LogOut size={16}/>{text[locale]}</button>
  {error&&<span role="alert" style={{fontSize:12,color:'#9a2c21'}}>{
   locale==='ru'?'Не удалось выйти, попробуйте ещё раз.':
   locale==='uz'?'Chiqib bo‘lmadi, qayta urinib ko‘ring.':
    'Could not sign out. Please try again.'
  }</span>}
 </div>;
}
