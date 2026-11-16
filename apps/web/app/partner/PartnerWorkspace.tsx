'use client';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Building2,Check,ChevronLeft,ChevronRight,ExternalLink,Image as ImageIcon,LogOut,PackageOpen,Plus,RefreshCw,ShieldCheck,Trash2,X} from 'lucide-react';
import MediaPicker from '../components/MediaPicker';
import PartnerPreferences from '../components/PartnerPreferences';
import {useLanguage} from '../components/Language';
import './portal.css';

type Company={id:string;name:string;kind:string;city:string;active:boolean;regionCode:string|null;districtCode:string|null};
type Photo={id:string;url:string};
type Offer={id:string;title:string;description:string;price:string|null;photoUrl:string|null;active:boolean;media:Photo[]};
type Draft={title:string;description:string;price:string;photoUrl:string};
const emptyDraft:Draft={title:'',description:'',price:'',photoUrl:''};
const words={
 dashboard:{ru:'Кабинет партнёра',uz:'Hamkor kabineti',en:'Partner workspace'},
 hello:{ru:'Управляйте своим бизнесом',uz:'Biznesingizni boshqaring',en:'Manage your business'},
 description:{ru:'Добавляйте товары, блюда и услуги. После проверки администратором они появятся на сайте.',uz:'Tovar, taom va xizmatlarni qo‘shing. Ular administrator tasdiqlagach saytga chiqadi.',en:'Add products, menu items, and services. They appear publicly after administrator review.'},
 home:{ru:'На сайт',uz:'Saytga',en:'Website'},
 logout:{ru:'Выйти',uz:'Chiqish',en:'Sign out'},
 company:{ru:'Моя компания',uz:'Mening korxonam',en:'My business'},
 companyActive:{ru:'Компания опубликована',uz:'Kompaniya e’lon qilingan',en:'Business published'},
 companyInactive:{ru:'Компания на проверке или отключена. Добавление предложений временно недоступно.',uz:'Kompaniya ko‘rib chiqilmoqda yoki o‘chirilgan. Taklif qo‘shish hozircha mumkin emas.',en:'This business is pending or disabled. Editing is unavailable until approved.'},
 yourOffers:{ru:'Мои предложения',uz:'Mening takliflarim',en:'My offers'},
 add:{ru:'Добавить предложение',uz:'Taklif qo‘shish',en:'Add offer'},
 edit:{ru:'Изменить',uz:'Tahrirlash',en:'Edit'},
 noCompanies:{ru:'Пока ни одна компания не привязана к вашему аккаунту. Обратитесь к региональному администратору.',uz:'Hali kompaniya biriktirilmagan. Hududiy administratorga murojaat qiling.',en:'No business is assigned to your account. Contact a regional administrator.'},
 noOffers:{ru:'Предложений пока нет. Добавьте первый товар, блюдо или услугу.',uz:'Hali takliflar yo‘q. Birinchi tovar yoki xizmatni qo‘shing.',en:'No offers yet. Add your first product, menu item or service.'},
 pending:{ru:'Ожидает проверки',uz:'Tasdiqlash kutilmoqda',en:'Awaiting approval'},
 published:{ru:'Опубликовано',uz:'Chop etilgan',en:'Published'},
 title:{ru:'Название товара / услуги',uz:'Tovar / xizmat nomi',en:'Product or service name'},
 desc:{ru:'Описание',uz:'Tavsif',en:'Description'},
 price:{ru:'Цена в сумах (необязательно)',uz:'Narx, so‘m (ixtiyoriy)',en:'Price in UZS (optional)'},
 noPrice:{ru:'Цена по запросу',uz:'Narx so‘rov bo‘yicha',en:'Price on request'},
 photoUrl:{ru:'Ссылка на фото (HTTPS, необязательно)',uz:'Rasm havolasi (HTTPS, ixtiyoriy)',en:'Photo URL (HTTPS, optional)'},
 photos:{ru:'Фотографии — до 5',uz:'Suratlar — 5 tagacha',en:'Photos — up to 5'},
 uploadTip:{ru:'До 5 фото, до 3,2 МБ суммарно.',uz:'5 tagacha surat, jami 3,2 MB.',en:'Up to 5 images, 3.2 MB combined.'},
 remove:{ru:'Убрать',uz:'O‘chirish',en:'Remove'},
 prev:{ru:'Раньше',uz:'Oldinga',en:'Move earlier'},
 next:{ru:'Позже',uz:'Keyinga',en:'Move later'},
 save:{ru:'Отправить на проверку',uz:'Tasdiqlashga yuborish',en:'Submit for review'},
 cancel:{ru:'Отмена',uz:'Bekor qilish',en:'Cancel'},
 warning:{ru:'Новые и изменённые предложения не публикуются автоматически. Их проверяет ваш региональный администратор.',uz:'Yangi va o‘zgartirilgan takliflar avtomatik chiqmaydi. Hududiy administrator ularni tekshiradi.',en:'New or edited offers are not published automatically. Your regional administrator reviews them.'},
 saved:{ru:'Предложение сохранено и отправлено на проверку.',uz:'Taklif saqlandi va tekshirishga yuborildi.',en:'Offer saved and sent for review.'},
 error:{ru:'Не удалось загрузить или сохранить данные. Повторите попытку.',uz:'Ma’lumotni yuklash yoki saqlash imkonsiz. Qayta urinib ko‘ring.',en:'Could not load or save data. Try again.'},
 uploadError:{ru:'Предложение сохранено, но фото не загрузились. Откройте его и повторите загрузку.',uz:'Taklif saqlandi, lekin suratlar yuklanmadi. Qayta urining.',en:'Offer saved, but image upload failed. Edit it to retry.'},
 invalid:{ru:'Проверьте название, цену, ссылку и размер фотографий.',uz:'Nom, narx, havola va surat hajmini tekshiring.',en:'Check the title, price, photo link and image sizes.'},
 retry:{ru:'Обновить',uz:'Yangilash',en:'Refresh'},
 see:{ru:'Публичная карточка',uz:'Ochiq sahifa',en:'Public profile'},
 login:{ru:'Войти снова',uz:'Qayta kirish',en:'Sign in again'},
 loading:{ru:'Загрузка…',uz:'Yuklanmoqda…',en:'Loading…'}
} as const;
function validPhoto(v:string){if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&!u.hostname.endsWith('.local')&&v.length<=2048}catch{return false}}
export default function PartnerWorkspace({ownerName}:{ownerName:string}){
 const {locale}=useLanguage(),t=(key:keyof typeof words)=>words[key][locale];
 const [companies,setCompanies]=useState<Company[]>([]);
 const [selected,setSelected]=useState('');
 const [offers,setOffers]=useState<Offer[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadingOffers,setLoadingOffers]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<'error'|'uploadError'|'invalid'|null>(null);
 const [notice,setNotice]=useState('');
 const [editor,setEditor]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [draft,setDraft]=useState<Draft>(emptyDraft);
 const [existing,setExisting]=useState<Photo[]>([]);
 const [files,setFiles]=useState<File[]>([]);
 const [photosDirty,setPhotosDirty]=useState(false);
 const company=companies.find(x=>x.id===selected);
 const endpoint='/api/partner/companies/'+encodeURIComponent(selected)+'/offers';
 const get=async(path:string)=>{
  const res=await fetch(path,{cache:'no-store',credentials:'same-origin'});
  if(res.status===401){window.location.assign('/partner/login');throw Error('session')}
  if(!res.ok)throw Error('request');
  return res.json();
 };
 const loadCompanies=useCallback(async()=>{
  const data=await get('/api/partner/companies') as {data:Company[]};
  const valid=Array.isArray(data.data)?data.data:[];
  setCompanies(valid);
  setSelected(previous=>valid.some(c=>c.id===previous)?previous:valid[0]?.id??'');
 },[]);
 const loadOffers=useCallback(async()=>{
  if(!selected){setOffers([]);return}
  const res=await get('/api/partner/companies/'+encodeURIComponent(selected)+'/offers') as {data:Offer[]};
  setOffers(Array.isArray(res.data)?res.data:[]);
 },[selected]);
 useEffect(()=>{
  let alive=true;
  loadCompanies().catch(()=>{if(alive)setError('error')}).finally(()=>{if(alive)setLoading(false)});
  return()=>{alive=false};
 },[loadCompanies]);
 useEffect(()=>{
  if(!selected)return;
  let alive=true;
  setLoadingOffers(true);setOffers([]);
  loadOffers().catch(()=>{if(alive)setError('error')}).finally(()=>{if(alive)setLoadingOffers(false)});
  return()=>{alive=false};
 },[loadOffers,selected]);
 const clearForm=()=>{
  setEditor(false);setEditing(null);setDraft({...emptyDraft});setExisting([]);setFiles([]);
  setPhotosDirty(false);
 };
 const create=()=>{setError(null);setNotice('');setEditing(null);setDraft({...emptyDraft});setExisting([]);setFiles([]);setPhotosDirty(false);setEditor(true)};
 const edit=(offer:Offer)=>{setError(null);setNotice('');setEditing(offer.id);
  setDraft({title:offer.title,description:offer.description,price:offer.price??'',photoUrl:offer.photoUrl??''});
  setExisting(offer.media??[]);setFiles([]);setPhotosDirty(false);setEditor(true)};
 const save=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(!company?.active||busy)return;
  const price=draft.price.trim()===''?null:Number(draft.price);
  if(draft.title.trim().length<2||draft.title.trim().length>120||draft.description.trim().length>1000||
    (price!==null&&(!Number.isSafeInteger(price)||price<0))||!validPhoto(draft.photoUrl)||
    existing.length+files.length>5||files.reduce((n,f)=>n+f.size,0)>3355443){setError('invalid');return}
  setBusy(true);setError(null);setNotice('');
  let savedId=editing;
  try{
   const res=await fetch(savedId?endpoint+'/'+encodeURIComponent(savedId):endpoint,{
    method:savedId?'PUT':'POST',credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-BQ-Partner':'1'},
    body:JSON.stringify({title:draft.title.trim(),description:draft.description.trim(),price,photoUrl:draft.photoUrl.trim()})
   });
   if(res.status===401){window.location.assign('/partner/login');return}
   if(!res.ok)throw Error('save');
   if(!savedId){savedId=(await res.json() as {id:string}).id;setEditing(savedId)}
   if(files.length||photosDirty){
    const body=new FormData();
    const sequence=[...existing.map(img=>img.id),...files.map((_,i)=>'new:'+i)];
    body.append('order',JSON.stringify(sequence));
    files.forEach(file=>body.append('gallery',file,file.name));
    const photo=await fetch(endpoint+'/'+savedId+'/media',{method:'PUT',credentials:'same-origin',
     headers:{'X-BQ-Partner':'1'},body});
    if(photo.status===401){window.location.assign('/partner/login');return}
    if(!photo.ok){setError('uploadError');await loadOffers();return}
   }
   clearForm();setNotice('saved');await loadOffers();
  }catch{setError('error')}finally{setBusy(false)}
 };
 const signOut=async()=>{
  setBusy(true);
  try{await fetch('/api/partner/session',{method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Partner':'1'}})}
  finally{window.location.assign('/partner/login')}
 };
 const format=(value:string|null)=>value===null?t('noPrice'):
  new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US').format(Number(value))+' UZS';
 return <main className="bq-portal">
  <div className="bq-portal-inner">
   <header className="bq-portal-header">
    <Link href="/" className="bq-portal-mark">BIR QADAM<span>.</span></Link>
    <div><PartnerPreferences/>
     <Link href="/"><ArrowLeft size={16}/>{t('home')}</Link>
     <button type="button" disabled={busy} onClick={signOut}><LogOut size={16}/>{t('logout')}</button></div>
   </header>
   <div className="bq-portal-hero">
    <span className="bq-portal-kicker"><ShieldCheck size={16}/> BIR QADAM / PARTNER</span>
    <h1>{t('hello')}</h1><p>{t('description')}</p>
    <small>{ownerName}</small>
   </div>
   {error&&!editor&&<p className="bq-portal-error" role="alert">{t(error)}</p>}
   {loading?<p className="bq-portal-muted">{t('loading')}</p>:companies.length===0?
    <section className="bq-portal-panel bq-portal-empty"><Building2 size={28}/><h2>{t('noCompanies')}</h2></section>:
    <div className="bq-portal-content">
     <aside className="bq-portal-panel bq-portal-company">
      <h2><Building2 size={19}/>{t('company')}</h2>
      <label>{t('company')}<select value={selected} onChange={e=>{clearForm();setSelected(e.target.value)}}>
       {companies.map(c=><option key={c.id} value={c.id}>{c.name} · {c.city}</option>)}
      </select></label>
      {company&&<><strong className="bq-portal-company-name">{company.name}</strong>
       <p>{company.city}</p>
       <span className={'bq-portal-badge '+(company.active?'is-approved':'is-pending')}>
        {company.active?t('companyActive'):t('pending')}
       </span>
       {!company.active&&<p className="bq-portal-help">{t('companyInactive')}</p>}
       {company.active&&<Link href={'/market/partners/'+company.id} target="_blank" rel="noopener noreferrer" className="bq-portal-public">
        {t('see')}<ExternalLink size={15}/></Link>}</>}
     </aside>
     <section className="bq-portal-panel bq-portal-offers">
      <div className="bq-portal-section-head"><div><span className="bq-portal-kicker">BIR QADAM</span><h2>{t('yourOffers')}</h2></div>
       <button type="button" className="bq-portal-secondary" disabled={busy||loadingOffers} onClick={()=>loadOffers().catch(()=>setError('error'))}>
        <RefreshCw size={15}/>{t('retry')}</button>
      </div>
      <p className="bq-portal-notice"><ShieldCheck size={18}/>{t('warning')}</p>
      {company?.active&&!editor&&<button type="button" className="bq-portal-primary bq-portal-add" onClick={create}>
       <Plus size={17}/>{t('add')}<ArrowRight size={17}/></button>}
      {notice&&!editor&&<p role="status" className="bq-portal-success"><Check size={16}/>{t('saved')}</p>}
      {editor&&<form className="bq-portal-editor" onSubmit={save}>
       <div className="bq-portal-editor-heading"><h3>{editing?t('edit'):t('add')}</h3>
        <button type="button" disabled={busy} aria-label={t('cancel')} onClick={clearForm}><X size={18}/></button></div>
       <label>{t('title')}<input autoFocus value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} minLength={2} maxLength={120} required/></label>
       <label>{t('desc')}<textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} maxLength={1000} rows={3}/></label>
       <label>{t('price')}<input type="number" min={0} max={9007199254740991} step={1} value={draft.price}
        onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
       <label>{t('photoUrl')}<input type="url" maxLength={2048} placeholder="https://…" value={draft.photoUrl}
        onChange={e=>setDraft({...draft,photoUrl:e.target.value})}/></label>
       {existing.length>0&&<div className="bq-portal-photo-row">{existing.map((photo,index)=>
        <div className="bq-portal-photo" key={photo.id}>
         <img src={photo.url} alt={t('photos')+' '+(index+1)}/>
         <div><button type="button" disabled={index===0} aria-label={t('prev')} onClick={()=>{
          const rows=[...existing];[rows[index-1],rows[index]]=[rows[index],rows[index-1]];setExisting(rows);setPhotosDirty(true)
         }}><ChevronLeft size={15}/></button>
          <button type="button" disabled={index===existing.length-1} aria-label={t('next')} onClick={()=>{
           const rows=[...existing];[rows[index+1],rows[index]]=[rows[index],rows[index+1]];setExisting(rows);setPhotosDirty(true)
          }}><ChevronRight size={15}/></button>
          <button type="button" aria-label={t('remove')} onClick={()=>{setExisting(existing.filter(x=>x.id!==photo.id));setPhotosDirty(true)}}><Trash2 size={15}/></button>
         </div>
        </div>)}</div>}
       <MediaPicker title={t('photos')} max={Math.max(0,5-existing.length)} files={files}
        onChange={x=>{setFiles(x);setPhotosDirty(true)}} locale={locale} compact/>
       <p className="bq-portal-help">{t('uploadTip')}</p>
       {error&&<p role="alert" className="bq-portal-error">{t(error)}</p>}
       <div className="bq-portal-editor-actions"><button type="button" className="bq-portal-secondary" disabled={busy} onClick={clearForm}>{t('cancel')}</button>
        <button type="submit" className="bq-portal-primary" disabled={busy}><Check size={16}/>{t('save')}</button></div>
      </form>}
      {loadingOffers?<p className="bq-portal-muted">{t('loading')}</p>:offers.length===0?
       <div className="bq-portal-empty"><PackageOpen size={27}/><p>{t('noOffers')}</p></div>:
       <div className="bq-portal-offer-list">{offers.map(o=>
        <article className="bq-portal-offer" key={o.id}>
         <div className="bq-portal-offer-image">{o.media[0]?.url||o.photoUrl?
          <img src={o.media[0]?.url||o.photoUrl||''} alt={o.title} loading="lazy"/>:<ImageIcon size={25}/>}</div>
         <div className="bq-portal-offer-info"><strong>{o.title}</strong>
          <span>{format(o.price)}</span>
          <small className={'bq-portal-badge '+(o.active?'is-approved':'is-pending')}>{o.active?t('published'):t('pending')}</small></div>
         <button type="button" disabled={busy||!company?.active} onClick={()=>edit(o)}>{t('edit')}<ArrowRight size={15}/></button>
        </article>)}</div>}
     </section>
    </div>}
  </div>
 </main>;
}
