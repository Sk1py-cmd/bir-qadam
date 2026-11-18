'use client';

import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowUpRight,Eye,EyeOff,LayoutDashboard,KeyRound,ShieldCheck,UserRound} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

type Locale='uz'|'ru'|'en';

const copy={
 role:{uz:'Administrator',ru:'Администратор',en:'Administrator'},
 title:{uz:'Xush kelibsiz',ru:'С возвращением',en:'Welcome back'},
 subtitle:{uz:'BIR QADAM boshqaruviga kiring',ru:'Вход в пространство BIR QADAM',en:'Sign in to your BIR QADAM workspace'},
 username:{uz:'Login yoki telefon',ru:'Логин или телефон',en:'Username or phone'},
 usernamePlaceholder:{uz:'Login yoki +998…',ru:'Логин или +998…',en:'Username or +998…'},
 password:{uz:'Parol',ru:'Пароль',en:'Password'},
 passwordPlaceholder:{uz:'Parolingiz',ru:'Ваш пароль',en:'Your password'},
 show:{uz:'Parolni ko‘rsatish',ru:'Показать пароль',en:'Show password'},
 hide:{uz:'Parolni yashirish',ru:'Скрыть пароль',en:'Hide password'},
 submit:{uz:'Kirish',ru:'Продолжить',en:'Continue'},
 loading:{uz:'Tekshirilmoqda…',ru:'Проверяем…',en:'Checking…'},
 error:{uz:'Login yoki parol noto‘g‘ri',ru:'Неверный логин или пароль',en:'Incorrect username or password'},
 blocked:{uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',ru:'Слишком много попыток. Попробуйте позже.',en:'Too many attempts. Try again later.'},
 unavailable:{uz:'Kirish xizmati vaqtincha ishlamayapti.',ru:'Сервис входа временно недоступен.',en:'Sign-in service temporarily unavailable.'},
 security:{uz:'Himoyalangan kirish',ru:'Защищённый вход',en:'Secure access'},
 back:{uz:'Bosh sahifa',ru:'На главную',en:'Home'},
} as const;

const hero={
 eyebrow:{uz:'BIR QADAM · ICHKI KIRISH',ru:'BIR QADAM · РАБОЧИЙ ВХОД',en:'BIR QADAM · STAFF ACCESS'},
 line1:{uz:'Xizmatlarni',ru:'Управляйте',en:'Manage'},
 line2:{uz:'boshqaring.',ru:'сервисами.',en:'services.'},
 line3:{uz:'Bir joydan.',ru:'В одном месте.',en:'All in one place.'},
 description:{uz:'Hududiy va bosh administratorlar uchun himoyalangan kirish.',ru:'Защищённый вход для региональных и главных администраторов.',en:'Secure access for regional and platform administrators.'}
} as const;

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const [login,setLogin]=useState('');
 const [password,setPassword]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);

 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(pending)return;
  setPending(true);setError(null);
  try{
   const response=await fetch('/api/admin/session',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify(/^\\+?[0-9 ()-]{9,28}$/.test(login.trim())?{phone:login.trim(),password}:{login:login.trim().toLowerCase(),password})
   });
   if(!response.ok){setError(response.status===429?'blocked':response.status>=500?'unavailable':'error');return}
   window.location.assign('/admin');
  }catch{setError('unavailable')}
  finally{setPending(false)}
 };
 return <main className="bq-flow-login">
  <div className="bq-flow-layout">
   <div className="bq-flow-left">
    <section className="bq-flow-story bq-flow-story-night" aria-label="BIR QADAM"><div className="bq-flow-slide bq-flow-slide-night">
      <div className="bq-flow-slide-header"><Link className="bq-flow-slide-brand" href="/" aria-label="BIR QADAM"><Image src="/brand/bir-qadam-horizontal-inverse.svg" alt="BIR QADAM" width={182} height={31} unoptimized priority/></Link></div>
      <div className="bq-flow-slide-core"><div className="bq-flow-eyebrow"><span className="bq-flow-eyebrow-line"/>{hero.eyebrow[locale]}</div><h2><span>{hero.line1[locale]}</span><span>{hero.line2[locale]}</span><em>{hero.line3[locale]}</em></h2><p>{hero.description[locale]}</p></div>
     </div></section>
   </div>
   <div className="bq-flow-portal">
    <header className="bq-flow-portal-header">
     <span className="bq-flow-private">BIR QADAM · PRIVATE ACCESS</span>
     
    </header>
    <div className="bq-flow-form-shell">
     <div className="bq-flow-form">
      <div className="bq-flow-form-role"><span className="bq-flow-form-role-mark"><LayoutDashboard size={19} strokeWidth={1.7} aria-hidden="true"/></span>{t('role')}</div>
      <h1>{t('title')}</h1>
      <p className="bq-flow-subtitle">{t('subtitle')}</p>
      <form onSubmit={submit}>
       <label htmlFor="bq-super-login">{t('username')}</label>
       <div className="bq-flow-input bq-flow-login-input">
        <UserRound size={18} strokeWidth={1.7} aria-hidden="true" className="bq-flow-input-icon"/>
        <input id="bq-super-login" type="text" autoCapitalize="none" autoComplete="username"
         spellCheck={false} value={login} onChange={e=>setLogin(e.target.value)}
         placeholder={t('usernamePlaceholder')}
         minLength={4} maxLength={32} required/>
       </div>
       <label htmlFor="bq-super-pass">{t('password')}</label>
       <div className="bq-flow-input bq-flow-password">
        <KeyRound size={18} strokeWidth={1.7} className="bq-flow-input-icon" aria-hidden="true"/>
        <input id="bq-super-pass" type={showPassword?'text':'password'}
         autoComplete="current-password" placeholder={t('passwordPlaceholder')}
         value={password} onChange={e=>setPassword(e.target.value)} maxLength={256} required/>
        <button type="button" aria-label={showPassword?t('hide'):t('show')} aria-pressed={showPassword}
          onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button>
       </div>
       {error&&<p className="bq-flow-error" role="alert">{t(error)}</p>}
       <button className="bq-flow-submit" type="submit" disabled={pending}>
        <span>{pending?t('loading'):t('submit')}</span>
        <span className="bq-flow-submit-arrow"><ArrowUpRight size={20} strokeWidth={1.8} aria-hidden="true"/></span>
       </button>
      </form>
      <p className="bq-flow-security"><span className="bq-flow-security-mark"><ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true"/></span>{t('security')}</p>
     </div>
    </div>
    <footer className="bq-flow-portal-footer">
     <Link href="/"><ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true"/>{t('back')}</Link>
     <span>© BIR QADAM 2026</span>
    </footer>
   </div>
  </div>
 </main>;
}
