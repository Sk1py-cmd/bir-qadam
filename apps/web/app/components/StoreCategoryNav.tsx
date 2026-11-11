import Link from 'next/link';
import {Baby,CarFront,Check,Flower2,Grid2X2,House,Shirt,ShoppingBasket,Smartphone,Sofa,Sparkles} from 'lucide-react';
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

const featured=['groceries','flowers'] as const;
const collection=['clothing','electronics','beauty','kids','home','furniture','auto','other'] as const;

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
   <span className="bq-store-showcase-count">{STORE_CATEGORY_IDS.length.toString().padStart(2,'0')}</span>
  </div>
  <div className="bq-store-featured">
   {featured.map((category,index)=>{
    const Icon=icons[category];
    return <Link key={category} href={'/shops/'+category} className={'bq-store-feature bq-store-feature-'+index}>
     <span className="bq-store-feature-name"><T k={('shops.category.'+category) as any}/></span>
     <Icon className="bq-store-feature-symbol" size={58} strokeWidth={1.45} aria-hidden="true"/>
     <span className="bq-store-feature-corner" aria-hidden="true">↗</span>
    </Link>;
   })}
  </div>
  <div className="bq-store-collection" aria-label="Other shop categories">
   {collection.map(category=>{
    const Icon=icons[category];
    return <Link href={'/shops/'+category} className="bq-store-mini" key={category}>
     <span className="bq-store-mini-icon"><Icon size={26} strokeWidth={1.7} aria-hidden="true"/></span>
     <span className="bq-store-mini-label"><T k={('shops.category.'+category) as any}/></span>
    </Link>;
   })}
  </div>
 </section>;
}
