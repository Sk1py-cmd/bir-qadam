'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {House,LayoutGrid,Megaphone,Newspaper,UserRound} from 'lucide-react';
import {T} from './Language';

export type ActiveTab='home'|'services'|'shops'|'taxi'|'ads'|'news'|'profile';

// The Services tab opens the single home catalog. Keep selected tab in sync
// with the home hash, including browser back/forward and direct deep links.
export default function MarketplaceBottomNav({active}:{active:ActiveTab}){
 const pathname=usePathname();
 const [homeServices,setHomeServices]=useState(false);
 useEffect(()=>{
  const sync=()=>setHomeServices(window.location.pathname==='/'&&window.location.hash==='#all-services');
  sync();
  window.addEventListener('hashchange',sync);
  window.addEventListener('popstate',sync);
  return()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync)};
 },[pathname]);
 const is=(key:ActiveTab)=>{
  if(key==='services')return ['services','shops','taxi'].includes(active)||(active==='home'&&homeServices);
  if(key==='home')return active==='home'&&!homeServices;
  return active===key;
 };
 const links=[
  {href:'/',tab:'home',Icon:House,key:'figma.tabHome'},
  {href:'/#all-services',tab:'services',Icon:LayoutGrid,key:'nav.services'},
  {href:'/services/classifieds',tab:'ads',Icon:Megaphone,key:'figma.ads'},
  {href:'/news',tab:'news',Icon:Newspaper,key:'figma.news'},
  {href:'/profile',tab:'profile',Icon:UserRound,key:'figma.profile'}
 ] as const;
 return <nav className="bq-market-tabbar bq-figma-tabbar" aria-label="BIR QADAM">
  {links.map(({href,tab,Icon,key})=><Link key={tab} href={href}
   onClick={()=>setHomeServices(tab==='services')}
   aria-current={is(tab)?'page':undefined} className={is(tab)?'is-active':undefined}>
   <span className="bq-figma-tab-icon"><Icon size={21}/></span><span><T k={key}/></span>
  </Link>)}
 </nav>;
}
