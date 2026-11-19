'use client';

import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {ArrowRight,Building2,Check,ChevronLeft,ClipboardCheck,Compass,KeyRound,MapPinned,ShieldCheck,UsersRound,X} from 'lucide-react';
import {useLanguage} from '../components/Language';
import {onboardingPhotos} from './onboarding-photos';
import './first-visit-slides.css';

type Role='client'|'admin'|'super_admin';
type Locale='uz'|'ru'|'en';
type Localized={uz:string;ru:string;en:string};
type Slide={heading:Localized;description:Localized;detail:Localized;icon:typeof Compass};

const slides:Record<Role,Slide[]>={
 client:[
  {icon:Compass,
   heading:{ru:'Всё нужное. В одном шаге.',uz:'Hammasi. Bir qadamda.',en:'Everything. One step away.'},
   description:{ru:'Такси, еда, магазины и услуги — в одном приложении.',uz:'Taksi, taom, do‘konlar va xizmatlar — bitta ilovada.',en:'Rides, food, shops and everyday services in one app.'},
   detail:{ru:'Откройте нужный раздел и начните пользоваться.',uz:'Kerakli bo‘limni oching va foydalaning.',en:'Explore a service to get started.'}},
  {icon:MapPinned,
   heading:{ru:'Поездки по городу.',uz:'Shahar bo‘ylab sayohatlar.',en:'Rides around town.'},
   description:{ru:'Находите такси и маршруты рядом с вами.',uz:'Yaqiningizdagi taksi va yo‘nalishlarni toping.',en:'Find nearby rides and routes.'},
   detail:{ru:'Предложения появляются по мере подключения партнёров.',uz:'Takliflar hamkorlar qo‘shilishi bilan paydo bo‘ladi.',en:'Offers appear as transport partners join.'}},
  {icon:Building2,
   heading:{ru:'Рестораны и магазины.',uz:'Restoranlar va do‘konlar.',en:'Restaurants and shops.'},
   description:{ru:'Выбирайте еду и находите нужные товары.',uz:'Taomlarni tanlang va kerakli mahsulotlarni toping.',en:'Discover food and find what you need.'},
   detail:{ru:'Проверяйте предложения в своём регионе.',uz:'Hududingizdagi takliflarni ko‘rib chiqing.',en:'Explore offers in your region.'}},
  {icon:KeyRound,
   heading:{ru:'Начните с BIR QADAM.',uz:'BIR QADAM bilan boshlang.',en:'Get started with BIR QADAM.'},
   description:{ru:'Откройте нужный сервис и пользуйтесь каждый день.',uz:'Kerakli xizmatni tanlang va har kuni foydalaning.',en:'Choose a service and make everyday life easier.'},
   detail:{ru:'Регион, язык и оформление можно менять в настройках.',uz:'Hudud, til va ko‘rinishni sozlamalarda o‘zgartirish mumkin.',en:'You can change region, language and theme in settings.'}}
 ],
 admin:[
  {icon:MapPinned,
   heading:{ru:'Ваш регион — ваше рабочее пространство',uz:'Hududingiz — ish maydoningiz',en:'Your region. Your workspace.'},
   description:{ru:'Работайте с партнёрами и предложениями своего региона.',uz:'Hududingizdagi hamkorlar va takliflar bilan ishlang.',en:'Work with partners and listings in your assigned region.'},
   detail:{ru:'Права доступа определяет руководство платформы.',uz:'Kirish huquqlarini platforma rahbariyati belgilaydi.',en:'Platform management assigns access rights.'}},
  {icon:Building2,
   heading:{ru:'Партнёры и услуги',uz:'Hamkorlar va xizmatlar',en:'Partners and services'},
   description:{ru:'Добавляйте и обновляйте информацию о местных компаниях и услугах.',uz:'Mahalliy kompaniyalar va xizmatlar ma’lumotlarini qo‘shing va yangilang.',en:'Add and update local business and service information.'},
   detail:{ru:'Публикуйте только проверенные данные.',uz:'Faqat tekshirilgan ma’lumotlarni joylang.',en:'Publish only verified information.'}},
  {icon:ClipboardCheck,
   heading:{ru:'Заявки и объявления',uz:'Arizalar va e’lonlar',en:'Applications and listings'},
   description:{ru:'Следите за заявками, проверяйте объявления и поддерживайте порядок в каталоге.',uz:'Arizalarni kuzating, e’lonlarni tekshiring va katalogni tartibga soling.',en:'Review applications and listings and keep the directory accurate.'},
   detail:{ru:'Управление доступно только в пределах ваших полномочий.',uz:'Boshqaruv faqat vakolatingiz doirasida mavjud.',en:'Actions are limited to your permissions.'}}
 ],
 super_admin:[
  {icon:Compass,
   heading:{ru:'Вся платформа — в одном месте',uz:'Butun platforma — bir joyda',en:'The whole platform in one place'},
   description:{ru:'Обзор направлений, регионов и работы BIR QADAM.',uz:'BIR QADAM xizmatlari, hududlari va faoliyatini ko‘rib chiqing.',en:'See BIR QADAM services, regions and operations.'},
   detail:{ru:'Здесь отображаются только доступные реальные данные.',uz:'Bu yerda faqat mavjud haqiqiy ma’lumotlar ko‘rsatiladi.',en:'Only available real data is shown here.'}},
  {icon:UsersRound,
   heading:{ru:'Регионы и администраторы',uz:'Hududlar va administratorlar',en:'Regions and administrators'},
   description:{ru:'Распределяйте зоны ответственности и контролируйте работу регионов.',uz:'Mas’uliyat hududlarini taqsimlang va hududlar faoliyatini nazorat qiling.',en:'Assign responsibilities and oversee regional operations.'},
   detail:{ru:'Настройка ролей должна соответствовать полномочиям сотрудников.',uz:'Rollar xodimlar vakolatlariga mos bo‘lishi kerak.',en:'Role settings must match each employee’s authority.'}},
  {icon:ShieldCheck,
   heading:{ru:'Контроль и безопасность',uz:'Nazorat va xavfsizlik',en:'Oversight and security'},
   description:{ru:'Проверяйте состояние платформы, партнёров и доступов.',uz:'Platforma, hamkorlar va kirish huquqlarini tekshiring.',en:'Review platform status, partners and access.'},
   detail:{ru:'Не передавайте свой пароль сотрудникам.',uz:'Parolingizni xodimlarga bermang.',en:'Never share your password with staff.'}}
 ]
};

const ui={
 skip:{ru:'Пропустить',uz:'O‘tkazib yuborish',en:'Skip'},
 back:{ru:'Назад',uz:'Orqaga',en:'Back'},
 next:{ru:'Далее',uz:'Davom etish',en:'Next'},
 start:{ru:'Открыть панель',uz:'Boshqaruvga o‘tish',en:'Open dashboard'},
 startClient:{ru:'Перейти к сервисам',uz:'Xizmatlarga o‘tish',en:'Explore services'},
 guide:{ru:'Знакомство с системой',uz:'Tizim bilan tanishuv',en:'Platform introduction'},
 roleClient:{ru:'Клиент',uz:'Mijoz',en:'Customer'},
 roleAdmin:{ru:'Администратор региона',uz:'Hudud administratori',en:'Regional administrator'},
 roleSuper:{ru:'Главный администратор',uz:'Bosh administrator',en:'Platform administrator'}
} satisfies Record<string,Localized>;

export default function FirstVisitSlides({role,accountId,replaySignal=0}:{role:Role;accountId:string;replaySignal?:number}){
 const {locale}=useLanguage();
 const [open,setOpen]=useState(false);
 const [index,setIndex]=useState(0);
 const closeRef=useRef<HTMLButtonElement>(null);
 const openedFrom=useRef<HTMLElement|null>(null);
 const dialogRef=useRef<HTMLElement>(null);
 const key='bq.firstVisit.v4.'+role+'.'+accountId;
 const setFinished=()=>{
  try{window.localStorage.setItem(key,'seen')}catch{/* Storage may be restricted. */}
  setOpen(false);setIndex(0);
 };
 useEffect(()=>{
  try{if(window.localStorage.getItem(key)!=='seen')setOpen(true)}catch{setOpen(true)}
 },[key]);
 useEffect(()=>{if(replaySignal>0){setIndex(0);setOpen(true)}},[replaySignal]);
 useEffect(()=>{
  if(!open)return;
  openedFrom.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  closeRef.current?.focus();
  const keydown=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();setFinished();return}
   if(e.key==='ArrowRight'){e.preventDefault();setIndex(i=>Math.min(i+1,slides[role].length-1));return}
   if(e.key==='ArrowLeft'){e.preventDefault();setIndex(i=>Math.max(i-1,0));return}
   if(e.key!=='Tab')return;
   const buttons=Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])')??[]);
   if(!buttons.length)return;
   const first=buttons[0];const last=buttons[buttons.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };
  document.addEventListener('keydown',keydown);
  return()=>{
   document.body.style.overflow=old;
   document.removeEventListener('keydown',keydown);
   if(openedFrom.current?.isConnected)openedFrom.current.focus();
  };
 // Modal effects attach while visible; state changes are handled by the button callbacks.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[open,key,role]);
 useEffect(()=>{
  if(!open)return;
  const next=onboardingPhotos[role][Math.min(index+1,slides[role].length-1)];
  if(next){const photo=new window.Image();photo.src=next}
 },[open,index,role]);

 if(!open)return null;
 const slide=slides[role][index];
 const Icon=slide.icon;
 const count=slides[role].length;
 const t=(item:Localized)=>item[locale as Locale];
 return <div className="bq-welcome-overlay" role="presentation">
  <section ref={dialogRef} role="dialog" aria-modal="true" aria-label={t(ui.guide)} className="bq-welcome-dialog">
   <div className="bq-welcome-image" role="img" aria-label={t(slide.heading)}
    style={{backgroundImage:`url("${onboardingPhotos[role][index]}")`}}/>
   <div className="bq-welcome-shade" aria-hidden="true"/>
   <header className="bq-welcome-top">
    <Image src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={173} height={27} unoptimized priority/>
    <button ref={closeRef} type="button" aria-label={t(ui.skip)} onClick={setFinished} className="bq-welcome-close"><X size={20}/></button>
   </header>
   <div className="bq-welcome-main">
    <div className="bq-welcome-role">{t(role==='client'?ui.roleClient:role==='admin'?ui.roleAdmin:ui.roleSuper)}</div>
    <div className="bq-welcome-body">
     <h2>{t(slide.heading)}</h2>
     <p>{t(slide.description)}</p>
    </div>
    <div className="bq-welcome-progress" aria-label={String(index+1)+' / '+count}>{slides[role].map((_,i)=>
     <button key={i} type="button" className={i===index?'is-active':''} onClick={()=>setIndex(i)} aria-current={i===index?'step':undefined} aria-label={String(i+1)+' / '+count}/>)}</div>
    <div className="bq-welcome-actions">
     <button type="button" className="bq-welcome-secondary" onClick={()=>index===0?setFinished():setIndex(i=>i-1)}>
      {index===0?t(ui.skip):<><ChevronLeft size={18}/>{t(ui.back)}</>}</button>
     <button type="button" className="bq-welcome-next" onClick={()=>index===count-1?setFinished():setIndex(i=>i+1)}>
      {t(index===count-1?(role==='client'?ui.startClient:ui.start):ui.next)}<ArrowRight size={19}/>
     </button>
    </div>
   </div>
  </section>
 </div>;
}
