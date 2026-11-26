'use client';

import {useEffect,useMemo,useRef,useState, type FormEvent} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {CarFront,Check,ChevronRight,Edit3,Plus,Search,Trash2,UsersRound,X,Menu,LayoutDashboard,ShoppingBag,Handshake,MapPinned,Wallet,PackageCheck,ShieldCheck,LogOut,LockKeyhole,RefreshCw,Megaphone,ClipboardList} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import MediaPicker from '../../components/MediaPicker';
import {UZ_REGIONS} from '../../lib/uzbekistan-locations';
import '../admin-dashboard.css';

type Driver={id:string;first:string;last:string;phone:string;region:string;make:string;model:string;plate:string;city:boolean;intercity:boolean;active:boolean;vehiclePhotoUrl?:string|null};
type Draft=Omit<Driver,'id'|'active'|'vehiclePhotoUrl'>;
const blank:Draft={first:'',last:'',phone:'',region:'',make:'',model:'',plate:'',city:true,intercity:false};
const copy={
 title:{ru:'Водители',uz:'Haydovchilar',en:'Drivers'},
 description:{ru:'Добавление и управление водителями',uz:'Haydovchilarni qo‘shish va boshqarish',en:'Add and manage drivers'},
 back:{ru:'Центр управления',uz:'Boshqaruv markazi',en:'Control center'},
 add:{ru:'Добавить водителя',uz:'Haydovchi qo‘shish',en:'Add driver'},
 demo:{ru:'Защищённый доступ',uz:'Himoyalangan kirish',en:'Restricted access'},
 demoNote:{ru:'Водителей создаёт и активирует только администратор. После сохранения данные хранятся в базе BIR QADAM.',uz:'Haydovchilarni faqat administrator qo‘shadi va faollashtiradi. Saqlangandan keyin ma’lumotlar BIR QADAM bazasida saqlanadi.',en:'Only administrators can add and activate drivers. Saved records are stored in the BIR QADAM database.'},
 search:{ru:'Поиск по имени, телефону или авто',uz:'Ism, telefon yoki mashina bo‘yicha izlash',en:'Search name, phone or vehicle'},
 empty:{ru:'Водителей пока нет',uz:'Hozircha haydovchilar yo‘q',en:'No drivers yet'},
 emptyHint:{ru:'Нажмите «Добавить водителя», чтобы проверить форму.',uz:'Formani ko‘rish uchun «Haydovchi qo‘shish» tugmasini bosing.',en:'Select “Add driver” to preview the form.'},
 nothing:{ru:'Ничего не найдено',uz:'Hech narsa topilmadi',en:'No results found'},
 first:{ru:'Имя',uz:'Ism',en:'First name'},
 last:{ru:'Фамилия',uz:'Familiya',en:'Last name'},
 phone:{ru:'Телефон',uz:'Telefon',en:'Phone'},
 region:{ru:'Регион работы',uz:'Ish hududi',en:'Working region'},
 regionSelect:{ru:'Выберите область',uz:'Viloyatni tanlang',en:'Select a region'},
 make:{ru:'Марка',uz:'Marka',en:'Make'},
 model:{ru:'Модель',uz:'Model',en:'Model'},
 plate:{ru:'Госномер',uz:'Davlat raqami',en:'License plate'},
 rides:{ru:'Тип поездок',uz:'Safar turi',en:'Ride type'},
 city:{ru:'По городу',uz:'Shahar ichida',en:'City'},
 intercity:{ru:'Междугородние',uz:'Shaharlararo',en:'Intercity'},
 newTitle:{ru:'Новый водитель',uz:'Yangi haydovchi',en:'New driver'},
 carPhoto:{ru:'Фото автомобиля',uz:'Avtomobil surati',en:'Vehicle photo'},
 carPhotoHint:{ru:'Выберите одну фотографию машины с телефона или компьютера. До 1 МБ после оптимизации. Фото доступно только администраторам.',uz:'Telefon yoki kompyuterdan avtomobilning bitta rasmini tanlang. Hajmi 1 MB gacha. Suratni faqat administratorlar ko‘radi.',en:'Select one vehicle photo from your phone or computer, up to 1 MB after optimization. Only admins can view it.'},
 carPhotoUnavailable:{ru:'Загрузка фотографий включится после безопасного обновления базы данных. Пока можно сохранить водителя без фото.',uz:'Rasm yuklash maʼlumotlar bazasi yangilangach yoqiladi. Haydovchini hozircha rasmsiz saqlash mumkin.',en:'Photo uploads will be enabled after the database update. You can still save the driver without a photo.'},
 carPhotoRemove:{ru:'Удалить фото машины',uz:'Mashina suratini o‘chirish',en:'Remove vehicle photo'},
 photoSaveError:{ru:'Данные водителя сохранены, но фото загрузить не удалось. Вы можете повторить попытку.',uz:'Haydovchi ma’lumotlari saqlandi, ammo surat yuklanmadi. Qayta urinib ko‘ring.',en:'Driver saved, but the photo upload failed. You can retry.'},
 photoDeleteError:{ru:'Не удалось удалить фото машины.',uz:'Avtomobil suratini o‘chirib bo‘lmadi.',en:'Could not remove vehicle photo.'},
 editTitle:{ru:'Редактировать водителя',uz:'Haydovchini tahrirlash',en:'Edit driver'},
 save:{ru:'Сохранить',uz:'Saqlash',en:'Save'},
 cancel:{ru:'Отмена',uz:'Bekor qilish',en:'Cancel'},
 edit:{ru:'Изменить',uz:'Tahrirlash',en:'Edit'},
 remove:{ru:'Удалить',uz:'O‘chirish',en:'Remove'},
 removeQuestion:{ru:'Удалить водителя? Доступ будет отключён, история изменений сохранится.',uz:'Haydovchi o‘chirilsinmi? Kirish to‘xtatiladi va tarix saqlanadi.',en:'Delete this driver? Access ends and audit history remains.'},
 error:{ru:'Заполните имя, фамилию, регион и автомобиль. Телефон — 9 цифр Узбекистана (+998), госномер — минимум 6 символов. Выберите тип поездок.',uz:'Ism, familiya, viloyat va mashina ma’lumotlarini to‘ldiring. Telefon: +998 va 9 ta raqam, davlat raqami kamida 6 ta belgi. Safar turini tanlang.',en:'Complete name, region and vehicle. Phone must be an Uzbek 9-digit number (+998), plate at least 6 characters. Select a ride type.'},
 active:{ru:'Активен',uz:'Faol',en:'Active'},
 inactive:{ru:'Отключён',uz:'O‘chirilgan',en:'Disabled'},
 activate:{ru:'Активировать',uz:'Faollashtirish',en:'Activate'},
 deactivate:{ru:'Отключить',uz:'O‘chirish',en:'Disable'},
 state:{ru:'Доступ водителя',uz:'Haydovchi holati',en:'Driver access'},
 stateHint:{ru:'После добавления водитель по умолчанию отключён. Только администратор может разрешить работу.',uz:'Yangi haydovchi dastlab o‘chirilgan bo‘ladi. Faqat administrator ruxsat beradi.',en:'New drivers start disabled. Only an administrator can enable them.'},
 all:{ru:'Все',uz:'Barchasi',en:'All'},
 activeFilter:{ru:'Активные',uz:'Faollar',en:'Active'},
 inactiveFilter:{ru:'Отключённые',uz:'O‘chirilganlar',en:'Disabled'},
 statusHint:{ru:'Новый водитель отключён до отдельной активации администратором.',uz:'Yangi haydovchi administrator faollashtirmaguncha o‘chirilgan bo‘ladi.',en:'New drivers remain disabled until an administrator activates them.'},
 total:{ru:'Всего',uz:'Jami',en:'Total'},
 preview:{ru:'Доступ к данным ограничен администраторами',uz:'Ma’lumotlar faqat administratorlar uchun',en:'Records are restricted to administrators'},
 logout:{ru:'Выйти',uz:'Chiqish',en:'Sign out'},
 loading:{ru:'Загрузка водителей…',uz:'Haydovchilar yuklanmoqda…',en:'Loading drivers…'},
 network:{ru:'Не удалось связаться с сервером. Проверьте базу данных и подключение.',uz:'Serverga ulanish imkonsiz. Ma’lumotlar bazasini tekshiring.',en:'Could not reach the server. Check the database connection.'},
 duplicate:{ru:'Водитель с таким номером уже существует.',uz:'Bu telefon raqamli haydovchi mavjud.',en:'A driver with this phone already exists.'},
 overview:{ru:'Обзор',uz:'Umumiy ko‘rinish',en:'Overview'},
 categories:{ru:'Все направления',uz:'Barcha yo‘nalishlar',en:'All services'},
 partners:{ru:'Партнёры',uz:'Hamkorlar',en:'Partners'},
 applications:{ru:'Заявки партнёров',uz:'Hamkorlik arizalari',en:'Partner applications'},
 classifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 orders:{ru:'Заказы',uz:'Buyurtmalar',en:'Orders'},
 regions:{ru:'Регионы',uz:'Hududlar',en:'Regions'},
 finances:{ru:'Финансы',uz:'Moliya',en:'Finance'},
 workingSpace:{ru:'Рабочее пространство',uz:'Ish maydoni',en:'Workspace'},
 management:{ru:'Управление',uz:'Boshqaruv',en:'Management'},
 soon:{ru:'Позже',uz:'Tez orada',en:'Soon'},
 menu:{ru:'Открыть меню',uz:'Menyuni ochish',en:'Open menu'},
 closeMenu:{ru:'Закрыть меню',uz:'Menyuni yopish',en:'Close menu'},
 login:{ru:'Войти',uz:'Kirish',en:'Sign in'},
 demoLabel:{ru:'Предпросмотр дизайна',uz:'Dizayn namoyishi',en:'Design preview'},
 demoEmpty:{ru:'В демо нет данных водителей. Для управления нужен вход администратора.',uz:'Namoyishda haydovchilar ma’lumotlari yo‘q. Boshqarish uchun administrator bo‘lib kiring.',en:'Driver records are not shown in the preview. Sign in as an admin to manage them.'},
 activeHeading:{ru:'Активных водителей',uz:'Faol haydovchilar',en:'Active drivers'},
 inactiveHeading:{ru:'Отключённых',uz:'O‘chirilganlar',en:'Disabled drivers'},
 refresh:{ru:'Обновить список',uz:'Ro‘yxatni yangilash',en:'Refresh list'},
 refreshError:{ru:'Не удалось обновить список.',uz:'Ro‘yxatni yangilab bo‘lmadi.',en:'Could not refresh the list.'},
 searchLabel:{ru:'Поиск водителей',uz:'Haydovchilarni qidirish',en:'Search drivers'},
 noResultsHint:{ru:'Попробуйте изменить поиск или фильтр.',uz:'Qidiruv yoki filtrni o‘zgartiring.',en:'Try another search or filter.'},
 driverNotice:{ru:'Водителей регистрирует только администрация. Новый водитель неактивен, пока администратор не разрешит ему работать.',uz:'Haydovchilarni faqat administrator ro‘yxatdan o‘tkazadi. Yangi haydovchi tasdiqlanmaguncha faol bo‘lmaydi.',en:'Only administrators register drivers. New drivers stay disabled until approved.'}

} as const;
type Key=keyof typeof copy;

export function AdminDriverLink(){
 const {locale}=useLanguage();
 return <Link className="admin-drivers-shortcut" href="/admin/drivers"><span className="admin-drivers-shortcut-icon"><CarFront size={22} aria-hidden="true"/></span><span><strong>{copy.title[locale]}</strong><small>{copy.description[locale]}</small></span><ChevronRight size={19} aria-hidden="true"/></Link>;
}

export default function AdminDrivers({preview=false}:{preview?:boolean}){
 const {locale}=useLanguage();
 const t=(key:Key)=>copy[key][locale];
 const [drivers,setDrivers]=useState<Driver[]>([]);
 const [vehiclePhotosEnabled,setVehiclePhotosEnabled]=useState(false);
 const [search,setSearch]=useState('');
 const [filter,setFilter]=useState<'all'|'active'|'inactive'>('all');
 const [editing,setEditing]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState<Draft>(blank);
 const [vehicleFiles,setVehicleFiles]=useState<File[]>([]);
 const [existingVehiclePhotoUrl,setExistingVehiclePhotoUrl]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [networkError,setNetworkError]=useState('');
 const [removing,setRemoving]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(!preview);
 const [drawerOpen,setDrawerOpen]=useState(false);
 const [refreshing,setRefreshing]=useState(false);
 const menuButtonRef=useRef<HTMLButtonElement>(null);
 const closeMenuRef=useRef<HTMLButtonElement>(null);
 async function reload(){
  const response=await fetch('/api/admin/drivers',{cache:'no-store',credentials:'same-origin'});
  if(response.status===401){window.location.assign('/admin/login');return;}
  if(!response.ok)throw new Error('Server unavailable');
  const result=await response.json() as {data:Driver[];vehiclePhotosEnabled?:boolean};
  setDrivers(result.data);setVehiclePhotosEnabled(result.vehiclePhotosEnabled===true);
  setNetworkError('');
 }
 useEffect(()=>{
  if(preview)return;
  let cancelled=false;
  fetch('/api/admin/drivers',{cache:'no-store',credentials:'same-origin'})
   .then(async response=>{if(response.status===401){window.location.assign('/admin/login');return null;}if(!response.ok)throw new Error('Server unavailable');return response.json() as Promise<{data:Driver[];vehiclePhotosEnabled?:boolean}>;})
   .then(result=>{if(!cancelled&&result){setDrivers(result.data);setVehiclePhotosEnabled(result.vehiclePhotosEnabled===true)}})
   .catch(()=>{if(!cancelled)setNetworkError('connection');})
   .finally(()=>{if(!cancelled)setLoading(false);});
  return()=>{cancelled=true;};
 },[preview]);
 useEffect(()=>{
  if(!preview&&new URLSearchParams(window.location.search).get('create')==='1'){
   setDraft({...blank});setVehicleFiles([]);setExistingVehiclePhotoUrl(null);
   setEditing(null);setError('');setOpen(true);
  }
 },[preview]);
 useEffect(()=>{if(!open)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!busy)setOpen(false);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[open,busy]);
 useEffect(()=>{
  if(!drawerOpen)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  closeMenuRef.current?.focus();
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){setDrawerOpen(false);menuButtonRef.current?.focus();}};
  window.addEventListener('keydown',onKey);
  return()=>{window.removeEventListener('keydown',onKey);document.body.style.overflow=old};
 },[drawerOpen]);
 const visible=useMemo(()=>drivers.filter(driver=>(filter==='all'||(filter==='active'?driver.active:!driver.active))&&[driver.first,driver.last,driver.phone,driver.make,driver.model,driver.plate].some(value=>value.toLowerCase().includes(search.toLowerCase().trim()))),[drivers,search,filter]);
 const activeCount=drivers.filter(driver=>driver.active).length;
 const regionName=(id:string)=>UZ_REGIONS.find(region=>region.id===id)?.[locale]||'—';
 const update=(key:keyof Draft,value:string|boolean)=>{setDraft(current=>({...current,[key]:value}));setError('');};
 const startAdd=()=>{setDraft({...blank});setVehicleFiles([]);setExistingVehiclePhotoUrl(null);setEditing(null);setError('');setOpen(true);setRemoving(null);};
 const startEdit=(driver:Driver)=>{const {id,active,vehiclePhotoUrl,...rest}=driver;setDraft({...rest});setVehicleFiles([]);setExistingVehiclePhotoUrl(vehiclePhotoUrl??null);setEditing(id);setError('');setOpen(true);setRemoving(null);};
 async function mutate(url:string,method:'POST'|'PUT'|'PATCH'|'DELETE',data?:object){
  const response=await fetch(url,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},...(data?{body:JSON.stringify(data)}:{})});
  if(response.status===401){window.location.assign('/admin/login');throw new Error('Unauthorized');}
  if(response.status===409)throw new Error('duplicate');
  if(!response.ok)throw new Error('server');
  const payload=await response.json().catch(()=>({})) as {id?:string};
  await reload();
  return payload;
 }
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const digits=draft.phone.replace(/\D/g,'');
  const phoneValid=/^(998)?\d{9}$/.test(digits);
  if(draft.first.trim().length<2||draft.last.trim().length<2||!phoneValid||!UZ_REGIONS.some(r=>r.id===draft.region)||draft.make.trim().length<2||!draft.model.trim()||draft.plate.replace(/[\s-]/g,'').length<6||!draft.city&&!draft.intercity){setError(t('error'));return;}
  const normalized:Draft={...draft,first:draft.first.trim(),last:draft.last.trim(),phone:'+998'+digits.slice(-9),make:draft.make.trim(),model:draft.model.trim(),plate:draft.plate.trim().toUpperCase()};
  setBusy(true);setError('');
  try{
   const result=await mutate(editing?'/api/admin/drivers/'+editing:'/api/admin/drivers',editing?'PUT':'POST',normalized);
   const id=editing||result.id;
   if(!id)throw Error('server');
   setEditing(id);setDraft(normalized);
   if(vehicleFiles.length){
    if(!vehiclePhotosEnabled)throw Error('photo');
    const form=new FormData();form.append('photo',vehicleFiles[0],vehicleFiles[0].name);
    const photo=await fetch('/api/admin/drivers/'+id+'/photo',{
     method:'PUT',credentials:'same-origin',headers:{'X-BQ-Admin':'1'},body:form
    });
    if(!photo.ok)throw Error('photo');
    await reload();
   }
   setVehicleFiles([]);setOpen(false);setEditing(null);
  }catch(e){setError(e instanceof Error&&e.message==='duplicate'?t('duplicate'):
   e instanceof Error&&e.message==='photo'?t('photoSaveError'):t('network'));}
  finally{setBusy(false);}
 };
 const removeVehiclePhoto=async()=>{
  if(!editing||busy)return;
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/admin/drivers/'+editing+'/photo',{
    method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}
   });
   if(!response.ok)throw Error('remove');
   setExistingVehiclePhotoUrl(null);setVehicleFiles([]);
   await reload();
  }catch{setError(t('photoDeleteError'))}finally{setBusy(false)}
 };
 const changeStatus=async(driver:Driver)=>{
  setBusy(true);setNetworkError('');
  try{await mutate('/api/admin/drivers/'+driver.id,'PATCH',{active:!driver.active});}
  catch{setNetworkError('connection');}
  finally{setBusy(false);}
 };
 const remove=async(id:string)=>{
  setBusy(true);setNetworkError('');
  try{await mutate('/api/admin/drivers/'+id,'DELETE');setRemoving(null);}
  catch{setNetworkError('connection');}
  finally{setBusy(false);}
 };
 const logout=async()=>{
  if(busy)return;
  setBusy(true);
  try{
   const response=await fetch('/api/admin/session',{method:'DELETE',headers:{'X-BQ-Admin':'1'},credentials:'same-origin'});
   if(!response.ok)throw Error('logout');
   window.location.assign('/admin/login');
  }catch{setNetworkError('connection');setBusy(false)}
 };
 const refreshList=async()=>{
  if(preview||refreshing)return;
  setRefreshing(true);
  try{await reload()}catch{setNetworkError('connection')}
  finally{setRefreshing(false)}
 };
 return <main className="bq-console bq-console-drivers">
  {drawerOpen&&<button className="bq-console-mobile-shade" type="button" aria-label={t('closeMenu')} onClick={()=>setDrawerOpen(false)}/>}
  <aside className={'bq-console-sidebar'+(drawerOpen?' is-open':'')} aria-label={t('management')}>
   <div className="bq-console-brand-row">
    <Link href="/" className="bq-console-logo" aria-label="BIR QADAM">
     <Image className="bq-console-logo-day" src="/brand/bir-qadam-horizontal.svg" alt="BIR QADAM" width={172} height={27} priority unoptimized/>
     <Image className="bq-console-logo-night" src="/brand/bir-qadam-horizontal-inverse.svg" alt="" width={172} height={27} aria-hidden="true" unoptimized/>
    </Link>
    <button type="button" ref={closeMenuRef} className="bq-console-close-menu" aria-label={t('closeMenu')} onClick={()=>{setDrawerOpen(false);menuButtonRef.current?.focus()}}><X size={19}/></button>
   </div>
   <div className="bq-console-sidebar-subbrand"><span className="bq-console-tiny-dot"/>{t('back')}</div>
   <nav className="bq-console-nav">
    <p className="bq-console-nav-caption">{t('workingSpace')}</p>
    <Link className="bq-console-nav-link" href={preview?'/admin/demo':'/admin'}><LayoutDashboard size={19}/>{t('overview')}</Link>
    <Link className="bq-console-nav-link" href="/admin/orders"><PackageCheck size={19}/>{locale==='ru'?'Заказы':locale==='uz'?'Buyurtmalar':'Orders'}</Link>
    <Link className="bq-console-nav-link is-active" href={preview?'/admin/demo/drivers':'/admin/drivers'} aria-current="page"><CarFront size={19}/>{t('title')}</Link>
    <Link className="bq-console-nav-link" href={preview?'/admin/demo/partners':'/admin/partners'}><Handshake size={19}/>{t('partners')}</Link>
    <Link className="bq-console-nav-link" href={preview?'/admin/demo/applications':'/admin/applications'}><ClipboardList size={19}/>{t('applications')}</Link>
    <Link className="bq-console-nav-link" href={preview?'/admin/demo/classifieds':'/admin/classifieds'}><Megaphone size={19}/>{t('classifieds')}</Link>
    <Link className="bq-console-nav-link" href={preview?'/admin/demo#bq-console-services':'/admin#bq-console-services'}><ShoppingBag size={19}/>{t('categories')}</Link>
    {!preview&&<>
     <p className="bq-console-nav-caption bq-console-nav-caption-second">{t('management')}</p>
     <Link className="bq-console-nav-link" href="/admin/access"><UsersRound size={19}/><span>{locale==='ru'?'Администраторы и регионы':locale==='uz'?'Administratorlar va hududlar':'Admins and regions'}</span></Link>
     <Link className="bq-console-nav-link" href="/admin/settings"><ShieldCheck size={19}/><span>{locale==='ru'?'Настройки':locale==='uz'?'Sozlamalar':'Settings'}</span></Link>
    </>}
   </nav>
   <div className="bq-console-sidebar-bottom">
    <div className="bq-console-sidebar-security"><ShieldCheck size={19}/><span>{preview?t('demoLabel'):t('demo')}</span></div>
    <div className="bq-console-profile"><span className="bq-console-avatar">BQ</span><span className="bq-console-profile-detail"><strong>BIR QADAM</strong><small>{t('back')}</small></span></div>
   </div>
  </aside>
  <div className="bq-console-main">
   <header className="bq-console-topbar">
    <div className="bq-console-topbar-start">
     <button ref={menuButtonRef} className="bq-console-hamburger" type="button" aria-label={t('menu')} aria-expanded={drawerOpen} onClick={()=>setDrawerOpen(true)}><Menu size={21}/></button>
     <div className="bq-console-breadcrumb"><Link href={preview?'/admin/demo':'/admin'}>{t('overview')}</Link><ChevronRight size={15}/><strong>{t('title')}</strong></div>
    </div>
    <div className="bq-console-topbar-actions">
     {!preview&&<button type="button" className="bq-console-refresh" disabled={refreshing} title={t('refresh')} aria-label={t('refresh')} onClick={refreshList}><RefreshCw size={18} className={refreshing?'is-spinning':undefined}/></button>}
     
     {preview?<Link className="bq-console-top-login" href="/admin/login"><LockKeyhole size={16}/><span>{t('login')}</span></Link>:
      <button type="button" className="bq-console-top-login" onClick={logout} disabled={busy}><LogOut size={16}/><span>{t('logout')}</span></button>}
    </div>
   </header>
   <div className="bq-admin-drivers">
    <div className="bq-admin-drivers-shell">
   <div className="bq-admin-drivers-head">
    <div><div className="bq-admin-drivers-kicker">{t('back')}</div><h1>{t('title')}</h1><p>{t('description')}</p></div>
    {preview?<Link className="bq-admin-drivers-add" href="/admin/login"><LockKeyhole size={17}/>{t('login')}</Link>:
     <button className="bq-admin-drivers-add" type="button" onClick={startAdd} disabled={busy||loading}><Plus size={18} aria-hidden="true"/>{t('add')}</button>}
   </div>
   <div className="bq-admin-drivers-summary" aria-label={t('state')}>
    <div className="bq-admin-drivers-summary-item"><CarFront size={19}/><strong>{preview?'—':drivers.length}</strong><span>{t('total')}</span></div>
    <div className="bq-admin-drivers-summary-item"><Check size={19}/><strong>{preview?'—':activeCount}</strong><span>{t('activeHeading')}</span></div>
    <div className="bq-admin-drivers-summary-item"><ShieldCheck size={19}/><strong>{preview?'—':drivers.length-activeCount}</strong><span>{t('inactiveHeading')}</span></div>
   </div>
   <div className="bq-admin-drivers-notice"><UsersRound size={19} aria-hidden="true"/><p>{preview?t('demoEmpty'):t('driverNotice')}</p></div>
   {networkError&&<p className="bq-admin-drivers-error" role="alert">{t('network')}</p>}
   <section className="bq-admin-drivers-list" aria-label={t('title')}>
    <div className="bq-admin-drivers-toolbar"><span className="bq-admin-drivers-count">{t('searchLabel')}</span><label className="bq-admin-drivers-search"><Search size={17} aria-hidden="true"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('search')} aria-label={t('search')}/></label></div>
    <div className="bq-admin-drivers-filters" aria-label={t('state')}>{([['all','all',drivers.length],['active','activeFilter',activeCount],['inactive','inactiveFilter',drivers.length-activeCount]] as const).map(([value,label,count])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{t(label)} <span>{count}</span></button>)}</div>
    {loading?<div className="bq-admin-drivers-empty"><strong>{t('loading')}</strong></div>:visible.length===0?<div className="bq-admin-drivers-empty"><CarFront size={27} aria-hidden="true"/><strong>{preview?t('demoEmpty'):search||filter!=='all'?t('nothing'):t('empty')}</strong>{!preview&&(search||filter!=='all'?<p>{t('noResultsHint')}</p>:<p>{t('emptyHint')}</p>)}</div>:<div className="bq-admin-drivers-rows">{visible.map(driver=><div className="bq-admin-drivers-row" key={driver.id}>
     <div className="bq-admin-drivers-avatar">{driver.vehiclePhotoUrl?<img src={driver.vehiclePhotoUrl} alt={t('carPhoto')+' · '+driver.make+' '+driver.model} loading="lazy"/>:<CarFront size={20} aria-hidden="true"/>}</div>
     <div className="bq-admin-drivers-person"><strong>{driver.first} {driver.last}</strong><span>{driver.phone} · {regionName(driver.region)}</span><small>{driver.make} {driver.model} · {driver.plate}</small></div>
     <div className="bq-admin-drivers-tags"><span className={'bq-admin-drivers-status '+(driver.active?'is-active':'is-disabled')}>{driver.active?t('active'):t('inactive')}</span>{driver.city&&<span>{t('city')}</span>}{driver.intercity&&<span>{t('intercity')}</span>}</div>
     <div className="bq-admin-drivers-row-actions">
      {removing===driver.id?<div className="bq-admin-drivers-confirm"><small>{t('removeQuestion')}</small><button type="button" disabled={busy} onClick={()=>remove(driver.id)}>{t('remove')}</button><button type="button" disabled={busy} onClick={()=>setRemoving(null)}>{t('cancel')}</button></div>:<><button className="bq-admin-drivers-status-button" disabled={busy} type="button" onClick={()=>changeStatus(driver)} title={driver.active?t('deactivate'):t('activate')} aria-label={(driver.active?t('deactivate'):t('activate'))+' '+driver.first}>{driver.active?t('deactivate'):t('activate')}</button><button type="button" disabled={busy} onClick={()=>startEdit(driver)} aria-label={t('edit')+' '+driver.first} title={t('edit')}><Edit3 size={17}/></button><button type="button" disabled={busy} onClick={()=>setRemoving(driver.id)} aria-label={t('remove')+' '+driver.first} title={t('remove')}><Trash2 size={17}/></button></>}
     </div>
    </div>)}</div>}
   </section>
   <p className="bq-admin-drivers-foot">{preview?t('demoLabel'):t('preview')}</p>
    </div>
   </div>
  </div>
  {open&&!preview&&<div className="bq-admin-drivers-overlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setOpen(false);}}>
   <section className="bq-admin-drivers-dialog" role="dialog" aria-modal="true" aria-labelledby="bq-add-driver-title">
    <div className="bq-admin-drivers-dialog-head"><h2 id="bq-add-driver-title">{editing?t('editTitle'):t('newTitle')}</h2><button type="button" disabled={busy} onClick={()=>setOpen(false)} aria-label={t('cancel')}><X size={20}/></button></div>
    <form onSubmit={submit} className="bq-admin-drivers-form">
     <div className="bq-admin-drivers-pair">
      <label>{t('first')}<input autoFocus required autoComplete="off" value={draft.first} onChange={e=>update('first',e.target.value)} maxLength={70}/></label>
      <label>{t('last')}<input required autoComplete="off" value={draft.last} onChange={e=>update('last',e.target.value)} maxLength={70}/></label>
     </div>
     <label>{t('phone')}<input type="tel" required value={draft.phone} onChange={e=>update('phone',e.target.value)} placeholder="+998 90 123 45 67" maxLength={22}/></label>
     <label>{t('region')}<select required value={draft.region} onChange={e=>update('region',e.target.value)}><option value="">{t('regionSelect')}</option>{UZ_REGIONS.map(region=><option key={region.id} value={region.id}>{region[locale]}</option>)}</select></label>
     <div className="bq-admin-drivers-pair">
      <label>{t('make')}<input required value={draft.make} onChange={e=>update('make',e.target.value)} placeholder="Chevrolet" maxLength={50}/></label>
      <label>{t('model')}<input required value={draft.model} onChange={e=>update('model',e.target.value)} placeholder="Cobalt" maxLength={50}/></label>
     </div>
     <label>{t('plate')}<input required value={draft.plate} onChange={e=>update('plate',e.target.value)} placeholder="01 A 123 BC" maxLength={16}/></label>
     <fieldset><legend>{t('rides')}</legend><label><input type="checkbox" checked={draft.city} onChange={e=>update('city',e.target.checked)}/>{t('city')}</label><label><input type="checkbox" checked={draft.intercity} onChange={e=>update('intercity',e.target.checked)}/>{t('intercity')}</label></fieldset>
     <section className="bq-driver-device-photo">
      <h3>{t('carPhoto')}</h3><p>{t('carPhotoHint')}</p>
      {existingVehiclePhotoUrl&&<div className="bq-driver-existing-photo">
       <img src={existingVehiclePhotoUrl} alt={draft.make+' '+draft.model}/>
       <button type="button" disabled={busy} onClick={()=>void removeVehiclePhoto()}>{t('carPhotoRemove')}</button>
      </div>}
      {vehiclePhotosEnabled?<MediaPicker title={t('carPhoto')} max={1} files={vehicleFiles} onChange={setVehicleFiles} locale={locale} compact/>:
       <p role="note">{t('carPhotoUnavailable')}</p>}
     </section>
     {!editing&&<p className="bq-admin-drivers-access-note">{t('statusHint')}</p>}
     {error&&<p className="bq-admin-drivers-error" role="alert">{error}</p>}
     <div className="bq-admin-drivers-dialog-actions"><button type="button" disabled={busy} onClick={()=>setOpen(false)}>{t('cancel')}</button><button type="submit" disabled={busy}><Check size={17} aria-hidden="true"/>{t('save')}</button></div>
    </form>
   </section>
  </div>}
 </main>;
}
