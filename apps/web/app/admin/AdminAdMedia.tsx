'use client';
import {useCallback,useEffect,useState} from 'react';
import {Camera,Check,ShieldCheck,Trash2,X} from 'lucide-react';
import {useLanguage} from '../components/Language';
import MediaPicker from '../components/MediaPicker';

type Photo={id:string;position:number;url:string};
const words={
 title:{ru:'Фотографии объявления',uz:'E’lon fotosuratlari',en:'Listing photos'},
 intro:{ru:'До 6 фотографий. Их увидят покупатели только после проверки объявления.',uz:'6 tagacha rasm. Xaridorlarga faqat tekshiruvdan so‘ng ko‘rinadi.',en:'Up to 6 photos, visible to buyers only after listing review.'},
 existing:{ru:'Загруженные фото',uz:'Yuklangan rasmlar',en:'Uploaded photos'},
 select:{ru:'Добавить фотографии',uz:'Suratlar qo‘shish',en:'Add photos'},
 save:{ru:'Загрузить фотографии',uz:'Suratlarni yuklash',en:'Upload photos'},
 close:{ru:'Закрыть',uz:'Yopish',en:'Close'},
 remove:{ru:'Удалить фото',uz:'Suratni o‘chirish',en:'Delete photo'},
 saved:{ru:'Фото сохранены. Объявление отправлено на проверку.',uz:'Suratlar saqlandi. E’lon tekshiruvga yuborildi.',en:'Photos saved. Listing returned to review.'},
 failed:{ru:'Не удалось загрузить фото. Уже сохранённые изображения останутся; попробуйте ещё раз.',uz:'Foto yuklanmadi. Saqlangan rasmlar qoladi. Qayta urinib ko‘ring.',en:'Could not upload a photo. Saved photos remain; please retry.'},
 unavailable:{ru:'Хранилище фотографий пока недоступно. Объявление сохранено, но фото не загружены.',uz:'Foto xotirasi hozir mavjud emas. E’lon saqlandi, rasmlar yo‘q.',en:'Photo storage is unavailable. The listing was saved without photos.'},
 full:{ru:'Достигнут предел — 6 фото',uz:'6 ta rasm limiti to‘ldi',en:'Six-photo limit reached'},
 pending:{ru:'После изменения фото объявление снова проходит модерацию.',uz:'Foto o‘zgarsa, e’lon qayta tekshiriladi.',en:'Photo changes return the listing to moderation.'}
} as const;
export default function AdminAdMedia({id,title,initialFiles=[],onClose,onSaved}:{
 id:string;title:string;initialFiles?:File[];onClose:()=>void;onSaved:()=>void
}){
 const {locale}=useLanguage(),t=(key:keyof typeof words)=>words[key][locale];
 const [existing,setExisting]=useState<Photo[]>([]);
 const [files,setFiles]=useState<File[]>(initialFiles);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const base='/api/admin/classifieds/'+id+'/media';
 const load=useCallback(async()=>{
  const response=await fetch(base,{cache:'no-store',credentials:'same-origin'});
  if(response.status===401){window.location.assign('/admin/login');return}
  if(!response.ok)throw Error('unavailable');
  const body=await response.json() as {data:Photo[]};
  setExisting(body.data);
 },[base]);
 useEffect(()=>{void load().catch(()=>setError('unavailable')).finally(()=>setLoading(false));},[load]);
 const upload=async()=>{
  if(busy||!files.length||loading||files.length+existing.length>6)return;
  setBusy(true);setError('');setNotice('');
  try{
   // Remove each successfully uploaded image from the draft immediately.
   // Retry cannot accidentally duplicate previous successful uploads.
   for(const file of files){
    const data=new FormData();data.append('photo',file);
    const response=await fetch(base,{method:'POST',body:data,credentials:'same-origin',headers:{'X-BQ-Admin':'1'}});
    if(response.status===401){window.location.assign('/admin/login');return}
    if(!response.ok)throw Error('upload');
    setFiles(current=>current.slice(1));
   }
   await load();onSaved();setNotice('saved');
  }catch{setError('failed');await load().catch(()=>{})}
  finally{setBusy(false)}
 };
 const remove=async(photo:Photo)=>{
  if(busy||loading)return;
  setBusy(true);setError('');setNotice('');
  try{
   const response=await fetch(base+'/'+photo.id,{method:'DELETE',credentials:'same-origin',headers:{'X-BQ-Admin':'1'}});
   if(!response.ok)throw Error('remove');
   await load();onSaved();setNotice('saved');
  }catch{setError('failed')}
  finally{setBusy(false)}
 };
 const slots=Math.max(0,6-existing.length);
 return <div className="bq-market-overlay" onPointerDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
  <section className="bq-market-sheet bq-ad-media-sheet" role="dialog" aria-modal="true" aria-labelledby="bq-ad-media-title">
   <div className="bq-market-sheet-head"><div><h2 id="bq-ad-media-title">{t('title')}</h2><p>{title}</p></div>
    <button type="button" aria-label={t('close')} disabled={busy} onClick={onClose}><X size={19}/></button></div>
   <div className="bq-ad-media-body">
    <p className="bq-ad-media-intro"><Camera size={18}/>{t('intro')}</p>
    <p className="bq-ad-media-note"><ShieldCheck size={16}/>{t('pending')}</p>
    {error&&<p className="bq-market-error" role="alert">{t(error==='unavailable'?'unavailable':'failed')}</p>}
    {notice&&<p className="bq-ad-media-success" role="status"><Check size={16}/>{t('saved')}</p>}
    {loading?<p>…</p>:<>
     <h3>{t('existing')} · {existing.length}/6</h3>
     {existing.length>0&&<div className="bq-ad-media-existing">{existing.map(photo=><div key={photo.id}>
      <img src={photo.url} alt={title+' '+(photo.position+1)} loading="lazy"/>
      <button type="button" disabled={busy} onClick={()=>void remove(photo)} aria-label={t('remove')}><Trash2 size={17}/></button>
     </div>)}</div>}
     {slots>0?<MediaPicker title={t('select')} max={slots} files={files} onChange={setFiles} locale={locale} totalBytes={3355443}/>:
      <p className="bq-market-form-hint">{t('full')}</p>}
    </>}
   </div>
   <div className="bq-ad-media-actions">
    <button type="button" onClick={onClose} disabled={busy}>{t('close')}</button>
    <button type="button" onClick={()=>void upload()} disabled={loading||busy||!files.length||files.length>slots}>
     <Check size={17}/>{t('save')}{files.length>0?' ('+files.length+')':''}
    </button>
   </div>
  </section>
 </div>;
}
