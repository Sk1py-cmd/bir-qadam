'use client';
import {useCallback,useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,ShieldCheck,Trash2,X,Check} from 'lucide-react';
import {useLanguage} from '../components/Language';
import MediaPicker from '../components/MediaPicker';
type Entry={id:string;role:'logo'|'cover'|'gallery';position:number;url:string};
const words={
 title:{ru:'Фотографии партнёра',uz:'Hamkor suratlari',en:'Partner photos'},
 logo:{ru:'Логотип',uz:'Logotip',en:'Logo'},
 cover:{ru:'Обложка',uz:'Muqova',en:'Cover'},
 gallery:{ru:'Галерея — до 6',uz:'Galereya — 6 tagacha',en:'Gallery — up to 6'},
 warning:{ru:'После изменения фотографий профиль снова станет неактивным до проверки.',uz:'Suratlar o‘zgargandan so‘ng profil tekshiruvgacha nofaol bo‘ladi.',en:'Editing photos deactivates the profile until it is reviewed again.'},
 save:{ru:'Сохранить фотографии',uz:'Suratlarni saqlash',en:'Save photos'},
 cancel:{ru:'Закрыть',uz:'Yopish',en:'Close'},
 remove:{ru:'Удалить',uz:'O‘chirish',en:'Remove'},
 previous:{ru:'Раньше',uz:'Oldinga',en:'Earlier'},
 next:{ru:'Позже',uz:'Keyinga',en:'Later'},
 error:{ru:'Не удалось сохранить. Попробуйте ещё раз.',uz:'Saqlab bo‘lmadi. Qayta urinib ko‘ring.',en:'Could not save. Try again.'},
 limit:{ru:'Предел новых фото — 3,2 МБ всего.',uz:'Yangi suratlar jami 3,2 MB gacha.',en:'New photos max 3.2 MB total.'},
 empty:{ru:'Фото пока нет',uz:'Hozircha surat yo‘q',en:'No photos yet'},
 replaceNote:{ru:'Новый логотип или обложка заменит старую фотографию.',uz:'Yangi logotip yoki muqova avvalgi suratni almashtiradi.',en:'Uploading a new logo or cover replaces the previous photo.'},
 unchanged:{ru:'Нет изменений для сохранения.',uz:'Saqlash uchun o‘zgarish yo‘q.',en:'No changes to save.'}
} as const;
export default function PartnerMedia({id,name,onClose,onSaved,initialFiles}:{id:string;name:string;onClose:()=>void;onSaved:()=>void;initialFiles?:{logo:File[];cover:File[];gallery:File[]}}){
 const {locale}=useLanguage(),t=(k:keyof typeof words)=>words[k][locale];
 const [existing,setExisting]=useState<Entry[]>([]);
 const [original,setOriginal]=useState<Entry[]>([]);
 const [logo,setLogo]=useState<File[]>(initialFiles?.logo??[]);
 const [cover,setCover]=useState<File[]>(initialFiles?.cover??[]);
 const [gallery,setGallery]=useState<File[]>(initialFiles?.gallery??[]);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const endpoint='/api/admin/partners/'+id+'/media';
 const load=useCallback(async()=>{
  const res=await fetch(endpoint,{cache:'no-store',credentials:'same-origin'});
  if(res.status===401){window.location.assign('/admin/login');return}
  if(!res.ok)throw Error('unavailable');
  const result=await res.json() as {data:Entry[]};setExisting(result.data);setOriginal(result.data);
 },[endpoint]);
 useEffect(()=>{let alive=true;load().catch(()=>{if(alive)setError('error')}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[load]);
 const signature=(rows:Entry[])=>['logo','cover','gallery'].map(role=>rows.filter(r=>r.role===role).map(r=>r.id).join(',')).join('|');
 const changed=logo.length>0||cover.length>0||gallery.length>0||signature(existing)!==signature(original);
 const remove=(id:string)=>{if(!busy)setExisting(rows=>rows.filter(r=>r.id!==id));};
 const shift=(role:Entry['role'],index:number,dir:-1|1)=>{
  const group=existing.filter(x=>x.role===role);
  const other=existing.filter(x=>x.role!==role);
  const j=index+dir;if(j<0||j>=group.length)return;
  [group[index],group[j]]=[group[j],group[index]];
  setExisting([...other,...group]);
 };
 const submit=async()=>{
  if(busy||loading||!changed)return;
  setBusy(true);setError('');
  try{
   if([...logo,...cover,...gallery].reduce((n,f)=>n+f.size,0)>3355443)throw Error('limit');
   const data=new FormData();
   const ordered={
    logo:[...(logo.length?[]:existing.filter(x=>x.role==='logo').map(x=>x.id)),...logo.map((_,i)=>'new:logo:'+i)],
    cover:[...(cover.length?[]:existing.filter(x=>x.role==='cover').map(x=>x.id)),...cover.map((_,i)=>'new:cover:'+i)],
    gallery:[...existing.filter(x=>x.role==='gallery').map(x=>x.id),...gallery.map((_,i)=>'new:gallery:'+i)]
   };
   if(ordered.logo.length>1||ordered.cover.length>1||ordered.gallery.length>6)throw Error('limit');
   data.append('order',JSON.stringify(ordered));
   logo.forEach(f=>data.append('logo',f,f.name));
   cover.forEach(f=>data.append('cover',f,f.name));
   gallery.forEach(f=>data.append('gallery',f,f.name));
   const response=await fetch(endpoint,{method:'PUT',credentials:'same-origin',headers:{'X-BQ-Admin':'1'},body:data});
   if(response.status===401){window.location.assign('/admin/login');return}
   if(!response.ok)throw Error('unavailable');
   onSaved();onClose();
  }catch(e){setError(e instanceof Error&&e.message==='limit'?'limit':'error')}finally{setBusy(false)}
 };
 const photoGroup=(role:Entry['role'],files:File[],onChange:(v:File[])=>void,max:number)=>{
  const current=existing.filter(x=>x.role===role);
  return <div className="bq-partner-media-group" key={role}>
   <h3>{t(role)}</h3>
   {current.length>0&&<div className="bq-offers-existing-grid">{current.map((p,i)=><div key={p.id}>
    <img src={p.url} alt={t(role)+' '+(i+1)}/>
    <div className="bq-offers-existing-controls">
     {role==='gallery'&&<><button type="button" aria-label={t('previous')} disabled={i===0} onClick={()=>shift(role,i,-1)}><ChevronLeft size={15}/></button>
      <button type="button" aria-label={t('next')} disabled={i===current.length-1} onClick={()=>shift(role,i,1)}><ChevronRight size={15}/></button></>}
     <button type="button" aria-label={t('remove')} onClick={()=>remove(p.id)}><Trash2 size={15}/></button>
    </div>
   </div>)}</div>}
   <MediaPicker title={t(role)} max={role==='gallery'?Math.max(0,max-current.length):1} files={files} onChange={onChange} locale={locale} compact/>
  </div>;
 };
 return <div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
  <section className="bq-market-sheet bq-offer-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-partner-media-title">
   <div className="bq-market-sheet-head"><div><h2 id="bq-partner-media-title">{t('title')}</h2><small>{name}</small></div>
    <button type="button" onClick={onClose} disabled={busy} aria-label={t('cancel')}><X size={19}/></button></div>
   <div className="bq-offers-body">
    <p className="bq-market-notice"><ShieldCheck size={18}/>{t('warning')}</p>
    <p className="bq-market-form-hint">{t('replaceNote')}</p>
    {loading?<p>…</p>:<>
     {photoGroup('logo',logo,setLogo,1)}
     {photoGroup('cover',cover,setCover,1)}
     {photoGroup('gallery',gallery,setGallery,6)}
    </>}
    {error&&<p className="bq-market-error" role="alert">{t(error as 'error'|'limit')}</p>}
    {!loading&&!changed&&<p className="bq-market-form-hint">{t('unchanged')}</p>}
    <button type="button" className="bq-market-add" disabled={busy||loading||!changed} onClick={submit}><Check size={17}/>{t('save')}</button>
   </div>
  </section>
 </div>;
}
