'use client';
import Link from 'next/link';
import {ArrowLeft,Check,Compass,KeyRound,Languages,Monitor,Moon,Palette,ShieldCheck,Sun} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import {PALETTES,useAppearance,type Palette as PaletteName,type AppearanceMode} from '../../components/AppearanceProvider';
import './admin-settings.css';

const copy={
 ru:{title:'Настройки панели',intro:'Язык, оформление и безопасность аккаунта — в одном месте.',back:'Вернуться в панель',
  language:'Язык панели',languageInfo:'Применяется к платформе и сохраняется на этом устройстве.',
  appearance:'Внешний вид',appearanceInfo:'Выберите комфортную тему.',light:'Светлая',dark:'Тёмная',system:'Как на устройстве',
  colors:'Цвет интерфейса',colorsInfo:'Акцент меняется сразу, настройки сохраняются автоматически.',
  security:'Безопасность',securityInfo:'Изменение пароля и защита входа администратора.',password:'Изменить пароль',guide:'Руководство по панели',guideInfo:'Повторно открыть вводное руководство.',openGuide:'Открыть руководство',
  role:'Текущая роль',owner:'Главный администратор',regional:'Региональный администратор',saved:'Изменения сохраняются автоматически.'},
 uz:{title:'Panel sozlamalari',intro:'Til, ko‘rinish va hisob xavfsizligi bir joyda.',back:'Panelga qaytish',
  language:'Panel tili',languageInfo:'Platformaga qo‘llanadi va qurilmada saqlanadi.',
  appearance:'Ko‘rinish',appearanceInfo:'O‘zingizga qulay mavzuni tanlang.',light:'Yorug‘',dark:'Tungi',system:'Qurilma kabi',
  colors:'Interfeys rangi',colorsInfo:'Asosiy rang darhol o‘zgaradi, sozlamalar avtomatik saqlanadi.',
  security:'Xavfsizlik',securityInfo:'Administrator parolini o‘zgartirish va hisobni himoyalash.',password:'Parolni o‘zgartirish',guide:'Boshqaruv paneli qo‘llanmasi',guideInfo:'Kirish qo‘llanmasini qayta ochish.',openGuide:'Qo‘llanmani ochish',
  role:'Joriy rol',owner:'Bosh administrator',regional:'Hududiy administrator',saved:'O‘zgarishlar avtomatik saqlanadi.'},
 en:{title:'Dashboard settings',intro:'Language, appearance and account security in one place.',back:'Back to dashboard',
  language:'Dashboard language',languageInfo:'Applies throughout the app and is saved on this device.',
  appearance:'Appearance',appearanceInfo:'Choose a comfortable theme.',light:'Light',dark:'Dark',system:'Use device setting',
  colors:'Interface color',colorsInfo:'The accent updates instantly and preferences save automatically.',
  security:'Security',securityInfo:'Update your password and protect your administrator account.',password:'Change password',guide:'Dashboard guide',guideInfo:'Replay the dashboard introduction.',openGuide:'Open guide',
  role:'Current role',owner:'Platform administrator',regional:'Regional administrator',saved:'Changes are saved automatically.'}
} as const;
const modes=[{id:'light',icon:Sun},{id:'dark',icon:Moon},{id:'system',icon:Monitor}] as const;
const locales=[{id:'uz',name:'O‘zbekcha'},{id:'ru',name:'Русский'},{id:'en',name:'English'}] as const;

export default function AdminSettings({role}:{role:'admin'|'super_admin'}){
 const {locale,setLocale}=useLanguage();
 const {mode,setMode,palette,setPalette,setCustomEnabled}=useAppearance();
 const t=copy[locale];
 return <main className="bq-admin-settings">
  <div className="bq-admin-settings-inner">
   <Link href="/admin" className="bq-admin-settings-back"><ArrowLeft size={17}/>{t.back}</Link>
   <header className="bq-admin-settings-intro">
    <span className="bq-admin-settings-eyebrow"><ShieldCheck size={15}/> BIR QADAM / ADMIN</span>
    <h1>{t.title}</h1><p>{t.intro}</p>
   </header>
   <div className="bq-admin-settings-grid">
    <section className="bq-admin-settings-card">
     <div className="bq-admin-settings-heading"><Languages size={20}/><div><h2>{t.language}</h2><p>{t.languageInfo}</p></div></div>
     <div role="group" aria-label={t.language} className="bq-admin-settings-options">
      {locales.map(language=><button key={language.id} type="button" aria-pressed={locale===language.id}
       className={locale===language.id?'is-active':''} onClick={()=>setLocale(language.id)}>
       {language.name}{locale===language.id&&<Check size={17}/>}</button>)}
     </div>
    </section>
    <section className="bq-admin-settings-card">
     <div className="bq-admin-settings-heading"><Moon size={20}/><div><h2>{t.appearance}</h2><p>{t.appearanceInfo}</p></div></div>
     <div role="group" aria-label={t.appearance} className="bq-admin-settings-options">
      {modes.map(({id,icon:Icon})=><button key={id} type="button" aria-pressed={mode===id}
       className={mode===id?'is-active':''} onClick={()=>setMode(id as AppearanceMode)}>
       <Icon size={17}/>{t[id]}{mode===id&&<Check size={17}/>}</button>)}
     </div>
    </section>
   </div>
   <section className="bq-admin-settings-card bq-admin-settings-colors">
    <div className="bq-admin-settings-heading"><Palette size={20}/><div><h2>{t.colors}</h2><p>{t.colorsInfo}</p></div></div>
    <div className="bq-admin-settings-swatches" role="group" aria-label={t.colors}>
     {(Object.keys(PALETTES) as PaletteName[]).map(name=><button type="button" key={name} aria-label={name}
      title={name} aria-pressed={palette===name} onClick={()=>{setPalette(name);setCustomEnabled(false)}}
      className={palette===name?'is-active':''}>
      <span style={{backgroundColor:PALETTES[name]}}>{palette===name&&<Check size={18}/>}</span>
      <small>{name}</small>
     </button>)}
    </div>
   </section>
   <section className="bq-admin-settings-card bq-admin-settings-security">
    <div className="bq-admin-settings-heading"><KeyRound size={20}/><div><h2>{t.security}</h2><p>{t.securityInfo}</p></div></div>
    <div className="bq-admin-settings-role"><span>{t.role}</span><strong>{role==='super_admin'?t.owner:t.regional}</strong></div>
    <Link className="bq-admin-settings-action" href="/admin/security">{t.password}</Link>
   </section>
   <section className="bq-admin-settings-card bq-admin-settings-security">
    <div className="bq-admin-settings-heading"><Compass size={20}/><div><h2>{t.guide}</h2><p>{t.guideInfo}</p></div></div>
    <Link className="bq-admin-settings-action" href="/admin?guide=1">{t.openGuide}</Link>
   </section>
   <p className="bq-admin-settings-note"><Check size={15}/>{t.saved}</p>
  </div>
 </main>;
}
