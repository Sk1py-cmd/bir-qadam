'use client';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,HelpCircle,LifeBuoy,ShieldCheck} from 'lucide-react';
import MarketplaceChrome from '../components/MarketplaceChrome';
import {useLanguage} from '../components/Language';
import '../components/account-subpage-header.css';
import './help.css';

const content={
 uz:{back:'Profilga qaytish',title:'Yordam',subtitle:'BIR QADAM haqidagi asosiy savollarga javoblar.',faq:'Ko‘p so‘raladigan savollar',
  info:'Platforma sinov bosqichida. Tasdiqlanmagan buyurtma yoki to‘lov yubormang.',explore:'Hamkorlarni ko‘rish',
  questions:[
   ['Hisobga qanday kiraman?','Telefon orqali kirish hali ishga tushirilmagan. Hozir xizmatlar va tasdiqlangan hamkorlarni mehmon sifatida ko‘rishingiz mumkin.'],
   ['Buyurtma bera olamanmi?','Haqiqiy buyurtmalar va to‘lovlar hali yoqilmagan. Buyurtmalar tarixi hisobni tasdiqlash ishga tushirilgach ishlaydi.'],
   ['Saqlanganlar qayerda turadi?','Saqlangan hamkorlar faqat ushbu brauzerda qoladi. Brauzer ma’lumotlarini o‘chirsangiz, saqlanganlar ham yo‘qolishi mumkin.'],
   ['BIR QADAM hamkori bo‘lish mumkinmi?','Hamkorlik arizasi uchun Profil ichidagi «Hamkor bo‘lish» bo‘limini oching.'],
   ['Ilova tilini qanday almashtiraman?','Profil → Sozlamalar orqali o‘zbek, rus yoki ingliz tilini, shuningdek rang va ko‘rinishni tanlang.']
  ]},
 ru:{back:'Назад в профиль',title:'Помощь',subtitle:'Короткие ответы на основные вопросы о BIR QADAM.',faq:'Частые вопросы',
  info:'Платформа проходит тестирование. Не отправляйте неподтверждённые платежи или заказы.',explore:'Посмотреть партнёров',
  questions:[
   ['Как войти в аккаунт?','Вход по номеру телефона ещё не запущен. Сейчас можно изучать услуги и подтверждённых партнёров без регистрации.'],
   ['Можно уже оформлять заказы?','Реальные заказы и платежи пока отключены. История заказов заработает после запуска подтверждённых аккаунтов.'],
   ['Где хранится избранное?','Сохранённые партнёры хранятся только в этом браузере. Если очистить его данные, избранное может исчезнуть.'],
   ['Как стать партнёром BIR QADAM?','Откройте раздел «Стать партнёром» в профиле, чтобы перейти к заявке.'],
   ['Как поменять язык или тему?','В разделе Профиль → Настройки доступны узбекский, русский и английский языки, темы и цвета интерфейса.']
  ]},
 en:{back:'Back to profile',title:'Help',subtitle:'Answers to common questions about BIR QADAM.',faq:'Frequently asked questions',
  info:'This platform is in testing. Do not submit unverified payments or orders.',explore:'Explore partners',
  questions:[
   ['How do I sign in?','Verified phone sign-in has not launched. You can currently explore services and approved partners as a guest.'],
   ['Can I place an order?','Real orders and payments are still disabled. Order history will become available after verified accounts launch.'],
   ['Where are my saved partners stored?','Saved partners live only in this browser. Clearing browser data may remove them.'],
   ['How do I become a partner?','Open Become a partner in your profile to reach the application flow.'],
   ['How can I change language or theme?','Go to Profile → Settings to choose Uzbek, Russian or English, appearance and interface colors.']
  ]}
} as const;
export default function HelpPage(){
 const {locale}=useLanguage(),t=content[locale];
 return <MarketplaceChrome active="profile" figmaHome>
  <section className="bq-help-page" aria-labelledby="bq-help-title">
   <Link href="/profile" className="bq-subpage-back"><ArrowLeft size={16}/>{t.back}</Link>
   <header className="bq-help-head"><span className="bq-subpage-eyebrow">BIR QADAM</span>
    <h1 id="bq-help-title">{t.title}</h1><p>{t.subtitle}</p></header>
   <div className="bq-help-notice"><ShieldCheck size={18}/><span>{t.info}</span></div>
   <section className="bq-help-section" aria-labelledby="bq-help-faq">
    <h2 id="bq-help-faq"><HelpCircle size={19}/>{t.faq}</h2>
    <div className="bq-help-list">{t.questions.map(([question,answer],i)=>
     <details key={i}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
   </section>
   <Link href="/market/partners" className="bq-help-explore"><LifeBuoy size={17}/>{t.explore}<ArrowUpRight size={17}/></Link>
  </section>
 </MarketplaceChrome>;
}
