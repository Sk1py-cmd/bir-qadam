import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Bell,ChevronDown,ChevronRight,ClipboardList,CreditCard,Gift,Handshake,Heart,Headphones,Home,LockKeyhole,MapPin,MessageCircle,Megaphone,Settings2,ShieldCheck,UserRound,CarFront} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {cookies} from 'next/headers';
import {pool} from '../lib/admin-server';
import {CUSTOMER_COOKIE,customerFromToken} from '../lib/customer-auth';
import CustomerSignOut from './CustomerSignOut';
import RolePhoneLink from '../components/RolePhoneLink';
import {T} from '../components/Language';
import './profile.css';

const quick=[
 {id:'orders',href:'/orders',label:'profile.ordersQuick',desc:'profile.ordersDesc',Icon:ClipboardList,soon:false},
 {id:'rides',href:null,label:'profile.rides',desc:'profile.ridesDesc',Icon:CarFront,soon:true},
 {id:'saved',href:'/saved',label:'profile.saved',desc:'profile.savedDesc',Icon:Heart,soon:false}
] as const;
const future=[
 {id:'addresses',label:'profile.addresses',desc:'profile.addressesDesc',Icon:MapPin},
 {id:'myAds',label:'profile.myAds',desc:'profile.myAdsDesc',Icon:Megaphone},
 {id:'messages',label:'profile.messages',desc:'profile.messagesDesc',Icon:MessageCircle},
 {id:'payments',label:'profile.payments',desc:'profile.paymentsDesc',Icon:CreditCard},
 {id:'bonuses',label:'profile.bonuses',desc:'profile.bonusesDesc',Icon:Gift},
 {id:'notifications',label:'profile.notifications',desc:'profile.notificationsDesc',Icon:Bell}
] as const;

export default async function ProfilePage(){
 let customer:null|{name:string;phone:string}=null;
 try{
  const token=(await cookies()).get(CUSTOMER_COOKIE)?.value;
  if(token){
   const db=pool(),customerId=await customerFromToken(db,token);
   if(customerId){
    const result=await db.query('SELECT COALESCE(NULLIF(BTRIM(display_name),\'\'),\'BIR QADAM\') AS name, phone FROM users WHERE id=$1 AND role=\'customer\' LIMIT 1',[customerId]);
    if(result.rowCount)customer=result.rows[0];
   }
  }
 }catch{/* A failed DB must never falsely display an authenticated account. */}
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-account-page" aria-labelledby="bq-account-title">
   <Link href="/" className="bq-account-return"><ArrowLeft size={16} aria-hidden="true"/><T k="figma.backHome"/></Link>
   <header className="bq-account-heading">
    <span className="bq-account-eyebrow">BIR QADAM</span>
    <h1 id="bq-account-title"><T k="figma.profile"/></h1>
    <p><T k="profile.shortIntro"/></p>
   </header>
   <div className="bq-account-identity">
    <span className="bq-account-avatar"><UserRound size={26} strokeWidth={1.7} aria-hidden="true"/></span>
    <div className="bq-account-identity-copy">
     <strong>{customer?customer.name:<T k="profile.guest"/>}</strong>
     <span>{customer?customer.phone:<T k="profile.guestSubtitle"/>}</span>
    </div>
    <span className="bq-account-state"><span aria-hidden="true"/>{customer?<ShieldCheck size={15} aria-label="Verified"/>:<T k="profile.guestBadge"/>}</span>
   </div>
   {customer?<CustomerSignOut/>:<>
    <div className="bq-account-signin-note"><LockKeyhole size={16} aria-hidden="true"/><p><T k="profile.authUnavailable"/></p></div>
    <div style={{margin:'0 0 22px'}}><RolePhoneLink role="customer"/></div>
   </>}

   <section className="bq-account-section" aria-labelledby="bq-account-quick-title">
    <h2 id="bq-account-quick-title"><T k="profile.quick"/></h2>
    <div className="bq-account-quick-grid">
     {quick.map(({id,href,label,desc,Icon,soon})=>{
      const inner=<>
       <span className="bq-account-quick-icon"><Icon size={21} aria-hidden="true"/></span>
       <strong><T k={label}/></strong>
       <small><T k={desc}/></small>
       {soon?<span className="bq-account-soon"><T k="profile.soon"/></span>:
        <ChevronRight size={17} className="bq-account-quick-arrow" aria-hidden="true"/>}
      </>;
      return href?<Link href={href} className="bq-account-quick-tile" key={id}>{inner}</Link>:
       <div className="bq-account-quick-tile is-upcoming" key={id}>{inner}</div>;
     })}
    </div>
   </section>

   <details className="bq-account-future">
    <summary>
     <span className="bq-account-future-symbol"><UserRound size={19} aria-hidden="true"/></span>
     <span className="bq-account-future-copy"><strong><T k="profile.accountGroup"/></strong><small><T k="profile.futureDesc"/></small></span>
     <span className="bq-account-future-count">{future.length}</span>
     <ChevronDown className="bq-account-future-chevron" size={18} aria-hidden="true"/>
    </summary>
    <div className="bq-account-future-grid">
     {future.map(({id,label,desc,Icon})=>{
      const content=<>
       <span className="bq-account-upcoming-icon"><Icon size={18} aria-hidden="true"/></span>
       <span className="bq-account-upcoming-copy"><strong><T k={label}/></strong><small><T k={desc}/></small></span>
       <span className="bq-account-soon"><T k="profile.soon"/></span>
      </>;
      return id==='myAds'
       ?<Link className="bq-account-upcoming bq-account-upcoming-link" href="/my-classifieds" key={id}>{content}</Link>
       :<div className="bq-account-upcoming" key={id}>{content}</div>;
     })}
    </div>
   </details>

   <section className="bq-account-section bq-account-preferences" aria-labelledby="bq-account-preferences-title">
    <h2 id="bq-account-preferences-title"><T k="profile.preferencesGroup"/></h2>
    <div className="bq-account-actions">
     <Link className="bq-account-action" href="/settings">
      <span className="bq-account-action-icon"><Settings2 size={19} aria-hidden="true"/></span>
      <span className="bq-account-action-text"><strong><T k="settings.open"/></strong><small><T k="profile.settingsDesc"/></small></span>
      <ChevronRight size={18} className="bq-account-action-chevron" aria-hidden="true"/>
     </Link>
     <Link className="bq-account-action" href="/help">
      <span className="bq-account-action-icon"><Headphones size={19} aria-hidden="true"/></span>
      <span className="bq-account-action-text"><strong><T k="profile.help"/></strong><small><T k="profile.helpDesc"/></small></span>
      <ChevronRight size={18} className="bq-account-action-chevron" aria-hidden="true"/>
     </Link>
     <div className="bq-account-action is-upcoming">
      <span className="bq-account-action-icon"><ShieldCheck size={19} aria-hidden="true"/></span>
      <span className="bq-account-action-text"><strong><T k="profile.security"/></strong><small><T k="profile.securityDesc"/></small></span>
      <span className="bq-account-soon"><T k="profile.soon"/></span>
     </div>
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
   <p className="bq-account-privacy"><ShieldCheck size={15} aria-hidden="true"/><T k="profile.guestStorage"/></p>
  </section>
 </MarketplaceChrome>;
}
