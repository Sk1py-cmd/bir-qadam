'use client';
import Link from 'next/link';
import {useLanguage} from '../../components/Language';
export type OrderRow={id:string;partner:string;city:string;status:string;total:string;created:Date};
const messages={
 ru:['Заказы','К панели','Заказов пока нет','Не удалось загрузить заказы','Назад','Далее','Новый','Принят','Готовится','В пути','Доставлен','Отменён','Готов к выдаче'],
 uz:['Buyurtmalar','Boshqaruv paneli','Hozircha buyurtmalar yo‘q','Buyurtmalar yuklanmadi','Oldingi','Keyingi','Yangi','Qabul qilindi','Tayyorlanmoqda','Yo‘lda','Yetkazildi','Bekor qilindi','Topshirishga tayyor'],
 en:['Orders','Dashboard','No orders yet','Could not load orders','Previous','Next','New','Accepted','Preparing','On the way','Delivered','Cancelled','Ready for pickup']
};
const statuses=['pending','accepted','preparing','on_the_way','delivered','cancelled','ready'];
export default function OrderList({rows,page,more}:{rows:OrderRow[]|null;page:number;more:boolean}){
 const {locale}=useLanguage(),t=messages[locale];
 const number=new Intl.NumberFormat(locale);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tashkent'});
 return <main style={{maxWidth:820,margin:'0 auto',padding:'32px 20px 96px'}}>
  <Link href="/admin">← {t[1]}</Link><h1>{t[0]}</h1>{process.env.NEXT_PUBLIC_BQ_TAXI_ENABLED==='true'&&<Link href="/admin/rides">{{uz:'Safarlar',ru:'Поездки',en:'Trips'}[locale]}</Link>}
  {rows===null?<p role="alert">{t[3]}</p>:rows.length===0?<p>{t[2]}</p>:
  <ul style={{padding:0,listStyle:'none'}}>{rows.map(row=>{
   const status=statuses.indexOf(row.status);
   return <li key={row.id} style={{padding:'16px 0',borderBottom:'1px solid currentColor'}}>
    <strong>{row.partner}</strong> · {row.city}<div>{status<0?row.status:t[6+status]} · {number.format(BigInt(row.total))} UZS</div>
    <small>#{row.id.slice(0,8)} · {date.format(new Date(row.created))}</small>
   </li>;
  })}</ul>}
  <nav style={{display:'flex',gap:24}}>{page>1&&<Link href={'/admin/orders?page='+(page-1)}>← {t[4]}</Link>}
  {more&&<Link href={'/admin/orders?page='+(page+1)}>{t[5]} →</Link>}</nav>
 </main>;
}
