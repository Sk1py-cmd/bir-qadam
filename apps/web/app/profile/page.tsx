import Link from 'next/link';
import {ArrowLeft,UserRound} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import SettingsMenu from '../components/SettingsMenu';
import {T} from '../components/Language';
export default function ProfilePage(){return <MarketplaceChrome active="profile">
 <section className="bq-figma-static-page">
  <h1><T k="figma.profile"/></h1>
  <div style={{borderRadius:20,background:'var(--card)',border:'1px solid var(--border)',padding:28}}>
   <UserRound size={33} aria-hidden="true"/>
   <p><T k="figma.profileIntro"/></p>
   <SettingsMenu/>
   <div><Link href="/"><ArrowLeft size={17}/><T k="figma.backHome"/></Link></div>
  </div>
 </section>
 </MarketplaceChrome>}
