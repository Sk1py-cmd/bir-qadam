'use client';
import Link from 'next/link';
import {ArrowUpRight,Handshake,Megaphone} from 'lucide-react';
import {useLanguage} from './Language';
import './market-discovery.css';
const labels={
 partners:{ru:'Проверенные партнёры',uz:'Tasdiqlangan hamkorlar',en:'Approved partners'},
 classifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 note:{ru:'Реальные предложения после проверки',uz:'Tekshiruvdan o‘tgan haqiqiy takliflar',en:'Real listings after review'}
} as const;
export default function MarketplaceDiscoveryLinks(){
 const {locale}=useLanguage();
 return <div className="bq-discovery-links">
  <Link href="/market/partners"><Handshake size={19}/><span><strong>{labels.partners[locale]}</strong><small>{labels.note[locale]}</small></span><ArrowUpRight size={18}/></Link>
  <Link href="/market/classifieds"><Megaphone size={19}/><span><strong>{labels.classifieds[locale]}</strong><small>{labels.note[locale]}</small></span><ArrowUpRight size={18}/></Link>
 </div>;
}
