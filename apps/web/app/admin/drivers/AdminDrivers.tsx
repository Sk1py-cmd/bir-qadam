'use client';

import {useEffect,useMemo,useState, type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,CarFront,Check,ChevronRight,Edit3,Plus,Search,Trash2,UsersRound,X} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import {UZ_REGIONS} from '../../lib/uzbekistan-locations';

type Driver={id:string;first:string;last:string;phone:string;region:string;make:string;model:string;plate:string;city:boolean;intercity:boolean;active:boolean};
type Draft=Omit<Driver,'id'>;
const blank:Draft={first:'',last:'',phone:'',region:'',make:'',model:'',plate:'',city:true,intercity:false,active:false};
const copy={
 title:{ru:'Водители',uz:'Haydovchilar',en:'Drivers'},
 description:{ru:'Добавление и управление водителями',uz:'Haydovchilarni qo‘shish va boshqarish',en:'Add and manage drivers'},
 back:{ru:'Центр управления',uz:'Boshqaruv markazi',en:'Control center'},
 add:{ru:'Добавить водителя',uz:'Haydovchi qo‘shish',en:'Add driver'},
 demo:{ru:'Демо-режим',uz:'Sinov rejimi',en:'Preview mode'},
 demoNote:{ru:'Пока нет авторизации администратора и защищённой базы. Записи существуют только на этой странице и исчезнут при обновлении. Не вводите реальные персональные данные.',uz:'Administrator tizimi va xavfsiz ma’lumotlar bazasi hali ulanmagan. Yozuvlar faqat shu sahifada saqlanadi va yangilanganda yo‘qoladi. Haqiqiy shaxsiy ma’lumotlarni kiritmang.',en:'Admin authentication and secure storage are not connected. Entries exist only on this page and disappear on refresh. Do not enter real personal details.'},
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
 removeQuestion:{ru:'Удалить этого водителя из демонстрационного списка?',uz:'Bu haydovchini sinov ro‘yxatidan o‘chirasizmi?',en:'Remove this driver from the preview list?'},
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
 statusHint:{ru:'Статусы пока действуют только в демоверсии — реальные заказы не подключены.',uz:'Holatlar faqat sinov interfeysida ishlaydi. Haqiqiy buyurtmalar ulanmagan.',en:'Statuses apply only to this preview. Live orders are not connected.'},
 total:{ru:'Всего',uz:'Jami',en:'Total'},
 preview:{ru:'Только предварительный интерфейс',uz:'Faqat dastlabki interfeys',en:'UI preview only'}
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
 const [removing,setRemoving]=useState<string|null>(null);
 useEffect(()=>{if(!open)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[open]);
 const visible=useMemo(()=>drivers.filter(driver=>(filter==='all'||(filter==='active'?driver.active:!driver.active))&&[driver.first,driver.last,driver.phone,driver.make,driver.model,driver.plate].some(value=>value.toLowerCase().includes(search.toLowerCase().trim()))),[drivers,search,filter]);
 const activeCount=drivers.filter(driver=>driver.active).length;
 const setActive=(id:string,active:boolean)=>setDrivers(current=>current.map(driver=>driver.id===id?{...driver,active}:driver));
 const regionName=(id:string)=>UZ_REGIONS.find(region=>region.id===id)?.[locale]||'—';
 const update=(key:keyof Draft,value:string|boolean)=>{setDraft(current=>({...current,[key]:value}));setError('');};
 const startAdd=()=>{setDraft({...blank});setEditing(null);setError('');setOpen(true);setRemoving(null);};
 const startEdit=(driver:Driver)=>{const {id,...rest}=driver;setDraft({...rest});setEditing(id);setError('');setOpen(true);setRemoving(null);};
 const submit=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const digits=draft.phone.replace(/\D/g,'');
  const phoneValid=/^(998)?\d{9}$/.test(digits);
  if(draft.first.trim().length<2||draft.last.trim().length<2||!phoneValid||!UZ_REGIONS.some(r=>r.id===draft.region)||draft.make.trim().length<2||!draft.model.trim()||draft.plate.replace(/[\s-]/g,'').length<6||!draft.city&&!draft.intercity){setError(t('error'));return;}
  const normalized:Draft={...draft,first:draft.first.trim(),last:draft.last.trim(),phone:'+998'+digits.slice(-9),make:draft.make.trim(),model:draft.model.trim(),plate:draft.plate.trim().toUpperCase()};
  if(editing){setDrivers(current=>current.map(driver=>driver.id===editing?{...normalized,id:editing}:driver));}
  else {setDrivers(current=>[{...normalized,id:globalThis.crypto?.randomUUID?.()??String(Date.now())},...current]);}
  setOpen(false);setEditing(null);setError('');
 };
 return <main className="bq-admin-drivers">
  <div className="bq-admin-drivers-shell">
   <header className="bq-admin-drivers-top">
    <Link href="/admin" className="bq-admin-drivers-back"><ArrowLeft size={17} aria-hidden="true"/>{t('back')}</Link>
    <span className="bq-admin-drivers-demo">{t('demo')}</span>
   </header>
   <div className="bq-admin-drivers-head">
    <div><div className="bq-admin-drivers-kicker">BIR QADAM / HQ</div><h1>{t('title')}</h1><p>{t('description')}</p></div>
    <button className="bq-admin-drivers-add" type="button" onClick={startAdd}><Plus size={18} aria-hidden="true"/>{t('add')}</button>
   </div>
   <div className="bq-admin-drivers-notice"><UsersRound size={20} aria-hidden="true"/><p>{t('demoNote')}</p></div>
   <section className="bq-admin-drivers-list" aria-label={t('title')}>
    <div className="bq-admin-drivers-toolbar"><span className="bq-admin-drivers-count">{t('total')}: {drivers.length}</span><label className="bq-admin-drivers-search"><Search size={17} aria-hidden="true"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('search')} aria-label={t('search')}/></label></div>
    <div className="bq-admin-drivers-filters" aria-label={t('state')}>{([['all','all',drivers.length],['active','activeFilter',activeCount],['inactive','inactiveFilter',drivers.length-activeCount]] as const).map(([value,label,count])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{t(label)} <span>{count}</span></button>)}</div>
    {visible.length===0?<div className="bq-admin-drivers-empty"><CarFront size={27} aria-hidden="true"/><strong>{search?t('nothing'):t('empty')}</strong>{!search&&<p>{t('emptyHint')}</p>}</div>:<div className="bq-admin-drivers-rows">{visible.map(driver=><div className="bq-admin-drivers-row" key={driver.id}>
     <div className="bq-admin-drivers-avatar"><CarFront size={20} aria-hidden="true"/></div>
     <div className="bq-admin-drivers-person"><strong>{driver.first} {driver.last}</strong><span>{driver.phone} · {regionName(driver.region)}</span><small>{driver.make} {driver.model} · {driver.plate}</small></div>
     <div className="bq-admin-drivers-tags"><span className={'bq-admin-drivers-status '+(driver.active?'is-active':'is-disabled')}>{driver.active?t('active'):t('inactive')}</span>{driver.city&&<span>{t('city')}</span>}{driver.intercity&&<span>{t('intercity')}</span>}</div>
     <div className="bq-admin-drivers-row-actions">
      {removing===driver.id?<div className="bq-admin-drivers-confirm"><small>{t('removeQuestion')}</small><button type="button" onClick={()=>{setDrivers(current=>current.filter(item=>item.id!==driver.id));setRemoving(null);}}>{t('remove')}</button><button type="button" onClick={()=>setRemoving(null)}>{t('cancel')}</button></div>:<><button className="bq-admin-drivers-status-button" type="button" onClick={()=>setActive(driver.id,!driver.active)} title={driver.active?t('deactivate'):t('activate')} aria-label={(driver.active?t('deactivate'):t('activate'))+' '+driver.first}>{driver.active?t('deactivate'):t('activate')}</button><button type="button" onClick={()=>startEdit(driver)} aria-label={t('edit')+' '+driver.first} title={t('edit')}><Edit3 size={17}/></button><button type="button" onClick={()=>setRemoving(driver.id)} aria-label={t('remove')+' '+driver.first} title={t('remove')}><Trash2 size={17}/></button></>}
     </div>
    </div>)}</div>}
   </section>
   <p className="bq-admin-drivers-foot">{t('preview')} · {t('statusHint')}</p>
  </div>
  {open&&<div className="bq-admin-drivers-overlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false);}}>
   <section className="bq-admin-drivers-dialog" role="dialog" aria-modal="true" aria-labelledby="bq-add-driver-title">
    <div className="bq-admin-drivers-dialog-head"><h2 id="bq-add-driver-title">{editing?t('editTitle'):t('newTitle')}</h2><button type="button" onClick={()=>setOpen(false)} aria-label={t('cancel')}><X size={20}/></button></div>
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
     {editing?<fieldset className="bq-admin-drivers-access"><legend>{t('state')}</legend><label><input type="checkbox" checked={draft.active} onChange={e=>update('active',e.target.checked)}/>{draft.active?t('active'):t('inactive')}</label></fieldset>:<p className="bq-admin-drivers-access-note">{t('stateHint')}</p>}
     {error&&<p className="bq-admin-drivers-error" role="alert">{error}</p>}
     <div className="bq-admin-drivers-dialog-actions"><button type="button" onClick={()=>setOpen(false)}>{t('cancel')}</button><button type="submit"><Check size={17} aria-hidden="true"/>{t('save')}</button></div>
    </form>
   </section>
  </div>}
 </main>;
}
