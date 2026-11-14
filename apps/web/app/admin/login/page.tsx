'use client';

import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowRight,Eye,EyeOff,LockKeyhole,ShieldCheck,UserRound} from 'lucide-react';
import SettingsMenu from '../../components/SettingsMenu';
import {useLanguage} from '../../components/Language';
import '../../components/admin-login.css';

const copy={
  role:{uz:'Bosh administrator',ru:'Главный администратор',en:'Super administrator'},
  hello:{uz:'Xush kelibsiz',ru:'С возвращением',en:'Welcome back'},
  caption:{uz:'BIR QADAM boshqaruv paneliga kiring',ru:'Войдите в личный кабинет BIR QADAM',en:'Sign in to your BIR QADAM workspace'},
  username:{uz:'Login',ru:'Логин',en:'Username'},
  usernameHint:{uz:'Loginingizni kiriting',ru:'Введите ваш логин',en:'Enter your username'},
  password:{uz:'Parol',ru:'Пароль',en:'Password'},
  passwordHint:{uz:'Parolingizni kiriting',ru:'Введите пароль',en:'Enter your password'},
  reveal:{uz:'Parolni ko‘rsatish',ru:'Показать пароль',en:'Show password'},
  conceal:{uz:'Parolni yashirish',ru:'Скрыть пароль',en:'Hide password'},
  submit:{uz:'Kirish',ru:'Войти в кабинет',en:'Sign in'},
  loading:{uz:'Tekshirilmoqda…',ru:'Проверяем данные…',en:'Checking…'},
  error:{uz:'Login yoki parol noto‘g‘ri',ru:'Неверный логин или пароль',en:'Incorrect username or password'},
  blocked:{uz:'Urinishlar ko‘p. Keyinroq qayta urinib ko‘ring.',ru:'Слишком много попыток. Попробуйте позже.',en:'Too many attempts. Try again later.'},
  unavailable:{uz:'Kirish xizmati vaqtincha ishlamayapti.',ru:'Сервис входа временно недоступен.',en:'The sign-in service is temporarily unavailable.'},
  safe:{uz:'Himoyalangan kirish',ru:'Защищённый вход',en:'Secure sign-in'},
  back:{uz:'Asosiy sahifaga',ru:'На главную',en:'Back to home'},
  eyebrow:{uz:'Yagona boshqaruv maydoni',ru:'Единое пространство управления',en:'One place to manage'},
  headline:{uz:'Hammasi o‘z joyida. Hammasi bir qadamda.',ru:'Всё на своих местах. Всё в одном шаге.',en:'Everything in its place. Just one step away.'},
  story:{uz:'BIR QADAM platformasini boshqarish uchun qulay, xotirjam makon.',ru:'Спокойное пространство для управления платформой BIR QADAM.',en:'A calm space for managing the BIR QADAM platform.'},
  storyNote:{uz:'Sizning ish joyingiz',ru:'Ваше рабочее пространство',en:'Your workspace'},
} as const;

export default function AdminLogin(){
 const {locale}=useLanguage();
 const t=(key:keyof typeof copy)=>copy[key][locale];
 const [login,setLogin]=useState('');
 const [password,setPassword]=useState('');
 const [visible,setVisible]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);
 const [pending,setPending]=useState(false);

 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(pending)return;
  setPending(true);
  setError(null);
  try{
   const response=await fetch('/api/admin/session',{
    method:'POST',
    credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({login:login.trim().toLowerCase(),password})
   });
   if(!response.ok){
    setError(response.status===429?'blocked':response.status>=500?'unavailable':'error');
    return;
   }
   window.location.assign('/admin');
  }catch{
   setError('unavailable');
  }finally{
   setPending(false);
  }
 };

 return <main className="bq-soft-login">
  <div className="bq-soft-login-shell">
   <header className="bq-soft-login-header">
    <Link href="/" className="bq-soft-login-logo" aria-label="BIR QADAM — home">
     <Image className="bq-soft-login-logo-light" src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={190} height={30} priority unoptimized/>
     <Image className="bq-soft-login-logo-dark" src="/brand/bir-qadam-horizontal-inverse.svg" alt="" aria-hidden="true" width={190} height={30} priority unoptimized/>
    </Link>
    <div className="bq-soft-login-actions">
     <span className="bq-soft-login-role-label">SUPER ADMIN</span>
     <SettingsMenu compact/>
    </div>
   </header>

   <div className="bq-soft-login-content">
    <div className="bq-soft-login-frame">
     <aside className="bq-soft-login-story">
      <div className="bq-soft-story-head"><span className="bq-soft-story-pip"/>{t('eyebrow')}</div>
      <div className="bq-soft-story-core">
       <div className="bq-soft-story-rule" aria-hidden="true"/>
       <h2>{t('headline')}</h2>
       <p>{t('story')}</p>
      </div>
      <div className="bq-soft-story-bottom">
       <span className="bq-soft-story-bottom-mark" aria-hidden="true"><span/><span/><span/></span>
       <span>{t('storyNote')}</span>
       <span className="bq-soft-story-bottom-idx">01 / BIR QADAM</span>
      </div>
     </aside>

     <section className="bq-soft-login-panel" aria-labelledby="bq-soft-login-title">
      <div className="bq-soft-login-form-content">
       <div className="bq-soft-login-role"><span className="bq-soft-login-role-icon"><LockKeyhole size={17} aria-hidden="true"/></span><span>{t('role')}</span></div>
       <h1 id="bq-soft-login-title">{t('hello')}<span className="bq-soft-login-period">.</span></h1>
       <p className="bq-soft-login-caption">{t('caption')}</p>
       <form onSubmit={submit} className="bq-soft-login-form">
        <label htmlFor="bq-super-login">{t('username')}</label>
        <div className="bq-soft-login-field">
         <UserRound size={18} aria-hidden="true"/>
         <input id="bq-super-login" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
           value={login} onChange={e=>setLogin(e.target.value)} placeholder={t('usernameHint')}
           pattern="[A-Za-z][A-Za-z0-9_.-]{3,31}" minLength={4} maxLength={32} required/>
        </div>
        <label htmlFor="bq-super-password">{t('password')}</label>
        <div className="bq-soft-login-field">
         <LockKeyhole size={18} aria-hidden="true"/>
         <input id="bq-super-password" type={visible?'text':'password'} autoComplete="current-password"
           value={password} onChange={e=>setPassword(e.target.value)}
           placeholder={t('passwordHint')} maxLength={256} required/>
         <button className="bq-soft-login-eye" type="button" aria-label={visible?t('conceal'):t('reveal')}
           aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>
          {visible?<EyeOff size={19}/>:<Eye size={19}/>}
         </button>
        </div>
        {error&&<p className="bq-soft-login-error" role="alert">{t(error)}</p>}
        <button className="bq-soft-login-submit" type="submit" disabled={pending}>
         <span>{pending?t('loading'):t('submit')}</span>
         <span className="bq-soft-login-submit-arrow" aria-hidden="true"><ArrowRight size={18}/></span>
        </button>
       </form>
       <div className="bq-soft-login-security"><ShieldCheck size={16} aria-hidden="true"/>{t('safe')}</div>
      </div>
     </section>
    </div>
   </div>

   <footer className="bq-soft-login-footer">
    <Link href="/" className="bq-soft-login-back"><ArrowLeft size={15} aria-hidden="true"/>{t('back')}</Link>
    <span>© BIR QADAM · 2026</span>
   </footer>
  </div>
 </main>;
}
