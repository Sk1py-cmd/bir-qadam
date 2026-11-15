'use client';
import Link from 'next/link';
import {ArrowUpRight,Handshake,Megaphone,UserRoundPlus} from 'lucide-react';
import {useLanguage} from './Language';
import './market-discovery.css';
const labels={
 partners:{ru:'Проверенные партнёры',uz:'Tasdiqlangan hamkorlar',en:'Approved partners'},
 classifieds:{ru:'Объявления',uz:'E’lonlar',en:'Classifieds'},
 join:{ru:'Стать партнёром',uz:'Hamkor bo‘lish',en:'Become a partner'},
 joinNote:{ru:'Отправьте заявку на подключение',uz:'Hamkorlik uchun ariza yuboring',en:'Apply to join the platform'},
 note:{ru:'Реальные предложения после проверки',uz:'Tekshiruvdan o‘tgan haqiqiy takliflar',en:'Real listings after review'}
} as const;
export default function MarketplaceDiscoveryLinks(){
 const {locale}=useLanguage();
 return <div className="bq-discovery-links">
  <Link href="/market/partners"><Handshake size={19}/><span><strong>{labels.partners[locale]}</strong><small>{labels.note[locale]}</small></span><ArrowUpRight size={18}/></Link>
  <Link href="/market/classifieds"><Megaphone size={19}/><span><strong>{labels.classifieds[locale]}</strong><small>{labels.note[locale]}</small></span><ArrowUpRight size={18}/></Link>
  <Link className="bq-discovery-join" href="/apply"><UserRoundPlus size={19}/><span><strong>{labels.join[locale]}</strong><small>{labels.joinNote[locale]}</small></span><ArrowUpRight size={18}/></Link>
 </div>;
}
