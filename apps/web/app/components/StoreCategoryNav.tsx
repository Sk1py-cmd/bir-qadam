'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Baby,CarFront,ChevronDown,ChevronLeft,ChevronRight,Flower2,House,Shirt,ShoppingBasket,Smartphone,Sofa,Sparkles,Grid2X2} from 'lucide-react';
import {T,useLanguage,translate} from './Language';
import type {StoreCategory} from '../lib/store-categories';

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
 {id:'daily',icon:ShoppingBasket,categories:['groceries','flowers']},
 {id:'fashion',icon:Shirt,categories:['clothing','beauty','kids']},
 {id:'tech',icon:Smartphone,categories:['electronics','auto']},
 {id:'home',icon:House,categories:['home','furniture','other']}
] as const;

export default function StoreCategoryNav({selected}:{selected?:StoreCategory}){
 const {locale}=useLanguage();
 const [expanded,setExpanded]=useState<string|null>(null);
 if(selected)return <nav className="bq-shop-return-nav" aria-label={translate('shops.categoryHeading',locale)}>
  <Link href="/shops"><ChevronLeft size={17}/><T k="shops.chooseAnother"/></Link>
 </nav>;
 return <section className="bq-shop-simplified" aria-labelledby="bq-shop-groups-title">
  <h2 id="bq-shop-groups-title"><T k="shops.whatToBuy"/></h2>
  <div className="bq-shop-simple-list">
   {groups.map((group,index)=>{
    const Icon=group.icon;
    const isOpen=expanded===group.id;
    const panelId='bq-shop-panel-'+group.id;
    return <div key={group.id} className={'bq-shop-simple-group'+(isOpen?' is-open':'')}>
     <button type="button" className="bq-shop-simple-trigger" aria-expanded={isOpen} aria-controls={panelId} onClick={()=>setExpanded(isOpen?null:group.id)}>
      <span className="bq-shop-simple-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true"/></span>
      <span className="bq-shop-simple-copy">
       <strong><T k={('shops.major.'+group.id) as any}/></strong>
       <small><T k={('shops.major.'+group.id+'.hint') as any}/></small>
      </span>
      <ChevronDown className="bq-shop-simple-chevron" size={19} aria-hidden="true"/>
     </button>
     <div id={panelId} className="bq-shop-simple-panel" inert={!isOpen}>
      <div className="bq-shop-simple-inner">
       <div className="bq-shop-simple-options">
        {group.categories.map(category=>{
         const CategoryIcon=icons[category];
         return <Link key={category} href={'/shops/'+category} tabIndex={isOpen?0:-1}>
          <CategoryIcon size={19} strokeWidth={1.8} aria-hidden="true"/>
          <span><T k={('shops.category.'+category) as any}/></span>
          <ChevronRight size={17} className="bq-shop-simple-option-chevron" aria-hidden="true"/>
         </Link>;
        })}
       </div>
      </div>
     </div>
    </div>;
   })}
  </div>
 </section>;
}
