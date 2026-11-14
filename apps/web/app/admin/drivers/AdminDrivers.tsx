'use client';

import {useEffect,useMemo,useState, type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,CarFront,Check,ChevronRight,Edit3,Plus,Search,Trash2,UsersRound,X} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import {UZ_REGIONS} from '../../lib/uzbekistan-locations';

type Driver={id:string;first:string;last:string;phone:string;region:string;make:string;model:string;plate:string;city:boolean;intercity:boolean;active:boolean};
type Draft=Omit<Driver,'id'|'active'>;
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
} as const;
type Key=keyof typeof copy;

export function AdminDriverLink(){
 const {locale}=useLanguage();
 return <Link className="admin-drivers-shortcut" href="/admin/drivers"><span className="admin-drivers-shortcut-icon"><CarFront size={22} aria-hidden="true"/></span><span><strong>{copy.title[locale]}</strong><small>{copy.description[locale]}</small></span><ChevronRight size={19} aria-hidden="true"/></Link>;
}

export default function AdminDrivers(){
 const {locale}=useLanguage();
 const t=(key:Key)=>copy[key][locale];
 const [drivers,setDrivers]=useState<Driver[]>([]);
 const [search,setSearch]=useState('');
 const [filter,setFilter]=useState<'all'|'active'|'inactive'>('all');
 const [editing,setEditing]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState<Draft>(blank);
 const [error,setError]=useState('');
 const [networkError,setNetworkError]=useState('');
 const [removing,setRemoving]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 async function reload(){
  const response=await fetch('/api/admin/drivers',{cache:'no-store',credentials:'same-origin'});
  if(response.status===401){window.location.assign('/admin/login');return;}
  if(!response.ok)throw new Error('Server unavailable');
  const result=await response.json() as {data:Driver[]};
  setDrivers(result.data);
  setNetworkError('');
 }
 useEffect(()=>{
  let cancelled=false;
  fetch('/api/admin/drivers',{cache:'no-store',credentials:'same-origin'})
   .then(async response=>{if(response.status===401){window.location.assign('/admin/login');return null;}if(!response.ok)throw new Error('Server unavailable');return response.json() as Promise<{data:Driver[]}>;})
   .then(result=>{if(!cancelled&&result)setDrivers(result.data);})
   .catch(()=>{if(!cancelled)setNetworkError('connection');})
   .finally(()=>{if(!cancelled)setLoading(false);});
  return()=>{cancelled=true;};
 },[]);
 useEffect(()=>{if(!open)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!busy)setOpen(false);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[open,busy]);
 const visible=useMemo(()=>drivers.filter(driver=>(filter==='all'||(filter==='active'?driver.active:!driver.active))&&[driver.first,driver.last,driver.phone,driver.make,driver.model,driver.plate].some(value=>value.toLowerCase().includes(search.toLowerCase().trim()))),[drivers,search,filter]);
 const activeCount=drivers.filter(driver=>driver.active).length;
 const regionName=(id:string)=>UZ_REGIONS.find(region=>region.id===id)?.[locale]||'—';
 const update=(key:keyof Draft,value:string|boolean)=>{setDraft(current=>({...current,[key]:value}));setError('');};
 const startAdd=()=>{setDraft({...blank});setEditing(null);setError('');setOpen(true);setRemoving(null);};
 const startEdit=(driver:Driver)=>{const {id,active,...rest}=driver;setDraft({...rest});setEditing(id);setError('');setOpen(true);setRemoving(null);};
 async function mutate(url:string,method:'POST'|'PUT'|'PATCH'|'DELETE',data?:object){
  const response=await fetch(url,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},...(data?{body:JSON.stringify(data)}:{})});
  if(response.status===401){window.location.assign('/admin/login');throw new Error('Unauthorized');}
  if(response.status===409)throw new Error('duplicate');
  if(!response.ok)throw new Error('server');
  await reload();
 }
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const digits=draft.phone.replace(/\D/g,'');
  const phoneValid=/^(998)?\d{9}$/.test(digits);
  if(draft.first.trim().length<2||draft.last.trim().length<2||!phoneValid||!UZ_REGIONS.some(r=>r.id===draft.region)||draft.make.trim().length<2||!draft.model.trim()||draft.plate.replace(/[\s-]/g,'').length<6||!draft.city&&!draft.intercity){setError(t('error'));return;}
  const normalized:Draft={...draft,first:draft.first.trim(),last:draft.last.trim(),phone:'+998'+digits.slice(-9),make:draft.make.trim(),model:draft.model.trim(),plate:draft.plate.trim().toUpperCase()};
  setBusy(true);setError('');
  try{await mutate(editing?'/api/admin/drivers/'+editing:'/api/admin/drivers',editing?'PUT':'POST',normalized);setOpen(false);setEditing(null);}
  catch(e){setError(e instanceof Error&&e.message==='duplicate'?t('duplicate'):t('network'));}
  finally{setBusy(false);}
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
  setBusy(true);
  try{await fetch('/api/admin/session',{method:'DELETE',headers:{'X-BQ-Admin':'1'},credentials:'same-origin'});window.location.assign('/admin/login');}
  catch{setNetworkError('connection');setBusy(false);}
 };
 return <main className="bq-admin-drivers">
  <div className="bq-admin-drivers-shell">
   <header className="bq-admin-drivers-top">
    <Link href="/admin" className="bq-admin-drivers-back"><ArrowLeft size={17} aria-hidden="true"/>{t('back')}</Link>
    <div className="bq-admin-drivers-top-actions"><span className="bq-admin-drivers-demo">{t('demo')}</span><button type="button" onClick={logout} disabled={busy} className="bq-admin-drivers-logout">{t('logout')}</button></div>
   </header>
   <div className="bq-admin-drivers-head">
    <div><div className="bq-admin-drivers-kicker">BIR QADAM / HQ</div><h1>{t('title')}</h1><p>{t('description')}</p></div>
    <button className="bq-admin-drivers-add" type="button" onClick={startAdd} disabled={busy||loading}><Plus size={18} aria-hidden="true"/>{t('add')}</button>
   </div>
   <div className="bq-admin-drivers-notice"><UsersRound size={20} aria-hidden="true"/><p>{t('demoNote')}</p></div>
   {networkError&&<p className="bq-admin-drivers-error" role="alert">{t('network')}</p>}
   <section className="bq-admin-drivers-list" aria-label={t('title')}>
    <div className="bq-admin-drivers-toolbar"><span className="bq-admin-drivers-count">{t('total')}: {drivers.length}</span><label className="bq-admin-drivers-search"><Search size={17} aria-hidden="true"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('search')} aria-label={t('search')}/></label></div>
    <div className="bq-admin-drivers-filters" aria-label={t('state')}>{([['all','all',drivers.length],['active','activeFilter',activeCount],['inactive','inactiveFilter',drivers.length-activeCount]] as const).map(([value,label,count])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{t(label)} <span>{count}</span></button>)}</div>
    {loading?<div className="bq-admin-drivers-empty"><strong>{t('loading')}</strong></div>:visible.length===0?<div className="bq-admin-drivers-empty"><CarFront size={27} aria-hidden="true"/><strong>{search?t('nothing'):t('empty')}</strong>{!search&&<p>{t('emptyHint')}</p>}</div>:<div className="bq-admin-drivers-rows">{visible.map(driver=><div className="bq-admin-drivers-row" key={driver.id}>
     <div className="bq-admin-drivers-avatar"><CarFront size={20} aria-hidden="true"/></div>
     <div className="bq-admin-drivers-person"><strong>{driver.first} {driver.last}</strong><span>{driver.phone} · {regionName(driver.region)}</span><small>{driver.make} {driver.model} · {driver.plate}</small></div>
     <div className="bq-admin-drivers-tags"><span className={'bq-admin-drivers-status '+(driver.active?'is-active':'is-disabled')}>{driver.active?t('active'):t('inactive')}</span>{driver.city&&<span>{t('city')}</span>}{driver.intercity&&<span>{t('intercity')}</span>}</div>
     <div className="bq-admin-drivers-row-actions">
      {removing===driver.id?<div className="bq-admin-drivers-confirm"><small>{t('removeQuestion')}</small><button type="button" disabled={busy} onClick={()=>remove(driver.id)}>{t('remove')}</button><button type="button" disabled={busy} onClick={()=>setRemoving(null)}>{t('cancel')}</button></div>:<><button className="bq-admin-drivers-status-button" disabled={busy} type="button" onClick={()=>changeStatus(driver)} title={driver.active?t('deactivate'):t('activate')} aria-label={(driver.active?t('deactivate'):t('activate'))+' '+driver.first}>{driver.active?t('deactivate'):t('activate')}</button><button type="button" disabled={busy} onClick={()=>startEdit(driver)} aria-label={t('edit')+' '+driver.first} title={t('edit')}><Edit3 size={17}/></button><button type="button" disabled={busy} onClick={()=>setRemoving(driver.id)} aria-label={t('remove')+' '+driver.first} title={t('remove')}><Trash2 size={17}/></button></>}
     </div>
    </div>)}</div>}
   </section>
   <p className="bq-admin-drivers-foot">{t('preview')}</p>
  </div>
  {open&&<div className="bq-admin-drivers-overlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setOpen(false);}}>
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
     {!editing&&<p className="bq-admin-drivers-access-note">{t('statusHint')}</p>}
     {error&&<p className="bq-admin-drivers-error" role="alert">{error}</p>}
     <div className="bq-admin-drivers-dialog-actions"><button type="button" disabled={busy} onClick={()=>setOpen(false)}>{t('cancel')}</button><button type="submit" disabled={busy}><Check size={17} aria-hidden="true"/>{t('save')}</button></div>
    </form>
   </section>
  </div>}
 </main>;
}
