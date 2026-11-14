'use client';
import {useState,type FormEvent,type CSSProperties} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ArrowRight,Eye,EyeOff,LockKeyhole,ShieldCheck,LayoutDashboard,Globe2} from 'lucide-react';
import {useLanguage,translate} from '../../components/Language';
import {useAppearance,PALETTES,type Palette} from '../../components/AppearanceProvider';
import SettingsMenu from '../../components/SettingsMenu';
import '../../components/admin-login.css';

const lang={
 title:{ru:'С возвращением',uz:'Xush kelibsiz',en:'Welcome back'},
 caption:{ru:'Войдите в центр управления BIR QADAM',uz:'BIR QADAM boshqaruv markaziga kiring',en:'Sign in to the BIR QADAM control center'},
 login:{ru:'Логин',uz:'Login',en:'Username'},
 loginPlaceholder:{ru:'Ваш логин',uz:'Loginingiz',en:'Your username'},
 password:{ru:'Пароль',uz:'Parol',en:'Password'},
 passwordPlaceholder:{ru:'Введите пароль',uz:'Parolni kiriting',en:'Enter your password'},
 showPassword:{ru:'Показать пароль',uz:'Parolni ko‘rsatish',en:'Show password'},
 hidePassword:{ru:'Скрыть пароль',uz:'Parolni yashirish',en:'Hide password'},
 submit:{ru:'Войти в кабинет',uz:'Kabinetga kirish',en:'Sign in'},
 sending:{ru:'Проверяем данные…',uz:'Tekshirilmoqda…',en:'Checking credentials…'},
 back:{ru:'На главную',uz:'Bosh sahifaga',en:'Back to home'},
 error:{ru:'Неверный логин или пароль',uz:'Login yoki parol noto‘g‘ri',en:'Incorrect username or password'},
 blocked:{ru:'Слишком много попыток. Повторите позже.',uz:'Urinishlar ko‘p. Keyinroq urinib ko‘ring.',en:'Too many attempts. Try again later.'},
 unavailable:{ru:'Сервис входа временно недоступен.',uz:'Kirish xizmati vaqtincha ishlamayapti.',en:'Sign-in service is temporarily unavailable.'},
 secured:{ru:'Защищённый доступ',uz:'Himoyalangan kirish',en:'Secure access'},
 role:{ru:'Главный администратор',uz:'Bosh administrator',en:'Super administrator'},
 heroTag:{ru:'Единая платформа',uz:'Yagona platforma',en:'One connected platform'},
 heroHeadline:{ru:'Всё важное. В одном месте.',uz:'Barcha muhim narsalar. Bir joyda.',en:'Everything important. In one place.'},
 heroText:{ru:'Управление сервисами, партнёрами и городами — в единой системе.',uz:'Xizmatlar, hamkorlar va shaharlar yagona tizimda.',en:'Manage services, partners and cities in one system.'},
 heroPointA:{ru:'Управление платформой',uz:'Platformani boshqarish',en:'Platform control'},
 heroPointB:{ru:'Доступ только для вас',uz:'Faqat siz uchun kirish',en:'Private access'},
 accentTitle:{ru:'Цвет оформления',uz:'Interfeys rangi',en:'Accent color'},
 languageTitle:{ru:'Язык интерфейса',uz:'Interfeys tili',en:'Interface language'}
} as const;

const paletteNames:Record<Palette,'settings.palette.lime'|'settings.palette.ocean'|'settings.palette.rose'|'settings.palette.terracotta'|'settings.palette.violet'>={
 lime:'settings.palette.lime',ocean:'settings.palette.ocean',rose:'settings.palette.rose',terracotta:'settings.palette.terracotta',violet:'settings.palette.violet'
};

export default function AdminLogin(){
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,customEnabled,setCustomEnabled}=useAppearance();
 const t=(key:keyof typeof lang)=>lang[key][locale];
 const [login,setLogin]=useState('');
 const [password,setPassword]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 const [error,setError]=useState<'error'|'blocked'|'unavailable'|null>(null);
 const [pending,setPending]=useState(false);
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setPending(true);setError(null);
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
  }catch{setError('unavailable');}
  finally{setPending(false);}
 };
 return <main className="bq-admin-login">
  <div className="bq-admin-login-shell">
   <header className="bq-admin-login-header">
    <Link href="/" aria-label="BIR QADAM — home" className="bq-admin-login-brand">
     <Image className="bq-admin-login-brand-light" src="/brand/bir-qadam-horizontal.svg" width={218} height={34} alt="BIR QADAM" priority unoptimized/>
     <Image className="bq-admin-login-brand-dark" src="/brand/bir-qadam-horizontal-inverse.svg" width={218} height={34} alt="" aria-hidden="true" priority unoptimized/>
    </Link>
    <div className="bq-admin-login-top-controls">
     <div className="bq-admin-login-languages" role="group" aria-label={t('languageTitle')}>
      {(['uz','ru','en'] as const).map(language=><button key={language} type="button" aria-pressed={locale===language} onClick={()=>setLocale(language)}>{language.toUpperCase()}</button>)}
     </div>
     <SettingsMenu compact/>
     <Link className="bq-admin-login-back" href="/"><ArrowLeft size={16} aria-hidden="true"/>{t('back')}</Link>
    </div>
   </header>
   <div className="bq-admin-login-main">
    <aside className="bq-admin-login-story" aria-label={t('heroTag')}>
     <div className="bq-admin-login-story-top"><span className="bq-admin-login-story-dot"/>{t('heroTag')}</div>
     <div className="bq-admin-login-orbit bq-admin-login-orbit-a" aria-hidden="true"/>
     <div className="bq-admin-login-orbit bq-admin-login-orbit-b" aria-hidden="true"/>
     <div className="bq-admin-login-story-copy">
      <span className="bq-admin-login-small-mark" aria-hidden="true">BIR QADAM / HQ</span>
      <h2>{t('heroHeadline')}</h2>
      <p>{t('heroText')}</p>
     </div>
     <div className="bq-admin-login-story-foot">
      <span><LayoutDashboard size={16} aria-hidden="true"/>{t('heroPointA')}</span>
      <span><ShieldCheck size={16} aria-hidden="true"/>{t('heroPointB')}</span>
     </div>
    </aside>
    <section className="bq-admin-login-panel" aria-labelledby="bq-admin-login-title">
     <div className="bq-admin-login-panel-inner">
      <div className="bq-admin-login-eyebrow"><span className="bq-admin-login-eyebrow-symbol"><LockKeyhole size={16} aria-hidden="true"/></span>{t('role')}</div>
      <h1 id="bq-admin-login-title">{t('title')}<span>.</span></h1>
      <p className="bq-admin-login-caption">{t('caption')}</p>
      <form onSubmit={submit} className="bq-admin-login-form">
       <label htmlFor="bq-super-login">{t('login')}</label>
       <div className="bq-admin-login-field">
        <Globe2 size={18} aria-hidden="true"/>
        <input id="bq-super-login" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
         value={login} onChange={e=>setLogin(e.target.value)} placeholder={t('loginPlaceholder')}
         pattern="[A-Za-z][A-Za-z0-9_.-]{3,31}" required minLength={4} maxLength={32}/>
       </div>
       <label htmlFor="bq-super-password">{t('password')}</label>
       <div className="bq-admin-login-field">
        <LockKeyhole size={18} aria-hidden="true"/>
        <input id="bq-super-password" type={showPassword?'text':'password'} autoComplete="current-password" value={password}
         onChange={e=>setPassword(e.target.value)} placeholder={t('passwordPlaceholder')} required maxLength={256}/>
        <button className="bq-admin-login-visibility" type="button" aria-label={showPassword?t('hidePassword'):t('showPassword')}
         aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>
         {showPassword?<EyeOff size={19}/>:<Eye size={19}/>}
        </button>
       </div>
       {error&&<p role="alert" className="bq-admin-login-error">{t(error)}</p>}
       <button className="bq-admin-login-submit" disabled={pending} type="submit">
        <span>{pending?t('sending'):t('submit')}</span><ArrowRight size={19} aria-hidden="true"/>
       </button>
      </form>
      <div className="bq-admin-login-appearance" role="group" aria-label={t('accentTitle')}>
       <span>{t('accentTitle')}</span>
       <div className="bq-admin-login-swatches">
        {(Object.keys(PALETTES) as Palette[]).map(color=><button key={color} type="button" className="bq-admin-login-swatch" style={{'--swatch':PALETTES[color]} as CSSProperties} aria-label={translate(paletteNames[color],locale)} title={translate(paletteNames[color],locale)} aria-pressed={!customEnabled&&palette===color} onClick={()=>{setPalette(color);setCustomEnabled(false)}}><span/></button>)}
       </div>
      </div>
      <p className="bq-admin-login-hint"><ShieldCheck size={16} aria-hidden="true"/>{t('secured')}</p>
     </div>
    </section>
   </div>
   <footer className="bq-admin-login-footer"><span>© BIR QADAM</span><span>SUPER ADMIN · PRIVATE ACCESS</span></footer>
  </div>
 </main>;
}
