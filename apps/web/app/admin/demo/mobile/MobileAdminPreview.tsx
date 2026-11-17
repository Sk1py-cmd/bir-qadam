'use client';

import {useCallback,useRef,useState} from 'react';
import type {UIEvent,KeyboardEvent} from 'react';
import Link from 'next/link';
import {
 ArrowLeft,ArrowRight,BarChart3,Building2,ChevronLeft,ChevronRight,
 ClipboardList,Handshake,LayoutGrid,MapPinned,ShieldCheck,SlidersHorizontal,
 UsersRound,CarFront,CheckCircle2,LockKeyhole
} from 'lucide-react';
import {useLanguage} from '../../../components/Language';
import SettingsMenu from '../../../components/SettingsMenu';
import './mobile-preview.css';

type Role='super'|'admin';
const modules=[
 {id:'overview',Icon:BarChart3,super:true,admin:true},
 {id:'partners',Icon:Handshake,super:true,admin:true},
 {id:'applications',Icon:ClipboardList,super:true,admin:true},
 {id:'drivers',Icon:CarFront,super:true,admin:false},
 {id:'access',Icon:ShieldCheck,super:true,admin:false},
 {id:'regions',Icon:MapPinned,super:true,admin:false},
] as const;
type SectionId=typeof modules[number]['id'];
const messages={
 ru:{
  demo:'ДЕМОНСТРАЦИЯ • БЕЗ РЕАЛЬНЫХ ДАННЫХ',
  headline:'Панель управления на телефоне',
  note:'Переключай роли и листай карточки пальцем. Это только дизайн — сохранение и управление здесь отключены.',
  super:'Super Admin',admin:'Администратор области',
  eyebrow:'BIR QADAM / УПРАВЛЕНИЕ',national:'Весь Узбекистан',regional:'Ваш регион',
  welcome:'Всё под контролем.',regionalWelcome:'Рабочее пространство области.',
  introSuper:'Управление платформой и доступом для всех регионов.',
  introAdmin:'Только назначенные регионы и разрешённые разделы.',
  stats:'Обзор показателей',metric1:'Активные партнёры',metric2:'Новые заявки',
  metric3:'Заказы',metric4:'Водители',hidden:'Показатели появятся после подключения базы.',
  modules:'Разделы',swipe:'Листайте влево →',counter:'Экран',
  overview:'Обзор',partners:'Партнёры',applications:'Заявки',
  drivers:'Водители',access:'Доступ',regions:'Регионы',
  sectionDescOverview:'Сводка по платформе и назначенным регионам.',
  sectionDescPartners:'Проверка компаний, карточки и предложения партнёров.',
  sectionDescApplications:'Заявки на подключение: проверка и решения.',
  sectionDescDrivers:'Управление водителями. Только для Super Admin.',
  sectionDescAccess:'Назначение регионов и прав администраторам.',
  sectionDescRegions:'Структура регионов Узбекистана и представительства.',
  noData:'Данных для демонстрации нет. Реальные записи не загружаются.',
  bottomHome:'Главная',bottomBusiness:'Партнёры',bottomApps:'Заявки',bottomMore:'Ещё',
  protected:'В настоящем кабинете все действия требуют входа и проверяются на сервере.',
  openLogin:'Вход в реальный кабинет',back:'К общей демонстрации',showcase:'Показ мобильного интерфейса',
 },
 uz:{
  demo:'NAMOYISH • HAQIQIY MA’LUMOTLARSIZ',
  headline:'Telefonda boshqaruv paneli',
  note:'Rollarni almashtiring va kartalarni suring. Bu faqat dizayn — boshqarish va saqlash o‘chirilgan.',
  super:'Super Admin',admin:'Viloyat administratori',
  eyebrow:'BIR QADAM / BOSHQARUV',national:'Butun O‘zbekiston',regional:'Sizning hududingiz',
  welcome:'Hammasi nazoratda.',regionalWelcome:'Hududingiz uchun ish maydoni.',
  introSuper:'Butun mamlakatdagi platforma va ruxsatlarni boshqarish.',
  introAdmin:'Faqat biriktirilgan hududlar va ruxsat etilgan bo‘limlar.',
  stats:'Ko‘rsatkichlar',metric1:'Faol hamkorlar',metric2:'Yangi arizalar',
  metric3:'Buyurtmalar',metric4:'Haydovchilar',hidden:'Ma’lumotlar baza ulangach ko‘rinadi.',
  modules:'Bo‘limlar',swipe:'Chapga suring →',counter:'Ekran',
  overview:'Umumiy',partners:'Hamkorlar',applications:'Arizalar',
  drivers:'Haydovchilar',access:'Ruxsatlar',regions:'Hududlar',
  sectionDescOverview:'Platforma va biriktirilgan hududlar bo‘yicha ko‘rsatkichlar.',
  sectionDescPartners:'Hamkorlarning sahifalari va takliflarini boshqarish.',
  sectionDescApplications:'Hamkorlik arizalarini ko‘rib chiqish.',
  sectionDescDrivers:'Haydovchilarni boshqarish. Faqat Super Admin uchun.',
  sectionDescAccess:'Administratorlarga hudud va huquqlarni biriktirish.',
  sectionDescRegions:'O‘zbekiston hududlari va vakolatxonalar.',
  noData:'Namoyishda haqiqiy yozuvlar yuklanmaydi.',
  bottomHome:'Bosh sahifa',bottomBusiness:'Hamkorlar',bottomApps:'Arizalar',bottomMore:'Yana',
  protected:'Haqiqiy kabinetda har bir amal xavfsiz sessiya va server orqali tekshiriladi.',
  openLogin:'Haqiqiy kabinetga kirish',back:'Boshqa namoyishlar',showcase:'Mobil interfeys namoyishi',
 },
 en:{
  demo:'PREVIEW • NO LIVE RECORDS',
  headline:'Admin dashboard on your phone',
  note:'Switch roles and swipe through cards. This is a visual preview only; actions and saving are disabled.',
  super:'Super Admin',admin:'Regional Admin',
  eyebrow:'BIR QADAM / ADMIN',national:'All Uzbekistan',regional:'Your region',
  welcome:'Everything in control.',regionalWelcome:'Your regional workspace.',
  introSuper:'Manage the nationwide platform and access for regional admins.',
  introAdmin:'Only assigned regions and permitted sections.',
  stats:'Overview',metric1:'Active partners',metric2:'New applications',
  metric3:'Orders',metric4:'Drivers',hidden:'Metrics appear when the database is connected.',
  modules:'Workspaces',swipe:'Swipe left →',counter:'Screen',
  overview:'Overview',partners:'Partners',applications:'Applications',
  drivers:'Drivers',access:'Access',regions:'Regions',
  sectionDescOverview:'A summary of the platform and assigned regions.',
  sectionDescPartners:'Review and manage partner pages and listings.',
  sectionDescApplications:'Review submitted partner applications.',
  sectionDescDrivers:'Driver management. Super Admin only.',
  sectionDescAccess:'Grant region and role permissions to administrators.',
  sectionDescRegions:'Regions of Uzbekistan and regional offices.',
  noData:'Live records are never loaded in this preview.',
  bottomHome:'Home',bottomBusiness:'Partners',bottomApps:'Requests',bottomMore:'More',
  protected:'Every action in the live console requires sign-in and server-side authorization.',
  openLogin:'Sign in to the real console',back:'Other demos',showcase:'Mobile interface preview',
 }
} as const;

export default function MobileAdminPreview(){
 const {locale}=useLanguage(),t=messages[locale];
 const [role,setRole]=useState<Role>('super');
 const [active,setActive]=useState(0);
 const slider=useRef<HTMLDivElement>(null);
 const available=modules.filter(module=>module[role]);
 const details=available[active]||available[0];
 const title=(id:SectionId)=>t[id];
 const description=(id:SectionId)=>({
  overview:t.sectionDescOverview,
  partners:t.sectionDescPartners,
  applications:t.sectionDescApplications,
  drivers:t.sectionDescDrivers,
  access:t.sectionDescAccess,
  regions:t.sectionDescRegions,
 })[id];
 const resetRole=(next:Role)=>{setRole(next);setActive(0);slider.current?.scrollTo({left:0,behavior:'auto'});};
 const go=useCallback((next:number)=>{
  const dest=(next+available.length)%available.length;
  const node=slider.current?.children.item(dest) as HTMLElement|null;
  if(node&&slider.current)slider.current.scrollTo({left:node.offsetLeft-slider.current.offsetLeft,behavior:'smooth'});
  setActive(dest);
 },[available.length]);
 const onScroll=(event:UIEvent<HTMLDivElement>)=>{
  const element=event.currentTarget;
  const scrollLeft=element.scrollLeft;
  let index=0,best=Infinity;
  Array.from(element.children).forEach((child,i)=>{
   const item=child as HTMLElement,delta=Math.abs(item.offsetLeft-element.offsetLeft-scrollLeft);
   if(delta<best){best=delta;index=i;}
  });
  setActive(index);
 };
 const onKey=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(event.target!==event.currentTarget)return;
  if(event.key==='ArrowRight'){event.preventDefault();go(active+1);}
  if(event.key==='ArrowLeft'){event.preventDefault();go(active-1);}
 };
 const navItems=[
  {id:'overview' as SectionId,label:t.bottomHome,Icon:LayoutGrid},
  {id:'partners' as SectionId,label:t.bottomBusiness,Icon:Handshake},
  {id:'applications' as SectionId,label:t.bottomApps,Icon:ClipboardList},
  {id:role==='super'?'access' as SectionId:'overview' as SectionId,label:t.bottomMore,Icon:SlidersHorizontal},
 ];
 return <main className="bq-am-demo">
  <div className="bq-am-container">
   <header className="bq-am-outer">
    <div>
     <Link href="/admin/demo" className="bq-am-back"><ArrowLeft size={16}/>{t.back}</Link>
     <div className="bq-am-eyebrow"><span/>{t.eyebrow}</div>
     <h1>{t.headline}</h1>
     <p>{t.note}</p>
    </div>
    <div className="bq-am-outer-controls"><SettingsMenu compact/></div>
   </header>
   <div className="bq-am-role-switch" role="group" aria-label={t.showcase}>
    <button type="button" aria-pressed={role==='super'} onClick={()=>resetRole('super')}>
     <ShieldCheck size={17}/>{t.super}
    </button>
    <button type="button" aria-pressed={role==='admin'} onClick={()=>resetRole('admin')}>
     <MapPinned size={17}/>{t.admin}
    </button>
   </div>
   <div className="bq-am-phone">
    <div className="bq-am-viewport">
     <div className="bq-am-phone-header">
      <div><span className="bq-am-brand">BIR QADAM</span><small>{role==='super'?t.national:t.regional}</small></div>
      <div className="bq-am-badge"><ShieldCheck size={16}/>{role==='super'?'SUPER ADMIN':'ADMIN'}</div>
     </div>
     <section className="bq-am-hero">
      <div className="bq-am-hero-chip">{role==='super'?t.super:t.admin}</div>
      <h2>{role==='super'?t.welcome:t.regionalWelcome}</h2>
      <p>{role==='super'?t.introSuper:t.introAdmin}</p>
      <span className="bq-am-hero-chevron"><ArrowRight size={19}/></span>
     </section>
     <section className="bq-am-metrics">
      <div className="bq-am-section-head"><h3>{t.stats}</h3><small>LIVE · —</small></div>
      <div className="bq-am-stat-grid">
       {[t.metric1,t.metric2,t.metric3,...(role==='super'?[t.metric4]:[])].map(label=>
        <div className="bq-am-stat" key={label}><strong>—</strong><span>{label}</span></div>)}
      </div>
     </section>
     <section className="bq-am-workspaces">
      <div className="bq-am-section-head"><h3>{t.modules}</h3><small>{t.swipe}</small></div>
      <div className="bq-am-track" ref={slider} onScroll={onScroll} onKeyDown={onKey}
        tabIndex={0} role="region" aria-roledescription="carousel" aria-label={t.showcase}>
       {available.map(({id,Icon},i)=>
        <article className="bq-am-slide" key={id} role="group" aria-roledescription="slide"
         aria-label={t.counter+' '+(i+1)+' / '+available.length}>
         <div className="bq-am-slide-icon"><Icon size={27} strokeWidth={1.7}/></div>
         <span className="bq-am-slide-number">{String(i+1).padStart(2,'0')} / {String(available.length).padStart(2,'0')}</span>
         <h4>{title(id)}</h4>
         <p>{description(id)}</p>
         <div className="bq-am-data-state"><CheckCircle2 size={17}/>{t.noData}</div>
        </article>
       )}
      </div>
      <div className="bq-am-pagination">
       <button type="button" aria-label="Previous" onClick={()=>go(active-1)}><ChevronLeft size={18}/></button>
       <div>{available.map((module,i)=><button key={module.id} type="button"
        aria-label={t.counter+' '+(i+1)} aria-pressed={i===active} className={i===active?'is-active':''}
        onClick={()=>go(i)}/>)}</div>
       <button type="button" aria-label="Next" onClick={()=>go(active+1)}><ChevronRight size={18}/></button>
      </div>
     </section>
     <div className="bq-am-bottom-safe"/>
    </div>
    <nav className="bq-am-demo-dock" aria-label={t.showcase}>
     {navItems.map(({id,label,Icon},i)=><button type="button" key={i} className={details?.id===id?'is-active':''}
      onClick={()=>go(Math.max(0,available.findIndex(item=>item.id===id)))}>
      <span><Icon size={20}/></span><small>{label}</small>
     </button>)}
    </nav>
   </div>
   <div className="bq-am-disclaimer">
    <LockKeyhole size={20}/>
    <div><p>{t.protected}</p><Link href="/admin/login">{t.openLogin}<ArrowRight size={16}/></Link></div>
   </div>
  </div>
 </main>;
}
