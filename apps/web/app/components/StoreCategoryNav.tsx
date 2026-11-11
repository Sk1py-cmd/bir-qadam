import Link from 'next/link';
import {Baby, CarFront, Check, ChevronRight, Grid2X2, House, Flower2, Shirt, ShoppingBasket, Smartphone, Sofa, Sparkles} from 'lucide-react';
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

const groups=[
 {key:'everyday',categories:['groceries','flowers','clothing','electronics','beauty','kids']},
 {key:'living',categories:['home','furniture','auto','other']}
] as const;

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
 return <section className="bq-shop-aisles" aria-labelledby="bq-shop-aisles-title">
  <div className="bq-shop-aisles-top">
   <h2 id="bq-shop-aisles-title"><T k="shops.categoryHeading"/></h2>
   <span><T k="shops.newPresentationHint"/></span>
  </div>
  <div className="bq-shop-groups">
   {groups.map(group=><div key={group.key} className="bq-shop-group">
    <h3 className="bq-shop-group-title"><T k={('shops.group.'+group.key) as any}/></h3>
    <div className="bq-shop-group-list">
     {group.categories.map(category=>{
      const Icon=icons[category];
      return <Link className="bq-shop-row" href={'/shops/'+category} key={category}>
       <span className="bq-shop-row-icon"><Icon size={22} strokeWidth={1.75}/></span>
       <span className="bq-shop-row-text"><strong><T k={('shops.category.'+category) as any}/></strong><span><T k={('shops.category.'+category+'.desc') as any}/></span></span>
       <ChevronRight className="bq-shop-row-chevron" size={19} strokeWidth={1.8}/>
      </Link>;
     })}
    </div>
   </div>)}
  </div>
 </section>;
}
