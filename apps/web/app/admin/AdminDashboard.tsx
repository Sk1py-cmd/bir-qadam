'use client';

import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
 ArrowRight,ArrowUpRight,CarFront,ChevronRight,Compass,Handshake,
 LayoutDashboard,LockKeyhole,LogOut,MapPinned,Menu,PackageCheck,
 RefreshCw,ShieldCheck,UsersRound,Wallet,X
} from 'lucide-react';
import {useLanguage} from '../components/Language';
import SettingsMenu from '../components/SettingsMenu';
import './admin-dashboard.css';

export type DashboardStats={
 drivers:number|null;
 activeDrivers:number|null;
 partners:number|null;
 orders:number|null;
};
export type RecentDriver={
 id:string;first:string;last:string;region:string;active:boolean;
};
type Props={
 preview?:boolean;
 adminName?:string;
 adminRole?:'super_admin'|'admin';
 stats:DashboardStats;
 recentDrivers?:RecentDriver[];
};

const textByLocale={
 overview:{ru:'Обзор',uz:'Umumiy ko‘rinish',en:'Overview'},
 drivers:{ru:'Водители',uz:'Haydovchilar',en:'Drivers'},
 regions:{ru:'Регионы',uz:'Hududlar',en:'Regions'},
 partners:{ru:'Партнёры',uz:'Hamkorlar',en:'Partners'},
 orders:{ru:'Заказы',uz:'Buyurtmalar',en:'Orders'},
 finances:{ru:'Финансы',uz:'Moliya',en:'Finance'},
 team:{ru:'Доступ и роли',uz:'Rollar va ruxsatlar',en:'Access & roles'},
 workspace:{ru:'Рабочее пространство',uz:'Ish maydoni',en:'Workspace'},
 manage:{ru:'Управление',uz:'Boshqaruv',en:'Management'},
 soon:{ru:'Позже',uz:'Tez orada',en:'Soon'},
 menu:{ru:'Открыть меню',uz:'Menyuni ochish',en:'Open menu'},
 closeMenu:{ru:'Закрыть меню',uz:'Menyuni yopish',en:'Close menu'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 logout:{ru:'Выйти',uz:'Chiqish',en:'Sign out'},
 logoutError:{ru:'Не удалось выйти. Попробуйте снова.',uz:'Chiqib bo‘lmadi. Qayta urinib ko‘ring.',en:'Could not sign out. Try again.'},
 reload:{ru:'Обновить данные',uz:'Ma’lumotlarni yangilash',en:'Refresh data'},
 previewLabel:{ru:'Демонстрация интерфейса',uz:'Interfeys namoyishi',en:'Interface preview'},
 liveLabel:{ru:'Защищённая панель',uz:'Himoyalangan panel',en:'Private dashboard'},
 heroTag:{ru:'BIR QADAM / CONTROL CENTER',uz:'BIR QADAM / BOSHQARUV',en:'BIR QADAM / CONTROL CENTER'},
 heroTitle:{ru:'Всё под вашим управлением.',uz:'Hammasi nazoratingizda.',en:'Everything in your control.'},
 heroDescription:{ru:'Главное о платформе — на одном экране. Без лишнего шума.',uz:'Platformadagi eng muhim ma’lumotlar bir ekranda.',en:'The essentials of your platform, all in one clear view.'},
 heroPreview:{ru:'Это безопасный просмотр дизайна. Данные клиентов и доступ к управлению здесь не отображаются.',uz:'Bu xavfsiz dizayn namoyishi. Mijozlar ma’lumotlari va boshqaruv yopiq.',en:'This is a safe design preview. No customer data or management access is available.'},
 superAdmin:{ru:'Главный администратор',uz:'Bosh administrator',en:'Super administrator'},
 administrator:{ru:'Администратор',uz:'Administrator',en:'Administrator'},
 statsTitle:{ru:'Платформа в цифрах',uz:'Platforma raqamlarda',en:'Platform at a glance'},
 statsNote:{ru:'Данные из базы Neon',uz:'Neon bazasidan olingan',en:'From the Neon database'},
 statsPreviewNote:{ru:'В демо цифры скрыты',uz:'Namoyishda raqamlar yashirilgan',en:'Numbers hidden in demo'},
 totalDrivers:{ru:'Всего водителей',uz:'Jami haydovchilar',en:'Total drivers'},
 activeDrivers:{ru:'Активных водителей',uz:'Faol haydovchilar',en:'Active drivers'},
 partnerCount:{ru:'Партнёров',uz:'Hamkorlar',en:'Partners'},
 orderCount:{ru:'Заказов',uz:'Buyurtmalar',en:'Orders'},
 noData:{ru:'Недоступно',uz:'Mavjud emas',en:'Unavailable'},
 quickTitle:{ru:'Быстрый доступ',uz:'Tezkor kirish',en:'Quick access'},
 quickSubtitle:{ru:'Начните с того, что уже работает',uz:'Ishlayotgan bo‘limlardan boshlang',en:'Start with what already works'},
 openDrivers:{ru:'Управлять водителями',uz:'Haydovchilarni boshqarish',en:'Manage drivers'},
 driversDescription:{ru:'Добавляйте, редактируйте и активируйте водителей. Самостоятельной регистрации нет.',uz:'Haydovchilarni qo‘shing, tahrirlang va faollashtiring. Mustaqil ro‘yxatdan o‘tish yo‘q.',en:'Add, edit and activate drivers. No driver self-registration.'},
 openSection:{ru:'Открыть раздел',uz:'Bo‘limni ochish',en:'Open section'},
 signInToManage:{ru:'Войти для управления',uz:'Boshqarish uchun kiring',en:'Sign in to manage'},
 moduleTitle:{ru:'Развитие платформы',uz:'Platformani rivojlantirish',en:'Platform roadmap'},
 moduleSubtitle:{ru:'Следующие модули постепенно появятся здесь',uz:'Keyingi bo‘limlar shu yerda paydo bo‘ladi',en:'Upcoming modules will appear here'},
 partnerText:{ru:'Каталог независимых компаний и сервисов',uz:'Mustaqil hamkorlar va xizmatlar katalogi',en:'Independent business and service listings'},
 regionText:{ru:'Области, города и зоны обслуживания',uz:'Viloyatlar, shaharlar va xizmat hududlari',en:'Regions, cities and service zones'},
 orderText:{ru:'Оформление, статусы и доставка',uz:'Buyurtmalar, holatlar va yetkazish',en:'Checkout, status and delivery'},
 financeText:{ru:'Комиссии партнёров и расчёты',uz:'Hamkor komissiyalari va hisob-kitob',en:'Partner commissions and settlements'},
 activityTitle:{ru:'Последние водители',uz:'So‘nggi haydovchilar',en:'Latest drivers'},
 activitySubtitle:{ru:'Последние добавленные записи',uz:'Oxirgi qo‘shilgan yozuvlar',en:'Recently added records'},
 emptyTitle:{ru:'Здесь пока пусто',uz:'Bu yer hozircha bo‘sh',en:'Nothing here yet'},
 emptyText:{ru:'Когда администратор добавит водителей, они появятся в этом разделе.',uz:'Administrator haydovchi qo‘shganda shu yerda ko‘rinadi.',en:'New drivers will appear here after an administrator adds them.'},
 previewEmpty:{ru:'Данные скрыты в режиме предпросмотра.',uz:'Ma’lumotlar namoyishda yashirilgan.',en:'Data is hidden in preview mode.'},
 active:{ru:'Активен',uz:'Faol',en:'Active'},
 inactive:{ru:'Отключён',uz:'O‘chirilgan',en:'Disabled'},
 foundationTitle:{ru:'Всё начинается с первого шага',uz:'Hammasi birinchi qadamdan boshlanadi',en:'Everything starts with one step'},
 foundationText:{ru:'Рабочий кабинет защищён. Настройка главного администратора и новые модули — следующий этап.',uz:'Kabinet himoyalangan. Bosh administrator va yangi modullar keyingi bosqichda.',en:'Your workspace is protected. Admin setup and new modules are next.'},
 seeDrivers:{ru:'К водителям',uz:'Haydovchilarga',en:'View drivers'},
 noStatsHint:{ru:'Счётчики временно недоступны. Данные не подменяются примерными значениями.',uz:'Hisoblagichlar vaqtincha ishlamayapti. Taxminiy sonlar ko‘rsatilmaydi.',en:'Counters are unavailable. No estimated numbers are shown.'}
} as const;

const primary=[
 {id:'overview',icon:LayoutDashboard,key:'overview',href:'/admin'},
 {id:'drivers',icon:CarFront,key:'drivers',href:'/admin/drivers'}
] as const;
const upcoming=[
 {id:'regions',icon:MapPinned,key:'regions'},
 {id:'partners',icon:Handshake,key:'partners'},
 {id:'orders',icon:PackageCheck,key:'orders'},
 {id:'finances',icon:Wallet,key:'finances'},
 {id:'team',icon:UsersRound,key:'team'}
] as const;
const upcomingCards=[
 {id:'partners',icon:Handshake,title:'partners',desc:'partnerText'},
 {id:'regions',icon:MapPinned,title:'regions',desc:'regionText'},
 {id:'orders',icon:PackageCheck,title:'orders',desc:'orderText'},
 {id:'finances',icon:Wallet,title:'finances',desc:'financeText'}
] as const;

export default function AdminDashboard({preview=false,adminName,adminRole='super_admin',stats,recentDrivers=[]}:Props){
 const {locale}=useLanguage();
 const router=useRouter();
 const [drawerOpen,setDrawerOpen]=useState(false);
 const [signingOut,setSigningOut]=useState(false);
 const [error,setError]=useState('');
 const t=(key:keyof typeof textByLocale)=>textByLocale[key][locale];
 const roleLabel=adminRole==='super_admin'?t('superAdmin'):t('administrator');
 const fmt=(n:number|null)=>n===null?'—':new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(n);
 const loginHref='/admin/login';
 useEffect(()=>{
  if(!drawerOpen)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape')setDrawerOpen(false)};
  window.addEventListener('keydown',keydown);
  return()=>{window.removeEventListener('keydown',keydown);document.body.style.overflow=old};
 },[drawerOpen]);

 const doLogout=async()=>{
  if(signingOut)return;
  setSigningOut(true);setError('');
  try{
   const response=await fetch('/api/admin/session',{
    method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}
   });
   if(!response.ok)throw Error('Logout failed');
   window.location.assign(loginHref);
  }catch{setError(t('logoutError'));setSigningOut(false)}
 };

 return <main className="bq-console">
  {drawerOpen&&<button type="button" className="bq-console-mobile-shade" onClick={()=>setDrawerOpen(false)} aria-label={t('closeMenu')}/>}
  <aside className={'bq-console-sidebar'+(drawerOpen?' is-open':'')} aria-label={t('manage')}>
   <div className="bq-console-brand-row">
    <Link href="/" className="bq-console-logo" aria-label="BIR QADAM">
     <Image className="bq-console-logo-day" src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={172} height={27} priority unoptimized/>
     <Image className="bq-console-logo-night" src="/brand/bir-qadam-horizontal-inverse.svg" alt="" aria-hidden="true" width={172} height={27} priority unoptimized/>
    </Link>
    <button className="bq-console-close-menu" type="button" onClick={()=>setDrawerOpen(false)} aria-label={t('closeMenu')}><X size={19}/></button>
   </div>
   <div className="bq-console-sidebar-subbrand"><span className="bq-console-tiny-dot"/>CONTROL CENTER</div>
   <nav className="bq-console-nav" aria-label={t('manage')}>
    <p className="bq-console-nav-caption">{t('workspace')}</p>
    {primary.map(({id,icon:Icon,key,href})=><Link key={id} href={preview?(id==='drivers'?loginHref:'/admin/demo'):href}
      className={'bq-console-nav-link'+(id==='overview'?' is-active':'')}
      onClick={()=>setDrawerOpen(false)} aria-current={id==='overview'?'page':undefined}>
      <Icon size={19} strokeWidth={1.75} aria-hidden="true"/><span>{t(key)}</span>
      {id==='drivers'&&<ChevronRight size={15} className="bq-console-nav-chevron" aria-hidden="true"/>}
    </Link>)}
    <p className="bq-console-nav-caption bq-console-nav-caption-second">{t('manage')}</p>
    {upcoming.map(({id,icon:Icon,key})=><div className="bq-console-nav-link is-disabled" key={id}>
      <Icon size={19} strokeWidth={1.6} aria-hidden="true"/><span>{t(key)}</span>
      <small>{t('soon')}</small>
    </div>)}
   </nav>
   <div className="bq-console-sidebar-bottom">
    <div className="bq-console-sidebar-security">
     <ShieldCheck size={19} strokeWidth={1.65} aria-hidden="true"/>
     <span>{preview?t('previewLabel'):t('liveLabel')}</span>
    </div>
    <div className="bq-console-profile">
     <span className="bq-console-avatar" aria-hidden="true">BQ</span>
     <span className="bq-console-profile-detail"><strong>{roleLabel}</strong><small>{preview?t('previewLabel'):(adminName||'BIR QADAM / HQ')}</small></span>
    </div>
   </div>
  </aside>

  <div className="bq-console-main">
   <header className="bq-console-topbar">
    <div className="bq-console-topbar-start">
     <button className="bq-console-hamburger" type="button" aria-label={t('menu')} aria-expanded={drawerOpen}
      onClick={()=>setDrawerOpen(true)}><Menu size={21}/></button>
     <div className="bq-console-breadcrumb"><span>BIR QADAM</span><ChevronRight size={15}/><strong>{t('overview')}</strong></div>
    </div>
    <div className="bq-console-topbar-actions">
     {!preview&&<button type="button" className="bq-console-refresh" onClick={()=>router.refresh()} title={t('reload')} aria-label={t('reload')}><RefreshCw size={18}/></button>}
     <SettingsMenu compact/>
     {preview?<Link className="bq-console-top-login" href={loginHref}><LockKeyhole size={16}/><span>{t('login')}</span></Link>:
      <button type="button" disabled={signingOut} className="bq-console-top-login" onClick={doLogout}><LogOut size={16}/><span>{t('logout')}</span></button>}
    </div>
   </header>

   <div className="bq-console-content">
    <div className="bq-console-page-heading">
     <div><span className="bq-console-overline"><span className="bq-console-overline-dot"/>{preview?t('previewLabel'):t('liveLabel')}</span>
      <h1>{t('overview')}<span className="bq-console-title-dot">.</span></h1>
     </div>
     <span className="bq-console-page-role"><ShieldCheck size={16} strokeWidth={1.75}/>{roleLabel}</span>
    </div>
    {error&&<p role="alert" className="bq-console-error">{error}</p>}

    <section className="bq-console-hero">
     <div className="bq-console-hero-copy">
      <span className="bq-console-hero-kicker"><Compass size={15} strokeWidth={1.8}/>{t('heroTag')}</span>
      <h2>{t('heroTitle')}</h2>
      <p>{preview?t('heroPreview'):t('heroDescription')}</p>
      <Link href={preview?loginHref:'/admin/drivers'} className="bq-console-hero-action">
       {preview?t('signInToManage'):t('openDrivers')}<ArrowUpRight size={18} strokeWidth={1.75}/>
      </Link>
     </div>
     <svg className="bq-console-hero-art" viewBox="0 0 480 330" fill="none" aria-hidden="true">
      <ellipse cx="311" cy="158" rx="215" ry="93" transform="rotate(-31 311 158)" stroke="currentColor" strokeOpacity=".22"/>
      <ellipse cx="311" cy="158" rx="170" ry="122" transform="rotate(36 311 158)" stroke="currentColor" strokeOpacity=".13"/>
      <path d="M61 240C107 81 232 42 340 98C421 140 448 241 365 287C281 330 170 300 129 276" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 10"/>
      <circle cx="340" cy="98" r="8" fill="var(--accent)" stroke="#17181C" strokeWidth="5"/>
      <circle cx="365" cy="287" r="8" fill="var(--accent)" stroke="#17181C" strokeWidth="5"/>
      <circle className="bq-console-orbit-dot" cx="61" cy="240" r="6" fill="var(--accent)"/>
     </svg>
     <span className="bq-console-hero-corner">BQ / 01</span>
    </section>

    <section className="bq-console-stats" aria-labelledby="bq-console-stats-heading">
     <div className="bq-console-section-heading">
      <div><h2 id="bq-console-stats-heading">{t('statsTitle')}</h2><p>{preview?t('statsPreviewNote'):t('statsNote')}</p></div>
      <span className="bq-console-section-mark"><span className="bq-console-section-mark-dot"/>{preview?t('previewLabel'):t('liveLabel')}</span>
     </div>
     <div className="bq-console-stat-grid">
      {[
       {id:'drivers',icon:CarFront,label:'totalDrivers',count:stats.drivers},
       {id:'active',icon:ShieldCheck,label:'activeDrivers',count:stats.activeDrivers},
       {id:'partners',icon:Handshake,label:'partnerCount',count:stats.partners},
       {id:'orders',icon:PackageCheck,label:'orderCount',count:stats.orders}
      ].map(({id,icon:Icon,label,count})=><article className="bq-console-stat" key={id}>
       <div className="bq-console-stat-top"><Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span>0{id==='drivers'?'1':id==='active'?'2':id==='partners'?'3':'4'}</span></div>
       <strong className="bq-console-stat-value">{fmt(count)}</strong>
       <p>{t(label as keyof typeof textByLocale)}</p>
      </article>)}
     </div>
     {!preview&&Object.values(stats).some(value=>value===null)&&<p className="bq-console-unavailable">{t('noStatsHint')}</p>}
    </section>

    <div className="bq-console-two-col">
     <section className="bq-console-panel" aria-labelledby="bq-console-quick-title">
      <div className="bq-console-section-heading">
       <div><h2 id="bq-console-quick-title">{t('quickTitle')}</h2><p>{t('quickSubtitle')}</p></div>
      </div>
      <Link className="bq-console-driver-row" href={preview?loginHref:'/admin/drivers'}>
       <span className="bq-console-driver-icon"><CarFront size={24} strokeWidth={1.65}/></span>
       <span className="bq-console-driver-copy"><strong>{t('drivers')}</strong><span>{t('driversDescription')}</span></span>
       <span className="bq-console-driver-arrow"><ArrowRight size={20}/></span>
      </Link>
      <div className="bq-console-quick-note"><ShieldCheck size={16}/><span>{t('foundationText')}</span></div>
     </section>

     <section className="bq-console-panel" aria-labelledby="bq-console-recent-title">
      <div className="bq-console-section-heading">
       <div><h2 id="bq-console-recent-title">{t('activityTitle')}</h2><p>{t('activitySubtitle')}</p></div>
       {!preview&&<Link href="/admin/drivers" className="bq-console-inline-link">{t('seeDrivers')}<ArrowUpRight size={15}/></Link>}
      </div>
      {recentDrivers.length&&!preview? <div className="bq-console-recent-list">
       {recentDrivers.map(driver=><div key={driver.id} className="bq-console-recent-driver">
        <span className="bq-console-recent-icon"><CarFront size={18}/></span>
        <span className="bq-console-recent-names"><strong>{driver.first} {driver.last}</strong><small>{driver.region}</small></span>
        <span className={'bq-console-driver-status'+(driver.active?' is-active':'')}>{driver.active?t('active'):t('inactive')}</span>
       </div>)}
      </div>:<div className="bq-console-empty">
       <span className="bq-console-empty-icon"><CarFront size={25} strokeWidth={1.5}/></span>
       <strong>{t('emptyTitle')}</strong><p>{preview?t('previewEmpty'):t('emptyText')}</p>
      </div>}
     </section>
    </div>

    <section className="bq-console-roadmap" aria-labelledby="bq-console-roadmap-title">
     <div className="bq-console-section-heading">
      <div><h2 id="bq-console-roadmap-title">{t('moduleTitle')}</h2><p>{t('moduleSubtitle')}</p></div>
     </div>
     <div className="bq-console-roadmap-grid">
      {upcomingCards.map(({id,icon:Icon,title,desc})=><article className="bq-console-roadmap-item" key={id}>
       <span className="bq-console-roadmap-icon"><Icon size={21} strokeWidth={1.65}/></span>
       <div><strong>{t(title)}</strong><p>{t(desc)}</p></div>
       <span className="bq-console-roadmap-soon">{t('soon')}</span>
      </article>)}
     </div>
    </section>
    <footer className="bq-console-footer"><span>© BIR QADAM 2026</span><span>CONTROL CENTER · UZBEKISTAN</span></footer>
   </div>
  </div>
 </main>;
}
