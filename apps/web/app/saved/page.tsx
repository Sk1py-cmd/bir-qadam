'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Heart,MapPin,Store} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import SavePartnerButton from '../components/SavePartnerButton';
import {useLanguage} from '../components/Language';
import {readSavedPartners,SAVED_EVENT,type SavedPartner} from '../lib/guest-saved';
import '../components/save-partner.css';
import '../components/account-subpage-header.css';
import './saved.css';

const copy={
 uz:{title:'Saqlanganlar',description:'Sizga yoqqan hamkorlarni shu yerda topasiz.',local:'Hozircha faqat shu brauzerda saqlanadi. Hisoblararo sinxronlash hali mavjud emas.',empty:'Hozircha saqlanganlar yo‘q',emptyDesc:'Hamkorlar sahifasida yoqqan joyni oching va «Saqlash» tugmasini bosing.',explore:'Hamkorlarni ko‘rish',back:'Profilga qaytish',open:'Ko‘rish'},
 ru:{title:'Избранное',description:'Здесь хранятся понравившиеся партнёры.',local:'Пока сохраняется только в этом браузере. Синхронизация между устройствами ещё недоступна.',empty:'Пока ничего не сохранено',emptyDesc:'Откройте интересующего партнёра в каталоге и нажмите «В избранное».',explore:'Смотреть партнёров',back:'Назад в профиль',open:'Открыть'},
 en:{title:'Saved',description:'Partners you have saved for later.',local:'Saved only in this browser for now. Account and cross-device syncing are not available yet.',empty:'Nothing saved yet',emptyDesc:'Open a partner in the directory and tap Save.',explore:'Browse partners',back:'Back to profile',open:'Open'}
} as const;
export default function SavedPage(){
 const {locale}=useLanguage(),t=copy[locale];
 const [items,setItems]=useState<SavedPartner[]>([]);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const refresh=()=>{setItems(readSavedPartners());setReady(true)};
  refresh();
  window.addEventListener(SAVED_EVENT,refresh);
  window.addEventListener('storage',refresh);
  return()=>{window.removeEventListener(SAVED_EVENT,refresh);window.removeEventListener('storage',refresh)};
 },[]);
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-saved-page">
   <Link className="bq-subpage-back" href="/profile"><ArrowLeft size={16}/>{t.back}</Link>
   <header><span className="bq-subpage-eyebrow">BIR QADAM</span><h1>{t.title}</h1><p>{t.description}</p></header>
   <p className="bq-saved-local"><Heart size={15}/>{t.local}</p>
   {!ready?<p aria-live="polite">…</p>:items.length===0?
    <div className="bq-saved-empty"><span className="bq-saved-empty-icon"><Heart size={30}/></span>
     <h2>{t.empty}</h2><p>{t.emptyDesc}</p>
     <Link href="/market/partners">{t.explore}<ArrowUpRight size={16}/></Link>
    </div>:
    <div className="bq-saved-list">
     {items.map(item=><article className="bq-saved-item" key={item.id}>
      <span className="bq-saved-item-symbol"><Store size={19}/></span>
      <div className="bq-saved-item-copy"><strong>{item.name}</strong><small><MapPin size={13}/>{item.city}</small></div>
      <SavePartnerButton partner={item}/>
      <Link className="bq-saved-open" aria-label={t.open+': '+item.name} href={'/market/partners/'+item.id}><ArrowUpRight size={18}/></Link>
     </article>)}
    </div>}
  </section>
 </MarketplaceChrome>;
}
