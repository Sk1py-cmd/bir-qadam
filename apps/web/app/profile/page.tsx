import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,ChevronRight,ClipboardList,Handshake,LockKeyhole,Settings2,ShieldCheck,UserRound} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T} from '../components/Language';
import './profile.css';

export default function ProfilePage(){
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-account-page" aria-labelledby="bq-account-title">
   <Link href="/" className="bq-account-return"><ArrowLeft size={16} aria-hidden="true"/><T k="figma.backHome"/></Link>
   <header className="bq-account-heading">
    <span className="bq-account-eyebrow">BIR QADAM / ACCOUNT</span>
    <h1 id="bq-account-title"><T k="figma.profile"/></h1>
    <p><T k="profile.shortIntro"/></p>
   </header>

   <div className="bq-account-identity">
    <span className="bq-account-avatar"><UserRound size={26} strokeWidth={1.7} aria-hidden="true"/></span>
    <div className="bq-account-identity-copy">
     <strong><T k="profile.guest"/></strong>
     <span><T k="profile.guestSubtitle"/></span>
    </div>
    <span className="bq-account-state"><span aria-hidden="true"/><T k="profile.guestBadge"/></span>
   </div>
   <div className="bq-account-signin-note">
    <LockKeyhole size={16} aria-hidden="true"/>
    <p><T k="profile.authUnavailable"/></p>
   </div>

   <section className="bq-account-section" aria-labelledby="bq-account-sections-title">
    <h2 id="bq-account-sections-title"><T k="profile.sections"/></h2>
    <div className="bq-account-actions">
     <Link className="bq-account-action" href="/orders">
      <span className="bq-account-action-icon"><ClipboardList size={19} aria-hidden="true"/></span>
      <span className="bq-account-action-text"><strong><T k="orders.my"/></strong><small><T k="profile.ordersDesc"/></small></span>
      <ChevronRight size={18} aria-hidden="true" className="bq-account-action-chevron"/>
     </Link>
     <Link className="bq-account-action" href="/settings">
      <span className="bq-account-action-icon"><Settings2 size={19} aria-hidden="true"/></span>
      <span className="bq-account-action-text"><strong><T k="settings.open"/></strong><small><T k="profile.settingsDesc"/></small></span>
      <ChevronRight size={18} aria-hidden="true" className="bq-account-action-chevron"/>
     </Link>
    </div>
   </section>
   <section className="bq-account-section bq-account-business" aria-labelledby="bq-account-business-title">
    <h2 id="bq-account-business-title"><T k="profile.business"/></h2>
    <Link className="bq-account-action bq-account-partner" href="/apply">
     <span className="bq-account-action-icon"><Handshake size={19} aria-hidden="true"/></span>
     <span className="bq-account-action-text"><strong><T k="profile.join"/></strong><small><T k="profile.businessDesc"/></small></span>
     <ArrowUpRight size={18} aria-hidden="true" className="bq-account-action-chevron"/>
    </Link>
   </section>
   <p className="bq-account-privacy"><ShieldCheck size={15} aria-hidden="true"/><T k="profile.safeNotice"/></p>
  </section>
 </MarketplaceChrome>;
}
