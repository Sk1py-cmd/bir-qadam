import Link from 'next/link';
import {ArrowRight, Baby, CarFront, Grid2X2, House, Shirt, ShoppingBasket, Smartphone, Sofa, Sparkles} from 'lucide-react';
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
 other:Grid2X2
} as const;

export default function StoreCategoryNav({selected}:{selected?:StoreCategory}){
 return <section className={'bq-store-departments '+(selected?'is-compact':'')} aria-labelledby="bq-store-departments-heading">
  <div className="bq-store-section-heading">
   <div><span className="bq-cat-overline">BIR QADAM / <T k="shops.title"/></span><h2 id="bq-store-departments-heading"><T k="shops.categoryHeading"/></h2></div>
   {selected&&<Link href="/shops" className="bq-store-all-link"><T k="shops.browseAll"/><ArrowRight size={17}/></Link>}
  </div>
  {!selected&&<p className="bq-store-departments-intro"><T k="shops.categoryHelper"/></p>}
  <div className="bq-store-departments-grid">
   {STORE_CATEGORY_IDS.map((category,i)=>{
    const Icon=icons[category];
    return <Link key={category} className={'bq-store-department bq-store-department-'+i+(category===selected?' is-selected':'')} href={'/shops/'+category} aria-current={category===selected?'page':undefined}>
      <span className="bq-store-department-icon"><Icon size={26} strokeWidth={1.9}/></span>
      <strong><T k={('shops.category.'+category) as any}/></strong>
      {!selected&&<span className="bq-store-department-desc"><T k={('shops.category.'+category+'.desc') as any}/></span>}
      <ArrowRight className="bq-store-department-arrow" size={17}/>
    </Link>;
   })}
  </div>
 </section>;
}
