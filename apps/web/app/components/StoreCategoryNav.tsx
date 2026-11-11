import Link from 'next/link';
import {Baby,CarFront,Check,ChevronRight,Flower2,Grid2X2,House,Shirt,ShoppingBasket,Smartphone,Sofa,Sparkles} from 'lucide-react';
import {T} from './Language';
import {STORE_CATEGORY_IDS,type StoreCategory} from '../lib/store-categories';

const icons={
 clothing:Shirt,
 electronics:Smartphone,
 furniture:Sofa,
 home:House,
 groceries:ShoppingBasket,
 beauty:Sparkles,
 kids:Baby,
 auto:CarFront,
 flowers:Flower2,
 other:Grid2X2
} as const;

const highlights=['groceries','flowers'] as const;
const regular=['clothing','electronics','home','beauty','kids','furniture','auto','other'] as const;

export default function StoreCategoryNav({selected}:{selected?:StoreCategory}){
 if(selected)return <nav className="bq-shop-chips" aria-label="Shop categories">
  <Link href="/shops" className="bq-shop-chip bq-shop-chip-all"><Grid2X2 size={16}/><T k="shops.browseAll"/></Link>
  {STORE_CATEGORY_IDS.map(category=>{
   const Icon=icons[category];
   return <Link href={'/shops/'+category} key={category} className={'bq-shop-chip'+(selected===category?' is-selected':'')} aria-current={selected===category?'page':undefined}>
    <Icon size={16}/><T k={('shops.category.'+category) as any}/>{selected===category&&<Check size={13}/>}
   </Link>;
  })}
 </nav>;

 return <section className="bq-store-showcase" aria-labelledby="bq-store-heading">
  <div className="bq-store-showcase-heading">
   <h2 id="bq-store-heading"><T k="shops.categoryHeading"/></h2>
   <span><T k="shops.showcaseHint"/></span>
  </div>
  <div className="bq-store-highlights">
   {highlights.map((category,index)=>{
    const Icon=icons[category];
    return <Link key={category} href={'/shops/'+category} className={'bq-store-highlight bq-store-highlight-'+index}>
     <span className="bq-store-highlight-content">
      <strong><T k={('shops.category.'+category) as any}/></strong>
      <small><T k={('shops.highlight.'+category) as any}/></small>
     </span>
     <span className="bq-store-highlight-art" aria-hidden="true"><Icon size={67} strokeWidth={1.55}/></span>
     <ChevronRight className="bq-store-highlight-arrow" size={19} strokeWidth={1.9} aria-hidden="true"/>
    </Link>;
   })}
  </div>
  <div className="bq-store-category-grid">
   {regular.map(category=>{
    const Icon=icons[category];
    return <Link href={'/shops/'+category} className={'bq-store-category bq-store-category-'+category} key={category}>
     <span className="bq-store-category-icon"><Icon size={25} strokeWidth={1.75} aria-hidden="true"/></span>
     <strong><T k={('shops.category.'+category) as any}/></strong>
    </Link>;
   })}
  </div>
 </section>;
}
