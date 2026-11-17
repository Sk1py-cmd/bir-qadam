'use client';
import {useEffect,useState,type FormEvent} from 'react';

const labels={
 ru:['Товары','Название товара','Цена, сум','Фото (JPG, PNG, WebP, до 1 МБ)','Отправить на проверку','Изменить цену','Нет в наличии','В каталоге','Скрыт','Не удалось выполнить действие','Товаров пока нет','Загрузка…','Сохранено'],
 uz:['Mahsulotlar','Mahsulot nomi','Narxi, so‘m','Rasm (JPG, PNG, WebP, 1 MB gacha)','Tekshiruvga yuborish','Narxni saqlash','Sotuvda yo‘q','Katalogda','Yashirilgan','Amal bajarilmadi','Hozircha mahsulot yo‘q','Yuklanmoqda…','Saqlandi'],
 en:['Products','Product name','Price, UZS','Photo (JPG, PNG, WebP, up to 1 MB)','Submit for review','Save price','Out of stock','Listed','Hidden','Could not complete the action','No products yet','Loading…','Saved']
};
type Item={id:string;title:string;price:string|null;active:boolean};
export default function StoreProducts({store,locale}:{store:string;locale:keyof typeof labels}){
 const t=labels[locale], url='/api/partner/stores/'+store+'/offers';
 const [open,setOpen]=useState(false),[items,setItems]=useState<Item[]|null>(null);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[version,setVersion]=useState(0);
 useEffect(()=>{
  if(!open)return;
  const ctrl=new AbortController();
  fetch(url,{signal:ctrl.signal,cache:'no-store'}).then(async r=>{
   if(!r.ok)throw Error();
   const result=await r.json();
   if(!ctrl.signal.aborted)setItems(result.offers);
  }).catch(()=>{if(!ctrl.signal.aborted)setMessage(t[9]);});
  return ()=>ctrl.abort();
 },[url,open,version,t]);
 async function save(method:'POST'|'PATCH',body:FormData|object){
  setBusy(true);setMessage('');
  try{
   const form=body instanceof FormData;
   const r=await fetch(url,{method,headers:{'X-BQ-Partner':'1',...(!form?{'Content-Type':'application/json'}:{})},body:form?body as FormData:JSON.stringify(body)});
   if(!r.ok)throw Error();
   setVersion(v=>v+1);setMessage(t[12]);return true;
  }catch{setMessage(t[9]);return false;}finally{setBusy(false);}
 }
 async function create(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget;
  if(await save('POST',new FormData(form)))form.reset();
 }
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>{t[0]}</summary>
 {open&&<><form onSubmit={create}><fieldset disabled={busy} style={{display:'grid',gap:8}}>
 <label>{t[1]} <input required name="title" minLength={2} maxLength={120}/></label>
 <label>{t[2]} <input required name="price" type="number" min={0} step={1}/></label>
 <label>{t[3]} <input required name="photo" type="file" accept="image/jpeg,image/png,image/webp"/></label>
 <button>{t[4]}</button></fieldset></form>
 <p role="status">{message}</p>
 {items===null?<p>{message?'':t[11]}</p>:items.length===0?<p>{t[10]}</p>:items.map(item=>
 <form key={item.id+':'+item.price} onSubmit={e=>{e.preventDefault();void save('PATCH',{action:'price',id:item.id,price:Number(new FormData(e.currentTarget).get('price'))});}}>
 <fieldset disabled={busy}><legend>{item.title} · {item.active?t[7]:t[8]}</legend>
 <label>{t[2]} <input name="price" required type="number" min={0} step={1} defaultValue={item.price??''}/></label>
 <button>{t[5]}</button>{item.active&&<button type="button" onClick={()=>void save('PATCH',{action:'withdraw',id:item.id})}>{t[6]}</button>}
 </fieldset></form>)}</>}
 </details>;
}
