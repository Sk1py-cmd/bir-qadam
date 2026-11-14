'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,LockKeyhole,ShieldCheck} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

const lang={
 title:{ru:'Вход Super Admin',uz:'Super Admin kirishi',en:'Super Admin sign in'},
 caption:{ru:'Главное управление платформой BIR QADAM',uz:'BIR QADAM platformasini boshqarish',en:'BIR QADAM platform control'},
 login:{ru:'Логин',uz:'Login',en:'Username'},
 loginPlaceholder:{ru:'Введите логин',uz:'Loginni kiriting',en:'Enter username'},
 password:{ru:'Пароль',uz:'Parol',en:'Password'},
 submit:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 back:{ru:'На главную',uz:'Bosh sahifaga',en:'Home'},
 error:{ru:'Неверный логин или пароль',uz:'Login yoki parol noto‘g‘ri',en:'Incorrect username or password'},
 blocked:{ru:'Слишком много попыток. Повторите через 15 минут.',uz:'Urinishlar ko‘p. 15 daqiqadan so‘ng qayta urinib ko‘ring.',en:'Too many attempts. Try again in 15 minutes.'},
 unavailable:{ru:'Сервер авторизации временно недоступен.',uz:'Avtorizatsiya serveri vaqtincha ishlamayapti.',en:'Authentication server is temporarily unavailable.'},
 safe:{ru:'Только для главного администратора. Вход по логину и паролю, без телефона.',uz:'Faqat bosh administrator uchun. Telefon raqamisiz login va parol.',en:'Super Admin only. Sign in with username and password, no phone number.'}
} as const;

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof lang)=>lang[key][locale];
 const [login,setLogin]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState('');
 const [pending,setPending]=useState(false);
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setPending(true);setError('');
  try{
   const response=await fetch('/api/admin/session',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({login:login.trim().toLowerCase(),password})
   });
   if(!response.ok){
    setError(response.status===429?t('blocked'):response.status>=500?t('unavailable'):t('error'));
    return;
   }
   window.location.assign('/admin');
  }catch{setError(t('unavailable'));}
  finally{setPending(false);}
 };
 return <main className="bq-admin-login"><div className="bq-admin-login-shell">
  <Link className="bq-admin-login-back" href="/"><ArrowLeft size={17}/>{t('back')}</Link>
  <div className="bq-admin-login-mark"><LockKeyhole size={25}/></div>
  <div className="bq-admin-login-eyebrow">BIR QADAM / SUPER ADMIN</div>
  <h1>{t('title')}</h1><p className="bq-admin-login-caption">{t('caption')}</p>
  <form onSubmit={submit} className="bq-admin-login-form">
   <label>{t('login')}
    <input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
      value={login} onChange={e=>setLogin(e.target.value)} placeholder={t('loginPlaceholder')}
      pattern="[A-Za-z][A-Za-z0-9_.-]{3,31}" required minLength={4} maxLength={32}/>
   </label>
   <label>{t('password')}
    <input type="password" autoComplete="current-password" value={password}
      onChange={e=>setPassword(e.target.value)} required maxLength={256}/>
   </label>
   {error&&<p role="alert" className="bq-admin-login-error">{error}</p>}
   <button disabled={pending} type="submit">{t('submit')}<ArrowRight size={17}/></button>
  </form>
  <p className="bq-admin-login-hint"><ShieldCheck size={17}/>{t('safe')}</p>
 </div></main>;
}
