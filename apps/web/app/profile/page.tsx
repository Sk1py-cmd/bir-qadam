import Link from 'next/link';
import {ChevronRight,ClipboardList,Settings2,UserRound} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T} from '../components/Language';
export default function ProfilePage(){
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-profile-page">
   <h1><T k="figma.profile"/></h1>
   <div className="bq-profile-page-card"><UserRound size={35} aria-hidden="true"/><p><T k="figma.profileIntro"/></p></div>
   <Link className="bq-profile-page-link" href="/orders"><ClipboardList size={21}/><span><T k="orders.my"/></span><ChevronRight size={19}/></Link>
   <Link className="bq-profile-page-link" href="/settings"><Settings2 size={21}/><span><T k="settings.open"/></span><ChevronRight size={19}/></Link>
  </section>
 </MarketplaceChrome>;
}
