'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import {AlertCircle,Calculator,CheckCircle2,Minus,Plus,RefreshCw,ShoppingBasket} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import type {Product} from '../../lib/catalog-types';
import CheckoutDraft from './CheckoutDraft';
import './CheckoutDraft.css';
import './ProductEstimate.css';

type Quote={
 partnerId:string;
 currency:'UZS';
 subtotalUzs:string;
 items:{productId?:string;offerId?:string;name:string;quantity:number;unitPriceUzs:string;lineSubtotalUzs:string}[];
 orderCreated:false;
 status:'estimate_only';
};
const translations={
 uz:{
 title:'Narxni hisoblash',hint:'Mahsulotlarni tanlang va taxminiy summani tekshiring.',
 count:'Mahsulotlar',calculate:'Summani hisoblash',recalculate:'Qayta hisoblash',
 calculating:'Hisoblanmoqda…',total:'Mahsulotlar jami',currency:'so‘m',
 empty:'Hisoblash uchun kamida bitta mahsulotni tanlang.',
 changed:'Miqdor o‘zgardi. Summani qayta hisoblang.',
 unavailable:'Narxlarni hozir tekshirib bo‘lmadi. Birozdan so‘ng urinib ko‘ring.',
 stale:'Ba’zi mahsulotlar mavjud emas yoki ularning narxi o‘zgargan. Ro‘yxatni yangilang.',
 estimate:'Bu faqat narx hisob-kitobi. Buyurtma yaratilmaydi va to‘lov olinmaydi.',
 note:'Yetkazib berish narxi hisobga olinmagan.',
 draft:'Buyurtma loyihasini tayyorlash',hideDraft:'Loyihani yopish',
 limit:'Bir vaqtning o‘zida 20 xil mahsulotni tanlash mumkin.',
 minus:'Miqdorni kamaytirish',add:'Miqdorni oshirish',
 },
 ru:{
 title:'Рассчитать стоимость',hint:'Выберите товары и проверьте предварительную сумму.',
 count:'Товаров',calculate:'Рассчитать сумму',recalculate:'Пересчитать',
 calculating:'Проверяем цены…',total:'Стоимость товаров',currency:'сум',
 empty:'Выберите хотя бы один товар для расчёта.',
 changed:'Количество изменилось. Пересчитайте сумму.',
 unavailable:'Не удалось проверить цены. Попробуйте позже.',
 stale:'Некоторые товары недоступны или их цены изменились. Обновите список.',
 estimate:'Это только расчёт стоимости. Заказ не создаётся, деньги не списываются.',
 note:'Стоимость доставки не включена.',
 draft:'Подготовить оформление',hideDraft:'Скрыть оформление',
 limit:'Можно выбрать не более 20 разных товаров одновременно.',
 minus:'Уменьшить количество',add:'Увеличить количество',
 },
 en:{
 title:'Estimate your total',hint:'Select items and check the estimated price.',
 count:'Items',calculate:'Calculate total',recalculate:'Recalculate',
 calculating:'Checking prices…',total:'Items subtotal',currency:'UZS',
 empty:'Select at least one item to see an estimate.',
 changed:'Quantities changed. Recalculate to refresh your estimate.',
 unavailable:'Prices could not be checked. Try again later.',
 stale:'Some items are unavailable or prices changed. Reload this catalog.',
 estimate:'This is a price estimate only. No order is placed and no payment is made.',
 note:'Delivery fees are not included.',
 draft:'Prepare checkout',hideDraft:'Hide checkout',
 limit:'You can choose up to 20 distinct items at once.',
 minus:'Decrease quantity',add:'Increase quantity',
 }
} as const;
const validMoney=(value:string)=>/^(0|[1-9]\d*)$/.test(value)&&BigInt(value)<=BigInt('1000000000000');
const validQuote=(data:unknown,partnerId:string,items:{id:string;quantity:number}[],source:'product'|'offer'):data is Quote=>{
 if(!data||typeof data!=='object')return false;
 const q=data as Partial<Quote>;
 if(q.partnerId!==partnerId||q.currency!=='UZS'||q.orderCreated!==false||q.status!=='estimate_only'
   ||typeof q.subtotalUzs!=='string'||!validMoney(q.subtotalUzs)||!Array.isArray(q.items)
   ||q.items.length!==items.length)return false;
 return q.items.every((row,i)=>(source==='offer'?row?.offerId:row?.productId)===items[i].id&&row.quantity===items[i].quantity
   &&typeof row.name==='string'&&typeof row.unitPriceUzs==='string'&&typeof row.lineSubtotalUzs==='string'
   &&validMoney(row.unitPriceUzs)&&validMoney(row.lineSubtotalUzs));
};
export default function ProductEstimate({partnerId,products,source='product',orderingEnabled=false}:{orderingEnabled?:boolean;partnerId:string;products:Product[];source?:'product'|'offer'}){
 const {locale}=useLanguage(),t=translations[locale];
 const [quantities,setQuantities]=useState<Record<string,number>>({});
 const [quote,setQuote]=useState<Quote|null>(null);
 const [error,setError]=useState<'unavailable'|'stale'|'limit'|null>(null);
 const [busy,setBusy]=useState(false);
 const [checkoutVisible,setCheckoutVisible]=useState(false);
 const abort=useRef<AbortController|null>(null);
 const version=useRef(0);
 const selected=useMemo(()=>products.filter(p=>(quantities[p.id]||0)>0).map(p=>({id:p.id,quantity:quantities[p.id]})),[products,quantities]);
 const count=selected.reduce((sum,item)=>sum+item.quantity,0);
 useEffect(()=>()=>abort.current?.abort(),[]);
 useEffect(()=>{abort.current?.abort();version.current++;setQuantities({});setQuote(null);setError(null);setBusy(false);setCheckoutVisible(false);},[partnerId,source]);
 const changeQuantity=(id:string,delta:number)=>{
  if(busy)abort.current?.abort();
  version.current++;setBusy(false);setQuote(null);setError(null);setCheckoutVisible(false);
  setQuantities(old=>{
   const current=old[id]||0;
   if(delta>0&&current===0&&Object.values(old).filter(value=>value>0).length>=20){
    setError('limit');return old;
   }
   const next=Math.max(0,Math.min(20,current+delta));
   return {...old,[id]:next};
  });
 };
 const calculate=async()=>{
  if(busy||selected.length===0)return;
  abort.current?.abort();
  const controller=new AbortController();abort.current=controller;
  const callVersion=++version.current;
  setQuote(null);setError(null);setBusy(true);
  try{
   const response=await fetch(source==='offer'?'/api/checkout/offer-quote':'/api/checkout/quote',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    body:JSON.stringify({partnerId,items:selected.map(({id,quantity})=>source==='offer'?{offerId:id,quantity}:{productId:id,quantity})}),signal:controller.signal
   });
   const data:unknown=await response.json();
   if(controller.signal.aborted||version.current!==callVersion)return;
   if(!response.ok){
    setError(response.status===409?'stale':'unavailable');return;
   }
   if(!validQuote(data,partnerId,selected,source)){setError('unavailable');return;}
   setQuote(data);
  }catch{
   if(!controller.signal.aborted&&version.current===callVersion)setError('unavailable');
  }finally{
   if(version.current===callVersion)setBusy(false);
  }
 };
 const price=(value:string)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(BigInt(value));
 return <section className="bq-estimate" aria-labelledby="bq-estimate-heading">
  <div className="bq-estimate-heading">
   <span className="bq-estimate-symbol"><ShoppingBasket size={22}/></span>
   <div><h3 id="bq-estimate-heading">{t.title}</h3><p>{t.hint}</p></div>
  </div>
  <div className="bq-estimate-products">
   {products.map(product=>{
    const qty=quantities[product.id]||0;
    return <div className="bq-estimate-row" key={product.id}>
     <div className="bq-estimate-product-copy"><strong>{product.name}</strong><small>{price(product.price_uzs)} {t.currency}</small></div>
     <div className="bq-estimate-stepper">
      <button type="button" onClick={()=>changeQuantity(product.id,-1)} disabled={qty===0} aria-label={t.minus+': '+product.name}><Minus size={16}/></button>
      <output aria-label={product.name}>{qty}</output>
      <button type="button" onClick={()=>changeQuantity(product.id,1)} disabled={qty===20||(!qty&&selected.length>=20)} aria-label={t.add+': '+product.name}><Plus size={16}/></button>
     </div>
    </div>;
   })}
  </div>
  <div className="bq-estimate-summary">
   <span>{t.count}: <strong>{count}</strong></span>
   {quote&&<div className="bq-estimate-total"><span>{t.total}</span><strong>{price(quote.subtotalUzs)} {t.currency}</strong></div>}
   <button className="bq-estimate-action" type="button" disabled={!selected.length||busy} onClick={()=>void calculate()}>
    {busy?<RefreshCw size={18} className="bq-estimate-spin"/>:<Calculator size={18}/>}
    {busy?t.calculating:quote?t.recalculate:t.calculate}
   </button>
   {error&&<p role="alert" className="bq-estimate-error"><AlertCircle size={17}/>{t[error]}</p>}
   {!selected.length&&!error&&<p className="bq-estimate-hint">{t.empty}</p>}
   {quote&&<><p className="bq-estimate-checked"><CheckCircle2 size={17}/>{t.estimate}</p><button type="button" className="bq-estimate-draft-toggle" aria-expanded={checkoutVisible} onClick={()=>setCheckoutVisible(v=>!v)}>{checkoutVisible?t.hideDraft:t.draft}</button>{checkoutVisible&&<CheckoutDraft partnerId={orderingEnabled&&source==='offer'?partnerId:undefined} quote={quote}/>}</>}
   {!quote&&selected.length>0&&!busy&&!error&&<p className="bq-estimate-hint">{t.changed}</p>}
   <p className="bq-estimate-disclaimer">{t.estimate} {t.note}</p>
  </div>
 </section>;
}
