'use client';

import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {usePathname,useRouter} from 'next/navigation';
import {
 ClipboardList,Home,Handshake,CarFront,PackageCheck,ShoppingBag,Wallet,CalendarDays,Bell,RotateCcw,ShieldCheck,LockKeyhole,MoreHorizontal,ChevronRight,
 LogOut,X,Smartphone,Check,Monitor,Sun,Moon,Palette as PaletteIcon, Megaphone,Settings2,MapPinned,ArrowLeft,RefreshCw
} from 'lucide-react';
import {useLanguage} from '../components/Language';
import {useAppearance,PALETTES,type Palette,type AppearanceMode} from '../components/AppearanceProvider';
import './admin-mobile-frame.css';

type Capabilities={
 role:'super_admin'|'admin';
 canManagePartners:boolean;
 canReviewApplications:boolean;
 canManageDrivers:boolean;
 canManageClassifieds:boolean;
 canManageAccess:boolean;
};
type InstallPrompt=Event & {
 prompt:()=>Promise<void>;
 userChoice:Promise<{outcome:'accepted'|'dismissed'}>;
};
const words={
 uz:{
  orders:'Buyurtmalar',home:'Bosh sahifa',partners:'Hamkorlar',applications:'Arizalar',drivers:'Haydovchilar',
  finance:'Moliya',income:'Hudud daromadi',terms:'Tariflar va muddatlar',telegramCheck:'Telegram tekshiruvi',refunds:'Pul qaytarish',categories:'Barcha yo‘nalishlar',access:'Ruxsatlar',more:'Boshqa',classifieds:'E’lonlar',super:'Bosh administrator',
  admin:'Administrator',menu:'BIR QADAM boshqaruvi',close:'Yopish',
  languages:'Til',appearance:'Ko‘rinish',colors:'Rang',light:'Yorug‘',dark:'Tungi',system:'Avto',
  logout:'Chiqish',logoutError:'Chiqish imkonsiz. Qayta urinib ko‘ring.',
  install:'Telefonga o‘rnatish',installHelp:'Brauzerning ulashish yoki menyu tugmasini bosing va «Bosh ekranga qo‘shish»ni tanlang.',
  installUnavailable:'Brauzerdan «Bosh ekranga qo‘shish»ni tanlang.',installed:'Ilova o‘rnatilgan.',
  protected:'Xavfsiz sessiya, server tekshiruvi',goToSite:'Mijozlar saytiga',refresh:'Yangilash',security:'Hisob xavfsizligi',settings:'Sozlamalar',territories:'Hududlar',workspace:'Ish bo‘limlari',profile:'Profil',preferences:'Til va ko‘rinish',
 },
 ru:{
  orders:'Заказы',home:'Главная',partners:'Партнёры',applications:'Заявки',drivers:'Водители',
  finance:'Финансы',income:'Доход региона',terms:'Тарифы и сроки',telegramCheck:'Проверка Telegram',refunds:'Возвраты',categories:'Все направления',access:'Доступ',more:'Ещё',classifieds:'Объявления',super:'Главный администратор',
  admin:'Администратор',menu:'Управление BIR QADAM',close:'Закрыть',
  languages:'Язык',appearance:'Оформление',colors:'Цвет',light:'Светлая',dark:'Тёмная',system:'Авто',
  logout:'Выйти',logoutError:'Не удалось выйти. Повторите попытку.',
  install:'Установить на телефон',installHelp:'Откройте меню браузера (или «Поделиться» на iPhone) и выберите «Добавить на экран Домой».',
  installUnavailable:'В меню браузера выберите «Добавить на главный экран».',installed:'Приложение уже установлено.',
  protected:'Защищённая сессия, проверка прав на сервере',goToSite:'Сайт для клиентов',refresh:'Обновить',security:'Безопасность аккаунта',settings:'Настройки',territories:'Регионы и доступ',workspace:'Рабочие разделы',profile:'Профиль',preferences:'Язык и оформление',
 },
 en:{
  orders:'Orders',home:'Home',partners:'Partners',applications:'Requests',drivers:'Drivers',
  finance:'Finances',income:'Regional income',terms:'Rates and terms',telegramCheck:'Telegram check',refunds:'Refunds',categories:'All services',access:'Access',more:'More',classifieds:'Classifieds',super:'Platform administrator',
  admin:'Administrator',menu:'BIR QADAM control',close:'Close',
  languages:'Language',appearance:'Appearance',colors:'Color',light:'Light',dark:'Dark',system:'Auto',
  logout:'Sign out',logoutError:'Could not sign out. Please try again.',
  install:'Install on your phone',installHelp:'Open the browser menu (or Share on iPhone) and choose Add to Home Screen.',
  installUnavailable:'Choose Add to Home Screen from the browser menu.',installed:'This app is already installed.',
  protected:'Secure session, server-enforced access',goToSite:'Customer website',refresh:'Refresh',security:'Account security',settings:'Settings',territories:'Regions & access',workspace:'Workspaces',profile:'Profile',preferences:'Language and appearance',
 }
} as const;

export default function AdminMobileFrame({children}:{children:ReactNode}){
 const pathname=usePathname()||'';
 const router=useRouter();
 const {locale,setLocale}=useLanguage();
 const {palette,setPalette,setCustomEnabled,mode,setMode}=useAppearance();
 const t=words[locale];
 const isPublic=pathname==='/admin/login'||pathname.startsWith('/admin/demo');
 const [capabilities,setCapabilities]=useState<Capabilities|null>(null);
 const [expiringCount,setExpiringCount]=useState(0);
 const [menu,setMenu]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [installPrompt,setInstallPrompt]=useState<InstallPrompt|null>(null);
 const [standalone,setStandalone]=useState(false);
 const closeRef=useRef<HTMLButtonElement>(null);

 useEffect(()=>{
  if(isPublic){setCapabilities(null);setMenu(false);return;}
  const controller=new AbortController();
  // Retain the previously verified menu across route changes to prevent sidebar
  // flicker. Each protected page and API still validates the session itself.
  fetch('/api/admin/capabilities',{credentials:'same-origin',cache:'no-store',signal:controller.signal})
   .then(async response=>{
    // A definite 401/403 revokes menu access. Temporary connection errors
    // should not make the sidebar disappear while changing pages.
    if(response.status===401||response.status===403){
     if(!controller.signal.aborted)setCapabilities(null);
     return;
    }
    if(!response.ok)throw Error('Capability service temporarily unavailable');
    const result=await response.json();
    if(result?.role!=='super_admin'&&result?.role!=='admin'){
     if(!controller.signal.aborted)setCapabilities(null);
     return;
    }
    if(!controller.signal.aborted)setCapabilities(result as Capabilities);
   })
   .catch(()=>{
    // Keep last confirmed navigation on transport/5xx/JSON errors; every
    // protected page and mutation independently checks authorization.
   });
  return()=>controller.abort();
 },[pathname,isPublic]);

 useEffect(()=>{
  const m=window.matchMedia('(display-mode: standalone)');
  const detect=()=>setStandalone(m.matches||(window.navigator as Navigator&{standalone?:boolean}).standalone===true);
  detect();
  m.addEventListener('change',detect);
  const onInstall=(event:Event)=>{
   event.preventDefault();
   setInstallPrompt(event as InstallPrompt);
  };
  window.addEventListener('beforeinstallprompt',onInstall);
  return()=>{
   m.removeEventListener('change',detect);
   window.removeEventListener('beforeinstallprompt',onInstall);
  };
 },[]);

 useEffect(()=>{
  if(!menu)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  closeRef.current?.focus();
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMenu(false);setError(false);}};
  document.addEventListener('keydown',escape);
  return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',escape);};
 },[menu]);

 const logout=async()=>{
  if(busy)return;
  setBusy(true);setError(false);
  try{
   const response=await fetch('/api/admin/session',{
    method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}
   });
   if(!response.ok)throw Error('Logout rejected');
   setCapabilities(null);
   window.location.replace('/admin/login');
  }catch{
   setError(true);setBusy(false);
  }
 };
 const install=async()=>{
  if(!installPrompt)return;
  try{
   await installPrompt.prompt();
   await installPrompt.userChoice;
   setInstallPrompt(null);
  }catch{setInstallPrompt(null);}
 };
 const closeMenu=useCallback(()=>{setMenu(false);setError(false);},[]);
 const tabs=capabilities?[
  {id:'home',href:'/admin',label:t.home,Icon:Home,show:true},
  {id:'partners',href:'/admin/partners',label:t.partners,Icon:Handshake,show:capabilities.canManagePartners},
  {id:'applications',href:'/admin/applications',label:t.applications,Icon:ClipboardList,show:capabilities.canReviewApplications},
  {id:'drivers',href:'/admin/drivers',label:t.drivers,Icon:CarFront,show:capabilities.canManageDrivers},
  {id:'access',href:'/admin/access',label:t.access,Icon:ShieldCheck,show:capabilities.canManageAccess},
 ].filter(tab=>tab.show):[];


 const active=(href:string)=>pathname===href||(href!=='/admin'&&pathname.startsWith(href+'/'));
 // Dashboard owns its own sidebar. Every other authenticated admin page gets
 // this same persistent navigation so switching sections never "loses" the menu.
 // Driver workspace already renders its own desktop/mobile sidebar.
 // Do not nest a second frame navigation around it.
 const sectionPage=!isPublic;
 useEffect(()=>{
  if(isPublic||!capabilities?.canManagePartners){setExpiringCount(0);return}
  const controller=new AbortController();
  fetch('/api/admin/partner-terms',{cache:'no-store',credentials:'same-origin',signal:controller.signal})
   .then(r=>{if(!r.ok)throw Error('unavailable');return r.json() as Promise<{data:{trialEndsAt:string|null}[]}>})
   .then(data=>setExpiringCount(data.data.filter(x=>x.trialEndsAt&&new Date(x.trialEndsAt).getTime()-Date.now()<=7*86400000).length))
   .catch(()=>{});
  return ()=>controller.abort();
 },[pathname,isPublic,capabilities?.canManagePartners]);
 // Keep the same order and destinations as the overview and driver workspaces.
 const sideLinks=capabilities?[
  {href:'/admin',label:t.home,Icon:Home,show:true},
  {href:'/admin/orders',label:t.orders,Icon:PackageCheck,show:capabilities.canManagePartners},
  {href:'/admin/drivers',label:t.drivers,Icon:CarFront,show:capabilities.canManageDrivers},
  {href:'/admin/partners',label:t.partners,Icon:Handshake,show:capabilities.canManagePartners},
  {href:'/admin/applications',label:t.applications,Icon:ClipboardList,show:capabilities.canReviewApplications},
  {href:'/admin/classifieds',label:t.classifieds,Icon:Megaphone,show:capabilities.canManageClassifieds},
  {href:'/admin/directions',label:t.categories,Icon:ShoppingBag,show:true},
  {href:'/admin/partner-terms',label:t.terms,Icon:CalendarDays,show:capabilities.canManagePartners},
  {href:'/admin/my-income',label:t.income,Icon:Wallet,show:capabilities.canManagePartners&&capabilities.role!=='super_admin'},
  {href:'/admin/finance',label:t.finance,Icon:Wallet,show:capabilities.role==='super_admin'},
  {href:'/admin/refunds',label:t.refunds,Icon:RotateCcw,show:capabilities.role==='super_admin'},
  {href:'/admin/access',label:t.access,Icon:ShieldCheck,show:capabilities.canManageAccess},
  {href:'/admin/partner-auth-setup',label:t.telegramCheck,Icon:LockKeyhole,show:capabilities.role==='super_admin'},
  {href:'/admin/settings',label:t.settings,Icon:Settings2,show:true}
 ].filter(item=>item.show):[];
 return <div className={'bq-admin-mobile-frame'+(capabilities&&!isPublic?' has-mobile-dock':'')}>
  <div className={'bq-admin-mobile-content'+(sectionPage&&capabilities?' has-section-sidebar bq-admin-unified':'')}>
   {sectionPage&&capabilities&&<aside className="bq-admin-desktop-sidebar" aria-label={t.menu}>
    <Link href="/admin" className="bq-admin-desktop-brand">
     <Image src="/brand/bir-qadam-horizontal-inverse.svg" alt="BIR QADAM" width={172} height={28} unoptimized/>
    </Link>
    <span className="bq-admin-desktop-caption"><ShieldCheck size={14}/>{capabilities.role==='super_admin'?t.super:t.admin}</span>
    <p className="bq-admin-desktop-heading">{t.workspace}</p>
    <nav className="bq-admin-desktop-nav" aria-label={t.workspace}>
     {sideLinks.map(({href,label,Icon})=><Link href={href} key={href}
      className={'bq-admin-desktop-link'+(active(href)?' is-active':'')}
      aria-current={active(href)?'page':undefined}>
      <Icon size={18} strokeWidth={1.75}/><span>{label}</span>
     </Link>)}
    </nav>
    <div className="bq-admin-desktop-footer"><span className="bq-admin-desktop-caption">{capabilities.role==='super_admin'?t.super:t.admin}</span></div>
   </aside>}
   <div className={sectionPage&&capabilities?'bq-admin-section-page':'bq-admin-page-plain'}>
    {sectionPage&&capabilities&&<header className="bq-admin-unified-topbar">
     <div className="bq-admin-unified-location"><span>BIR QADAM</span><ChevronRight size={15}/><strong>{sideLinks.find(link=>link.href===pathname)?.label??t.home}</strong></div>
     <div className="bq-admin-unified-actions">
      {capabilities.canManagePartners&&<Link className="bq-admin-unified-icon" href="/admin/partner-terms" aria-label={t.terms} title={t.terms}><Bell size={18}/>{expiringCount>0&&<span style={{fontSize:11,fontWeight:800}}>{expiringCount}</span>}</Link>}
      <Link className="bq-admin-unified-icon" href="/admin/settings" aria-label={t.settings}><Settings2 size={18}/></Link>
      <button className="bq-admin-unified-icon" type="button" onClick={()=>router.refresh()} aria-label={t.refresh}><RefreshCw size={18}/></button>
      <button className="bq-admin-unified-exit" type="button" disabled={busy} onClick={logout}><LogOut size={17}/>{t.logout}</button>
     </div>
    </header>}
    {children}
   </div>
  </div>
  {capabilities&&!isPublic&&<>
   <nav className="bq-admin-mobile-dock" aria-label={t.menu}>
    <div className="bq-admin-mobile-dock-scroll">
     {tabs.map(({id,href,label,Icon})=><Link href={href} key={id}
       className={'bq-admin-mobile-item'+(active(href)?' is-active':'')}
       aria-current={active(href)?'page':undefined}>
       <span className="bq-admin-mobile-symbol"><Icon size={20} strokeWidth={1.8}/></span>
       <span className="bq-admin-mobile-item-label">{label}</span>
      </Link>)}
     <button type="button" className={'bq-admin-mobile-item'+(menu?' is-active':'')}
       onClick={()=>{setMenu(true);setError(false);}} aria-label={t.more} aria-expanded={menu} aria-haspopup="dialog">
      <span className="bq-admin-mobile-symbol"><MoreHorizontal size={21}/></span>
      <span className="bq-admin-mobile-item-label">{t.more}</span>
     </button>
    </div>
   </nav>
   {menu&&<>
    <button type="button" className="bq-admin-mobile-backdrop" aria-label={t.close} onClick={closeMenu}/>
    <section className="bq-admin-mobile-sheet" role="dialog" aria-modal="true" aria-label={t.menu}>
     <div className="bq-admin-mobile-sheet-top">
      <div className="bq-admin-mobile-sheet-title">
       <span className="bq-admin-mobile-sheet-mark" aria-hidden="true"><Image src="/brand/bir-qadam-mark.svg" alt="" width={29} height={23} unoptimized/></span>
       <div><strong>{t.menu}</strong><small>{capabilities.role==='super_admin'?t.super:t.admin}</small></div>
      </div>
      <button type="button" className="bq-admin-mobile-close" aria-label={t.close} onClick={closeMenu} ref={closeRef}><X size={21}/></button>
     </div>
     <div className="bq-admin-mobile-profile-card">
      <span className="bq-admin-mobile-profile-icon"><ShieldCheck size={19}/></span>
      <div><small>{t.profile}</small><strong>{capabilities.role==='super_admin'?t.super:t.admin}</strong><span>{t.protected}</span></div>
     </div>
     <nav className="bq-admin-mobile-management" aria-label={t.workspace}>
      <h3>{t.workspace}</h3>
      {capabilities.canManagePartners&&<Link className="bq-admin-mobile-extra" href="/admin/partners" onClick={closeMenu}><Handshake size={18}/>{t.partners}<ChevronRight size={16}/></Link>}
      {capabilities.canReviewApplications&&<Link className="bq-admin-mobile-extra" href="/admin/applications" onClick={closeMenu}><ClipboardList size={18}/>{t.applications}<ChevronRight size={16}/></Link>}
      {capabilities.canManageDrivers&&<Link className="bq-admin-mobile-extra" href="/admin/drivers" onClick={closeMenu}><CarFront size={18}/>{t.drivers}<ChevronRight size={16}/></Link>}
      {capabilities.canManageClassifieds&&<Link className="bq-admin-mobile-extra" href="/admin/classifieds" onClick={closeMenu}><Megaphone size={18}/>{t.classifieds}<ChevronRight size={16}/></Link>}
      {capabilities.canManagePartners&&<Link className="bq-admin-mobile-extra" href="/admin/orders" onClick={closeMenu}><ClipboardList size={18}/>{t.orders}<ChevronRight size={16}/></Link>}
      {capabilities.canManageAccess&&<Link className="bq-admin-mobile-extra" href="/admin/access" onClick={closeMenu}><MapPinned size={18}/>{t.territories}<ChevronRight size={16}/></Link>}
     </nav>
     <div className="bq-admin-mobile-management bq-admin-mobile-account-links">
      <Link className="bq-admin-mobile-extra" href="/admin/settings" onClick={closeMenu}><Settings2 size={18}/>{t.settings}<ChevronRight size={16}/></Link>
      <Link className="bq-admin-mobile-extra" href="/" onClick={closeMenu}><Home size={18}/>{t.goToSite}<ChevronRight size={16}/></Link>
     </div>
     <details className="bq-admin-mobile-preferences">
      <summary><PaletteIcon size={18}/><span>{t.preferences}</span><ChevronRight size={17}/></summary>
      <div className="bq-admin-mobile-preferences-body">
       <div className="bq-admin-mobile-section"><strong>{t.languages}</strong>
        <div className="bq-admin-mobile-segments" role="group" aria-label={t.languages}>
         {(['uz','ru','en'] as const).map(l=><button type="button" key={l} aria-pressed={locale===l}
          onClick={()=>setLocale(l)}>{l.toUpperCase()}</button>)}
        </div>
       </div>
       <div className="bq-admin-mobile-section"><strong>{t.appearance}</strong>
        <div className="bq-admin-mobile-segments" role="group" aria-label={t.appearance}>
         {([{id:'light',label:t.light,Icon:Sun},{id:'dark',label:t.dark,Icon:Moon},{id:'system',label:t.system,Icon:Monitor}] as const).map(({id,label,Icon})=>
          <button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id as AppearanceMode)}><Icon size={15}/>{label}</button>)}
        </div>
       </div>
       <div className="bq-admin-mobile-section"><strong><PaletteIcon size={16}/>{t.colors}</strong>
        <div className="bq-admin-mobile-colors" role="group" aria-label={t.colors}>
         {(Object.keys(PALETTES) as Palette[]).map(key=><button type="button" key={key}
          style={{backgroundColor:PALETTES[key]}} aria-label={key}
          aria-pressed={palette===key} onClick={()=>{setPalette(key);setCustomEnabled(false);}}>
          {palette===key&&<Check size={17}/>}</button>)}
        </div>
       </div>
      </div>
     </details>
     {!standalone&&<details className="bq-admin-mobile-install-details">
      <summary><Smartphone size={18}/><span>{t.install}</span><ChevronRight size={16}/></summary>
      <div className="bq-admin-mobile-install">
       <Smartphone size={20}/><div><strong>{t.install}</strong><small>{t.installHelp}</small></div>
       {installPrompt&&<button type="button" onClick={()=>void install()}>{t.install}</button>}
      </div>
     </details>}
     {error&&<p className="bq-admin-mobile-error" role="alert">{t.logoutError}</p>}
     <button type="button" className="bq-admin-mobile-logout" onClick={()=>void logout()} disabled={busy}>
      <LogOut size={19}/>{t.logout}</button>
    </section>
   </>}
  </>}
 </div>;
}
