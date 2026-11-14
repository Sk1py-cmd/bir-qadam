'use client';

import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowRight,ArrowLeft,Eye,EyeOff,LockKeyhole,ShieldCheck,UserRound} from 'lucide-react';
import SettingsMenu from '../../components/SettingsMenu';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

const copy={
 eyebrow:{uz:'SUPER ADMIN',ru:'SUPER ADMIN',en:'SUPER ADMIN'},
 title:{uz:'Boshqaruvga kirish',ru:'Вход в систему',en:'Welcome back'},
 intro:{uz:'BIR QADAM boshqaruv paneliga xush kelibsiz.',ru:'Добро пожаловать в пространство BIR QADAM.',en:'Your BIR QADAM workspace is ready.'},
 username:{uz:'Login',ru:'Логин',en:'Username'},
 usernamePlaceholder:{uz:'Loginingiz',ru:'Ваш логин',en:'Your username'},
 password:{uz:'Parol',ru:'Пароль',en:'Password'},
 passwordPlaceholder:{uz:'Parolingiz',ru:'Ваш пароль',en:'Your password'},
 reveal:{uz:'Parolni ko‘rsatish',ru:'Показать пароль',en:'Show password'},
 conceal:{uz:'Parolni yashirish',ru:'Скрыть пароль',en:'Hide password'},
 submit:{uz:'Kirish',ru:'Войти',en:'Sign in'},
 loading:{uz:'Tekshirilmoqda…',ru:'Проверяем…',en:'Checking…'},
 error:{uz:'Login yoki parol noto‘g‘ri',ru:'Неверный логин или пароль',en:'Incorrect username or password'},
 blocked:{uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',ru:'Слишком много попыток. Попробуйте позже.',en:'Too many attempts. Try again later.'},
 unavailable:{uz:'Kirish xizmati vaqtincha ishlamayapti.',ru:'Сервис входа временно недоступен.',en:'The sign-in service is temporarily unavailable.'},
 security:{uz:'Xavfsiz va himoyalangan kirish',ru:'Безопасный вход',en:'Secure sign in'},
 back:{uz:'Asosiy sahifaga',ru:'На главную',en:'Back to home'},
} as const;

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const [login,setLogin]=useState('');
 const [password,setPassword]=useState('');
 const [visible,setVisible]=useState(false);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);

 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(pending)return;
  setPending(true);setError(null);
  try{
   const response=await fetch('/api/admin/session',{
    method:'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({login:login.trim().toLowerCase(),password})
   });
   if(!response.ok){
    setError(response.status===429?'blocked':response.status>=500?'unavailable':'error');
    return;
   }
   window.location.assign('/admin');
  }catch{setError('unavailable')}
  finally{setPending(false)}
 };

 return <main className="bq-soft-login">
  <div className="bq-soft-login-shell">
   <header className="bq-soft-login-header">
    <Link href="/" className="bq-soft-login-logo" aria-label="BIR QADAM">
     <Image className="bq-soft-login-logo-light" src="/brand/bir-qadam-horizontal.svg"
       alt="BIR QADAM" width={190} height={30} priority unoptimized/>
     <Image className="bq-soft-login-logo-dark" src="/brand/bir-qadam-horizontal-inverse.svg"
       alt="" aria-hidden="true" width={190} height={30} priority unoptimized/>
    </Link>
    <SettingsMenu compact/>
   </header>

   <div className="bq-soft-login-content">
    <section className="bq-soft-login-card" aria-labelledby="bq-soft-login-title">
     <div className="bq-soft-login-card-inner">
      <div className="bq-soft-login-eyebrow"><span className="bq-soft-login-eyebrow-icon"><LockKeyhole size={15} aria-hidden="true"/></span>{t('eyebrow')}</div>
      <h1 id="bq-soft-login-title">{t('title')}<span>.</span></h1>
      <p className="bq-soft-login-caption">{t('intro')}</p>

      <form className="bq-soft-login-form" onSubmit={submit}>
       <label htmlFor="bq-super-login">{t('username')}</label>
       <div className="bq-soft-login-field">
        <UserRound size={17} aria-hidden="true"/>
        <input id="bq-super-login" type="text" autoCapitalize="none" autoComplete="username" spellCheck={false}
         value={login} onChange={e=>setLogin(e.target.value)} placeholder={t('usernamePlaceholder')}
         pattern="[A-Za-z][A-Za-z0-9_.-]{3,31}" minLength={4} maxLength={32} required/>
       </div>
       <label htmlFor="bq-super-password">{t('password')}</label>
       <div className="bq-soft-login-field">
        <LockKeyhole size={17} aria-hidden="true"/>
        <input id="bq-super-password" type={visible?'text':'password'} autoComplete="current-password"
         value={password} onChange={e=>setPassword(e.target.value)}
         placeholder={t('passwordPlaceholder')} maxLength={256} required/>
        <button type="button" className="bq-soft-login-eye"
         aria-label={visible?t('conceal'):t('reveal')} aria-pressed={visible}
         onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
       </div>
       {error&&<p className="bq-soft-login-error" role="alert">{t(error)}</p>}
       <button className="bq-soft-login-submit" type="submit" disabled={pending}>
        <span>{pending?t('loading'):t('submit')}</span><ArrowRight size={18} aria-hidden="true"/>
       </button>
      </form>
      <p className="bq-soft-login-security"><ShieldCheck size={15} aria-hidden="true"/>{t('security')}</p>
     </div>
    </section>
   </div>

   <footer className="bq-soft-login-footer">
    <Link href="/" className="bq-soft-login-back"><ArrowLeft size={14} aria-hidden="true"/>{t('back')}</Link>
    <span>© BIR QADAM</span>
   </footer>
  </div>
 </main>;
}
