'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,LockKeyhole,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

const lang={
 title:{ru:'Вход администратора',uz:'Administrator kirishi',en:'Administrator login'},
 caption:{ru:'Доступ только для сотрудников BIR QADAM',uz:'Faqat BIR QADAM xodimlari uchun',en:'BIR QADAM staff only'},
 phone:{ru:'Номер телефона',uz:'Telefon raqami',en:'Phone number'},
 password:{ru:'Пароль',uz:'Parol',en:'Password'},
 submit:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 back:{ru:'Вернуться',uz:'Qaytish',en:'Go back'},
 error:{ru:'Неверный номер или пароль',uz:'Telefon yoki parol noto‘g‘ri',en:'Invalid phone number or password'},
 blocked:{ru:'Слишком много попыток. Попробуйте позже.',uz:'Urinishlar ko‘p. Keyinroq qayta urinib ko‘ring.',en:'Too many attempts. Try later.'},
 unavailable:{ru:'Сервер авторизации не настроен или временно недоступен.',uz:'Avtorizatsiya serveri sozlanmagan yoki vaqtincha ishlamayapti.',en:'Authentication server is not configured or unavailable.'},
 safe:{ru:'Водителей добавляет только администратор. Самостоятельной регистрации нет.',uz:'Haydovchilarni faqat administrator qo‘shadi. Mustaqil ro‘yxatdan o‘tish yo‘q.',en:'Only administrators can add drivers. Public registration is disabled.'}
} as const;

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof lang)=>lang[key][locale];
 const [phone,setPhone]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState('');
 const [pending,setPending]=useState(false);
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setPending(true);setError('');
  try{
   const response=await fetch('/api/admin/session',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify({phone,password})});
   if(!response.ok){setError(response.status===429?t('blocked'):response.status>=500?t('unavailable'):t('error'));return;}
   window.location.assign('/admin/drivers');
  }catch{setError(t('unavailable'));}finally{setPending(false);}
 };
 return <main className="bq-admin-login"><div className="bq-admin-login-shell">
  <Link className="bq-admin-login-back" href="/admin"><ArrowLeft size={17}/>{t('back')}</Link>
  <div className="bq-admin-login-mark"><LockKeyhole size={25}/></div>
  <div className="bq-admin-login-eyebrow">BIR QADAM / HQ</div>
  <h1>{t('title')}</h1><p className="bq-admin-login-caption">{t('caption')}</p>
  <form onSubmit={submit} className="bq-admin-login-form">
   <label>{t('phone')}<input type="tel" autoComplete="username" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+998 90 123 45 67" required maxLength={24}/></label>
   <label>{t('password')}<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
   {error&&<p role="alert" className="bq-admin-login-error">{error}</p>}
   <button disabled={pending} type="submit">{t('submit')}<ArrowRight size={17}/></button>
  </form>
  <p className="bq-admin-login-hint"><ShieldCheck size={17}/>{t('safe')}</p>
 </div></main>;
}
