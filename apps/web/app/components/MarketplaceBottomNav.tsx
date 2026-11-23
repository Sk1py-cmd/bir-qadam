import Link from 'next/link';
import {House,Megaphone,Newspaper,UserRound} from 'lucide-react';
import {T} from './Language';
import BrandLogo from './BrandLogo';

// There is only one service catalog, on the home screen. Do not render a
// second bottom tab that points back to the same home page.
export type ActiveTab='home'|'services'|'shops'|'taxi'|'ads'|'news'|'profile';

export default function MarketplaceBottomNav({active}:{active:ActiveTab}){
 const selected=['home','services','shops','taxi'].includes(active)?'home':active;
 const links=[
  {href:'/',tab:'home',Icon:House,key:'figma.tabHome'},
  {href:'/services/classifieds',tab:'ads',Icon:Megaphone,key:'figma.ads'},
  {href:'/news',tab:'news',Icon:Newspaper,key:'figma.news'},
  {href:'/profile',tab:'profile',Icon:UserRound,key:'figma.profile'}
 ] as const;
 return <nav className="bq-market-tabbar bq-figma-tabbar" aria-label="BIR QADAM">
  <BrandLogo className="bq-desktop-brand"/>
  {links.map(({href,tab,Icon,key})=><Link key={tab} href={href}
   aria-current={selected===tab?'page':undefined} className={selected===tab?'is-active':undefined}>
   <span className="bq-figma-tab-icon"><Icon size={21}/></span><span><T k={key}/></span>
  </Link>)}
 </nav>;
}
