'use client';
import Link from 'next/link';
import type {CSSProperties} from 'react';
import {Baby,CarFront,Check,Flower2,Grid2X2,House,Shirt,ShoppingBasket,Smartphone,Sofa,Sparkles} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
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

// No artificial "featured" category. Every shop direction is one equal tap away.
const order=['groceries','clothing','electronics','flowers','home','beauty','kids','furniture','auto','other'] as const satisfies readonly StoreCategory[];

export default function StoreCategoryNav({selected,query=''}:{selected?:StoreCategory;query?:string}){
 const {locale}=useLanguage();
 if(selected)return <nav className="bq-shop-chips" aria-label={translate('shops.categoryHeading',locale)}>
  <Link href="/shops" className="bq-shop-chip bq-shop-chip-all"><Grid2X2 size={17}/><T k="shops.browseAll"/></Link>
  {STORE_CATEGORY_IDS.map(category=>{
   const Icon=icons[category];
   return <Link href={'/shops/'+category} key={category} className={'bq-shop-chip'+(selected===category?' is-selected':'')} aria-current={selected===category?'page':undefined}>
    <Icon size={16}/><T k={('shops.category.'+category) as any}/>{selected===category&&<Check size={13}/>}
   </Link>;
  })}
 </nav>;

 const term=query.trim().toLocaleLowerCase();
 const matches=term?order.filter(category=>
  (['uz','ru','en'] as const).some(lang=>
   (translate(('shops.category.'+category) as any,lang)+' '+translate(('shops.category.'+category+'.desc') as any,lang))
    .toLocaleLowerCase().includes(term)
  )
 ):[];
 const filtered=term.length>0&&matches.length>0;
 const categories=filtered?matches:order;
 return <section className="bq-shop-browser" aria-labelledby="bq-shop-browser-title">
  <div className="bq-shop-browser-heading">
   <div><h2 id="bq-shop-browser-title"><T k={filtered?'shops.matchesTitle':'shops.categoryHeading'}/></h2><p><T k={filtered?'shops.matchesHint':'shops.browserHint'}/></p></div>
   <span aria-hidden="true" className="bq-shop-browser-count">{categories.length}</span>
  </div>
  <div className="bq-shop-browser-grid">
   {categories.map((category,index)=>{
    const Icon=icons[category];
    return <Link href={'/shops/'+category} key={category} className={'bq-shop-browser-card bq-shop-browser-'+category} style={{animationDelay:`${index*25}ms`} as CSSProperties}>
     <span className="bq-shop-browser-decoration" aria-hidden="true"/>
     <span className="bq-shop-browser-symbol"><Icon size={40} strokeWidth={1.55} aria-hidden="true"/></span>
     <span className="bq-shop-browser-text"><strong><T k={('shops.category.'+category) as any}/></strong><small><T k={('shops.short.'+category) as any}/></small></span>
    </Link>;
   })}
  </div>
 </section>;
}
