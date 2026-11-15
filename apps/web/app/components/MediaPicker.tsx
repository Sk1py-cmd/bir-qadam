'use client';
import {useEffect,useState,type ChangeEvent} from 'react';
import {Camera,ChevronLeft,ChevronRight,Trash2} from 'lucide-react';
import './media-picker.css';
export type MediaEntry={id:string;file:File;url:string};
const labels={
 select:{ru:'Выбрать фото',uz:'Rasm tanlash',en:'Choose photos'},
 replace:{ru:'Заменить фото',uz:'Rasmni almashtirish',en:'Replace photo'},
 remove:{ru:'Удалить',uz:'O‘chirish',en:'Remove'},
 previous:{ru:'Раньше',uz:'Oldinga',en:'Move earlier'},
 next:{ru:'Позже',uz:'Keyinga',en:'Move later'},
 limit:{ru:'Максимум',uz:'Eng ko‘pi',en:'Maximum'},
 format:{ru:'JPEG, PNG, WebP · фото оптимизируются перед отправкой',uz:'JPEG, PNG, WebP · suratlar avtomatik ixchamlanadi',en:'JPEG, PNG, WebP · photos optimized before upload'},
 tooBig:{ru:'Не удалось добавить: проверьте формат, количество и размер. Общий предел для анкеты — 3,2 МБ.',uz:'Rasm qo‘shilmadi. Format, son va hajmni tekshiring. Anketa jami 3,2 MB.',en:'Could not add images. Check type, count and size. Application limit is 3.2 MB.'}
} as const;
export default function MediaPicker({title,max,files,onChange,locale,totalBytes=3355443,compact=false}:{title:string;max:number;files:File[];onChange:(files:File[])=>void;locale:'uz'|'ru'|'en';totalBytes?:number;compact?:boolean}){
 const [urls,setUrls]=useState<string[]>([]);
 const [error,setError]=useState(false);
 useEffect(()=>{const list=files.map(f=>URL.createObjectURL(f));setUrls(list);return()=>list.forEach(u=>URL.revokeObjectURL(u));},[files]);
 const shrink=async(file:File):Promise<File>=>{
  if(file.size<=240000)return file;
  const temp=URL.createObjectURL(file);
  try{
   const image=await new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('image'));img.src=temp;
   });
   const scale=Math.min(1,1400/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas');
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   let result:Blob|null=null;
   for(const quality of [.83,.72,.6,.47]){
    result=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(result&&result.size<=255000)break;
   }
   if(!result||result.size>1048576)throw Error('size');
   return new File([result],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg',lastModified:Date.now()});
  }finally{URL.revokeObjectURL(temp)}
 };
 const pick=async(e:ChangeEvent<HTMLInputElement>)=>{
  const incoming=Array.from(e.target.files||[]);e.target.value='';
  if(!incoming.length)return;
  if(files.length+incoming.length>max||incoming.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type))){setError(true);return}
  try{
   const processed=await Promise.all(incoming.map(shrink));
   const combined=[...files,...processed];
   if(combined.length>max||combined.some(f=>f.size<32||f.size>1048576)||
     combined.reduce((n,f)=>n+f.size,0)>totalBytes){setError(true);return}
   setError(false);onChange(combined);
  }catch{setError(true)}
 };
 const swap=(i:number,j:number)=>{const next=[...files];[next[i],next[j]]=[next[j],next[i]];onChange(next)};
 const t=(key:keyof typeof labels)=>labels[key][locale];
 return <div className={'bq-media-picker'+(compact?' is-compact':'')}>
  <div className="bq-media-picker-top"><strong>{title}</strong><span>{files.length}/{max}</span></div>
  {files.length>0&&<div className="bq-media-picker-grid">{files.map((file,i)=><div className="bq-media-item" key={file.name+':'+file.lastModified+':'+i}>
   {urls[i]&&<img src={urls[i]} alt={title+' '+(i+1)} loading="lazy"/>}
   <div className="bq-media-controls">
    {max>1&&<button type="button" disabled={i===0} aria-label={t('previous')} onClick={()=>swap(i,i-1)}><ChevronLeft size={15}/></button>}
    {max>1&&<button type="button" disabled={i===files.length-1} aria-label={t('next')} onClick={()=>swap(i,i+1)}><ChevronRight size={15}/></button>}
    <button type="button" aria-label={t('remove')} onClick={()=>onChange(files.filter((_,index)=>index!==i))}><Trash2 size={15}/></button>
   </div>
  </div>)}</div>}
  {files.length<max&&<label className="bq-media-select"><Camera size={17}/>{t('select')}<input type="file" accept="image/jpeg,image/png,image/webp" multiple={max>1} onChange={pick}/></label>}
  <small>{t('format')}</small>
  {error&&<p role="alert" className="bq-media-error">{t('tooBig')}</p>}
 </div>;
}
