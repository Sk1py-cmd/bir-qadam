import Link from 'next/link';
import {ArrowLeft,Newspaper} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T} from '../components/Language';
export default function NewsPage(){return <MarketplaceChrome active="news">
 <section className="bq-figma-static-page">
  <h1><T k="figma.latestNews"/></h1>
  <div style={{borderRadius:20,background:'var(--card)',border:'1px solid var(--border)',padding:28}}>
   <Newspaper size={33} aria-hidden="true"/>
   <p><T k="figma.newsIntro"/></p>
   <Link href="/"><ArrowLeft size={17}/><T k="figma.backHome"/></Link>
  </div>
 </section>
 </MarketplaceChrome>}
