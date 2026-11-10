import Link from 'next/link';
import {redirect} from 'next/navigation';
import {ArrowLeft,ArrowUpRight,ShoppingBag,UtensilsCrossed} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {T} from '../components/Language';

export default async function CategoriesPage({searchParams}:{searchParams:Promise<{kind?:string}>}){
 const kind=(await searchParams).kind;
 // Preserve older links while keeping the directories separate.
 if(kind==='store')redirect('/shops');
 if(kind==='restaurant')redirect('/restaurants');
 return <MarketplaceChrome><div className="bq-cat bq-separate-categories">
  <Link className="bq-cat-back" href="/"><ArrowLeft size={17}/><T k="services.back"/></Link>
  <div className="bq-cat-heading"><span className="bq-cat-overline">BIR QADAM</span><h1><T k="sections.title"/></h1><p><T k="sections.intro"/></p></div>
  <div className="bq-categories-separate">
   <Link href="/shops" className="bq-category-choice bq-choice-shops">
    <span className="bq-choice-symbol"><ShoppingBag size={32}/></span>
    <span className="bq-choice-number">01 / BIR QADAM</span>
    <h2><T k="shops.title"/></h2>
    <p><T k="sections.shopIntro"/></p>
    <span className="bq-choice-link"><T k="sections.go"/><ArrowUpRight size={19}/></span>
   </Link>
   <Link href="/restaurants" className="bq-category-choice bq-choice-restaurants">
    <span className="bq-choice-symbol"><UtensilsCrossed size={32}/></span>
    <span className="bq-choice-number">02 / BIR QADAM</span>
    <h2><T k="restaurants.title"/></h2>
    <p><T k="sections.foodIntro"/></p>
    <span className="bq-choice-link"><T k="sections.go"/><ArrowUpRight size={19}/></span>
   </Link>
  </div>
 </div></MarketplaceChrome>;
}
