'use client';
import {useEffect,useState} from 'react';
import {Heart} from 'lucide-react';
import {useLanguage} from './Language';
import {readSavedPartners,SAVED_EVENT,toggleSavedPartner,type SavedPartner} from '../lib/guest-saved';

const labels={
 uz:{save:'Saqlash',remove:'Saqlanganlardan olib tashlash',saved:'Saqlangan',error:'Brauzerda saqlab bo‘lmadi'},
 ru:{save:'В избранное',remove:'Убрать из избранного',saved:'Сохранено',error:'Не удалось сохранить в браузере'},
 en:{save:'Save',remove:'Remove from saved',saved:'Saved',error:'Could not save in this browser'}
} as const;
export default function SavePartnerButton({partner}:{partner:SavedPartner}){
 const {locale}=useLanguage(),t=labels[locale];
 const [saved,setSaved]=useState(false);
 const [ready,setReady]=useState(false);
 const [error,setError]=useState(false);
 useEffect(()=>{
  const refresh=()=>{setSaved(readSavedPartners().some(item=>item.id.toLowerCase()===partner.id.toLowerCase()));setReady(true)};
  refresh();
  window.addEventListener(SAVED_EVENT,refresh);
  window.addEventListener('storage',refresh);
  return()=>{window.removeEventListener(SAVED_EVENT,refresh);window.removeEventListener('storage',refresh)};
 },[partner.id]);
 const toggle=()=>{
  const result=toggleSavedPartner(partner);
  if(!result){setError(true);return;}
  setSaved(result.saved);setError(false);
 };
 return <span className="bq-save-partner-wrap">
  <button type="button" disabled={!ready} className={'bq-save-partner'+(saved?' is-saved':'')}
   aria-pressed={saved} aria-label={saved?t.remove:t.save} onClick={toggle}>
   <Heart size={17} fill={saved?'currentColor':'none'} aria-hidden="true"/>
   <span>{saved?t.saved:t.save}</span>
  </button>
  {error&&<small role="alert" className="bq-save-partner-error">{t.error}</small>}
 </span>;
}
