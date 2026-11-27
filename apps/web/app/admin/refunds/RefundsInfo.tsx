'use client';
import Link from 'next/link';
import {ArrowLeft,RotateCcw,ShieldAlert} from 'lucide-react';
import {useLanguage} from '../../components/Language';
import '../finance/finance.css';
const text={
 ru:{title:'Заявки на возврат',desc:'Отдельный раздел возвратов. Функция приёма и обработки запросов пока не подключена к серверу.',status:'Модуль ещё не подключён',note:'В этой версии нельзя просматривать заявки, одобрять возвраты или отправлять деньги. Это не означает, что запросов нет.',back:'К финансам'},
 uz:{title:'Pul qaytarish so‘rovlari',desc:'Pul qaytarish so‘rovlari uchun alohida bo‘lim. Qabul qilish va ko‘rib chiqish xizmati hali serverga ulanmagan.',status:'Modul hali ulanmagan',note:'Hozircha arizalarni ko‘rish, tasdiqlash yoki pul o‘tkazish imkoni yo‘q. Bu arizalar mavjud emas degani emas.',back:'Moliyaga qaytish'},
 en:{title:'Refund requests',desc:'A dedicated area for refund requests. Backend intake and processing are not connected yet.',status:'Module not connected',note:'Requests cannot be viewed, approved or paid out in this version. This does not mean there are no requests.',back:'Back to finances'}
} as const;
export default function RefundsInfo(){
 const {locale}=useLanguage();const t=text[locale];
 return <main className="bq-finance"><div className="bq-finance-heading"><div><span className="bq-finance-kicker">BIR QADAM / ADMIN</span><h1>{t.title}</h1><p>{t.desc}</p></div><Link className="bq-finance-refund-link" href="/admin/finance"><ArrowLeft size={17}/>{t.back}</Link></div>
 <section className="bq-finance-panel"><div className="bq-finance-empty"><RotateCcw size={29}/><strong>{t.status}</strong><p style={{maxWidth:480,lineHeight:1.7,margin:0,fontWeight:400}}>{t.note}</p></div></section></main>;
}
