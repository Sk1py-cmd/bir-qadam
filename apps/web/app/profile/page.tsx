import Link from 'next/link';
import {ArrowUpRight,ChevronRight,ClipboardList,Handshake,Settings2,UserRound} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T} from '../components/Language';
import './profile.css';

export default function ProfilePage(){
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-account-page" aria-labelledby="bq-account-title">
   <header className="bq-account-heading">
    <span className="bq-account-eyebrow">BIR QADAM</span>
    <h1 id="bq-account-title"><T k="figma.profile"/></h1>
   </header>
   <div className="bq-account-guest">
    <span className="bq-account-avatar"><UserRound size={27} strokeWidth={1.8} aria-hidden="true"/></span>
    <div className="bq-account-guest-content">
     <strong><T k="profile.guest"/></strong>
     <p><T k="profile.guestNotice"/></p>
    </div>
   </div>
   <section className="bq-account-section" aria-labelledby="bq-account-sections-title">
    <h2 id="bq-account-sections-title"><T k="profile.sections"/></h2>
    <div className="bq-account-grid">
     <Link className="bq-account-tile" href="/orders">
      <span className="bq-account-tile-icon"><ClipboardList size={23} aria-hidden="true"/></span>
      <strong><T k="orders.my"/></strong>
      <small><T k="profile.ordersDesc"/></small>
      <ChevronRight className="bq-account-chevron" size={19} aria-hidden="true"/>
     </Link>
     <Link className="bq-account-tile" href="/settings">
      <span className="bq-account-tile-icon"><Settings2 size={23} aria-hidden="true"/></span>
      <strong><T k="settings.open"/></strong>
      <small><T k="profile.settingsDesc"/></small>
      <ChevronRight className="bq-account-chevron" size={19} aria-hidden="true"/>
     </Link>
    </div>
   </section>
   <section className="bq-account-section bq-account-business" aria-labelledby="bq-account-business-title">
    <h2 id="bq-account-business-title"><T k="profile.business"/></h2>
    <Link className="bq-account-partner" href="/apply">
     <span className="bq-account-tile-icon"><Handshake size={21} aria-hidden="true"/></span>
     <span><strong><T k="profile.join"/></strong><small><T k="profile.businessDesc"/></small></span>
     <ArrowUpRight size={18} aria-hidden="true"/>
    </Link>
   </section>
  </section>
 </MarketplaceChrome>;
}
