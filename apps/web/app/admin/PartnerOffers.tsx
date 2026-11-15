'use client';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {Check,ChevronLeft,ChevronRight,ExternalLink,Image as ImageIcon,Plus,ShieldCheck,Trash2,X} from 'lucide-react';
import MediaPicker from '../components/MediaPicker';
import {useLanguage} from '../components/Language';

type Offer={id:string;title:string;description:string;price:string|null;photoUrl:string|null;active:boolean;media:{id:string;url:string}[]};
type Form={title:string;description:string;price:string;photoUrl:string};
const empty:Form={title:'',description:'',price:'',photoUrl:''};
const dict={
 heading:{ru:'Предложения партнёра',uz:'Hamkor takliflari',en:'Partner offers'},
 subtitle:{ru:'Товары, меню или услуги — каждый элемент подтверждается отдельно.',uz:'Tovar, menyu yoki xizmatlar — har biri alohida tasdiqlanadi.',en:'Products, menu items or services are approved individually.'},
 add:{ru:'Добавить предложение',uz:'Taklif qo‘shish',en:'Add offer'},
 title:{ru:'Название',uz:'Nomi',en:'Title'},
 description:{ru:'Описание',uz:'Tavsif',en:'Description'},
 price:{ru:'Цена в сумах (необязательно)',uz:'Narx, so‘m (ixtiyoriy)',en:'Price in UZS (optional)'},
 image:{ru:'Ссылка на фото (HTTPS, необязательно)',uz:'Rasm havolasi (HTTPS, ixtiyoriy)',en:'Photo link (HTTPS, optional)'},
 gallery:{ru:'Фотографии товара или услуги — до 5',uz:'Mahsulot yoki xizmat surati — 5 tagacha',en:'Offer photos — up to 5'},
 existing:{ru:'Уже загруженные фото',uz:'Yuklangan rasmlar',en:'Existing photos'},
 mediaLimit:{ru:'Не более 5 фото общим размером до 3,2 МБ.',uz:'5 tagacha surat, jami 3,2 MB.',en:'Up to 5 images, 3.2 MB total.'},
 save:{ru:'Сохранить',uz:'Saqlash',en:'Save'},
 cancel:{ru:'Отмена',uz:'Bekor qilish',en:'Cancel'},
 edit:{ru:'Изменить',uz:'Tahrirlash',en:'Edit'},
 approve:{ru:'Активировать',uz:'Faollashtirish',en:'Enable'},
 disable:{ru:'Отключить',uz:'O‘chirish',en:'Disable'},
 active:{ru:'Активно',uz:'Faol',en:'Active'},
 inactive:{ru:'Неактивно',uz:'Nofaol',en:'Inactive'},
 empty:{ru:'Предложений пока нет',uz:'Hozircha taklif yo‘q',en:'No offers yet'},
 error:{ru:'Не удалось сохранить или загрузить предложения.',uz:'Takliflarni yuklash yoki saqlash imkonsiz.',en:'Could not load or save offers.'},
 invalid:{ru:'Проверьте поля, цену и HTTPS-ссылку на фото.',uz:'Maydonlar, narx va HTTPS rasm havolasini tekshiring.',en:'Check the fields, price and HTTPS photo URL.'},
 warning:{ru:'Новое или изменённое предложение неактивно до подтверждения.',uz:'Yangi yoki o‘zgartirilgan taklif tasdiqlanguncha nofaol.',en:'New or edited offers remain inactive until approval.'},
 view:{ru:'Смотреть профиль',uz:'Profilni ko‘rish',en:'View profile'}
} as const;
const validPhoto=(s:string)=>{if(!s)return true;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&!u.hostname.endsWith('.local')&&s.length<=2048}catch{return false}};

export default function PartnerOffers({partnerId,partnerName,onClose}:{partnerId:string;partnerName:string;onClose:()=>void}){
 const {locale}=useLanguage(),t=(k:keyof typeof dict)=>dict[k][locale];
 const [records,setRecords]=useState<Offer[]>([]);
 const [editing,setEditing]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState<Form>(empty);
 const [files,setFiles]=useState<File[]>([]);
 const [existing,setExisting]=useState<{id:string;url:string}[]>([]);
 const [mediaDirty,setMediaDirty]=useState(false);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const endpoint='/api/admin/partners/'+encodeURIComponent(partnerId)+'/offers';
 const load=useCallback(async()=>{
  const response=await fetch(endpoint,{cache:'no-store',credentials:'same-origin'});
  if(response.status===401){window.location.assign('/admin/login');return;}
  if(!response.ok)throw Error('load');
  const json=await response.json() as {data:Offer[]};
  setRecords(json.data);
 },[endpoint]);
 useEffect(()=>{
  let alive=true;
  load().catch(()=>{if(alive)setError('error')}).finally(()=>{if(alive)setLoading(false)});
  return()=>{alive=false};
 },[load]);
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy){if(open)setOpen(false);else onClose()}};
  document.addEventListener('keydown',onKey);
  return()=>document.removeEventListener('keydown',onKey);
 },[busy,open,onClose]);
 const start=()=>{setEditing(null);setDraft({...empty});setFiles([]);setExisting([]);setMediaDirty(false);setError('');setOpen(true)};
 const edit=(o:Offer)=>{setEditing(o.id);setDraft({title:o.title,description:o.description,photoUrl:o.photoUrl??'',price:o.price??''});setExisting(o.media??[]);setFiles([]);setMediaDirty(false);setError('');setOpen(true)};
 const send=async(url:string,method:'POST'|'PUT'|'PATCH',data:unknown)=>{
  const response=await fetch(url,{method,credentials:'same-origin',headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},body:JSON.stringify(data)});
  if(response.status===401){window.location.assign('/admin/login');throw Error('unauthorized');}
  if(!response.ok)throw Error('server');
  await load();
 };
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  const price=draft.price.trim()===''?null:Number(draft.price);
  if(draft.title.trim().length<2||draft.title.trim().length>120||draft.description.trim().length>1000||
   (price!==null&&(!Number.isSafeInteger(price)||price<0))||!validPhoto(draft.photoUrl)||
   existing.length+files.length>5||files.reduce((n,f)=>n+f.size,0)>3355443){setError('invalid');return}
  setBusy(true);setError('');
  try{
   const url=editing?endpoint+'/'+editing:endpoint;
   const response=await fetch(url,{method:editing?'PUT':'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Admin':'1'},
    body:JSON.stringify({title:draft.title,description:draft.description,price,photoUrl:draft.photoUrl})});
   if(response.status===401){window.location.assign('/admin/login');return}
   if(!response.ok)throw Error('offer');
   const created=editing?editing:(await response.json() as {id:string}).id;
   if(files.length||mediaDirty){
    const payload=new FormData();
    const order=[...existing.map(m=>m.id),...files.map((_,i)=>'new:'+i)];
    payload.set('order',JSON.stringify(order));
    files.forEach(f=>payload.append('gallery',f,f.name));
    const saved=await fetch(endpoint+'/'+created+'/media',{method:'PUT',credentials:'same-origin',
     headers:{'X-BQ-Admin':'1'},body:payload});
    if(!saved.ok)throw Error('media');
   }
   await load();setEditing(null);setOpen(false);setFiles([]);setExisting([]);setMediaDirty(false);
  }catch{setError('error')}finally{setBusy(false)}
 };
 const toggle=async(o:Offer)=>{setBusy(true);setError('');try{await send(endpoint+'/'+o.id,'PATCH',{active:!o.active})}catch{setError('error')}finally{setBusy(false)}};
 return <div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
  <section className="bq-market-sheet bq-offer-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-offers-heading">
   <header className="bq-market-sheet-head"><div><h2 id="bq-offers-heading">{t('heading')}</h2><small>{partnerName}</small></div><button type="button" aria-label={t('cancel')} disabled={busy} onClick={onClose}><X size={19}/></button></header>
   <div className="bq-offers-body">
    <p className="bq-offers-subtitle">{t('subtitle')}</p>
    <a href={'/market/partners/'+partnerId} target="_blank" rel="noopener noreferrer" className="bq-offers-profile">{t('view')} <ExternalLink size={15}/></a>
    <p className="bq-market-notice"><ShieldCheck size={17}/>{t('warning')}</p>
    <button className="bq-market-add" type="button" onClick={start} disabled={busy}><Plus size={17}/>{t('add')}</button>
    {error&&<p className="bq-market-error" role="alert">{t(error==='invalid'?'invalid':'error')}</p>}
    {open&&<form className="bq-market-form bq-offers-form" onSubmit={submit}>
     <label>{t('title')}<input required minLength={2} maxLength={120} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
     <label>{t('description')}<textarea maxLength={1000} rows={3} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
     <label>{t('price')}<input type="number" min={0} step={1} value={draft.price} onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
     <label>{t('image')}<input type="url" placeholder="https://…" maxLength={2048} value={draft.photoUrl} onChange={e=>setDraft({...draft,photoUrl:e.target.value})}/></label>
     {existing.length>0&&<div className="bq-offers-existing">
      <strong>{t('existing')}</strong>
      <div className="bq-offers-existing-grid">{existing.map((image,index)=><div key={image.id}>
       <img src={image.url} alt={t('gallery')+' '+(index+1)}/>
       <div className="bq-offers-existing-controls">
        <button type="button" disabled={index===0} aria-label="Earlier" onClick={()=>{const a=[...existing];[a[index],a[index-1]]=[a[index-1],a[index]];setExisting(a);setMediaDirty(true)}}><ChevronLeft size={14}/></button>
        <button type="button" disabled={index===existing.length-1} aria-label="Later" onClick={()=>{const a=[...existing];[a[index],a[index+1]]=[a[index+1],a[index]];setExisting(a);setMediaDirty(true)}}><ChevronRight size={14}/></button>
        <button type="button" aria-label="Remove" onClick={()=>{setExisting(existing.filter(m=>m.id!==image.id));setMediaDirty(true)}}><Trash2 size={14}/></button>
       </div>
      </div>)}</div>
     </div>}
     <MediaPicker title={t('gallery')} max={Math.max(0,5-existing.length)} files={files} onChange={v=>{setFiles(v);setMediaDirty(true)}} locale={locale} compact/>
     <small>{t('mediaLimit')}</small>
     <div className="bq-market-form-buttons"><button type="button" disabled={busy} onClick={()=>setOpen(false)}>{t('cancel')}</button><button type="submit" disabled={busy}><Check size={16}/>{t('save')}</button></div>
    </form>}
    {loading?<p className="bq-offers-subtitle">…</p>:records.length===0?<div className="bq-market-empty"><ImageIcon size={25}/><strong>{t('empty')}</strong></div>:
     <div className="bq-offers-list">{records.map(o=><article key={o.id} className="bq-offers-row">
      <div className="bq-offers-icon"><ImageIcon size={19}/></div>
      <div className="bq-offers-info"><strong>{o.title}</strong><small>{o.price!==null?new Intl.NumberFormat(locale==='en'?'en-US':locale==='ru'?'ru-RU':'uz-UZ').format(Number(o.price))+' UZS':'—'}</small><span className={'bq-market-status is-'+(o.active?'active':'inactive')}>{o.active?t('active'):t('inactive')}</span></div>
      <div className="bq-offers-actions"><button type="button" disabled={busy} onClick={()=>edit(o)}>{t('edit')}</button><button type="button" disabled={busy} onClick={()=>toggle(o)}>{o.active?t('disable'):t('approve')}</button></div>
     </article>)}</div>}
   </div>
  </section>
 </div>;
}
