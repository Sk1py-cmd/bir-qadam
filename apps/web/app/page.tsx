import Link from 'next/link';
import ServiceSearch from './components/ServiceSearch';
import { ArrowUpRight, CarFront, UtensilsCrossed, ShoppingBag, Package, BedDouble, BusFront, HeartPulse, Grid2X2, MapPin, ArrowRight, Navigation2, Clock3, ShieldCheck, Sparkles } from 'lucide-react';

const services = [
 {name:'Taksi',desc:'Shahar bo‘ylab qulay harakat',icon:CarFront,slug:'taxi',number:'01'},
 {name:'Ovqat',desc:'Sevimli taomlaringiz',icon:UtensilsCrossed,slug:'food',number:'02'},
 {name:'Do‘konlar',desc:'Kundalik xaridlar',icon:ShoppingBag,slug:'shops',number:'03'},
 {name:'Yetkazish',desc:'Jo‘natmalar bir joyda',icon:Package,slug:'delivery',number:'04'},
 {name:'Mehmonxona',desc:'O‘zingizga mos joy',icon:BedDouble,slug:'hotels',number:'05'},
 {name:'Transport',desc:'Shaharlararo safarlar',icon:BusFront,slug:'transport',number:'06'},
 {name:'Tibbiyot',desc:'Kerakli xizmatni toping',icon:HeartPulse,slug:'medical',number:'07'},
 {name:'Boshqalar',desc:'Yana ko‘plab imkoniyatlar',icon:Grid2X2,slug:'more',number:'08'}
];
export default function Home(){
 return <main className="new-home">
 <div className="announcement"><span className="announcement-dot"/> O‘zbekiston bo‘ylab yangi platforma <span className="announcement-divider">/</span> Hozir ishlab chiqilmoqda</div>
 <header className="header new-header">
  <Link className="brand" href="/" aria-label="bir qadam — bosh sahifa"><span className="brand-symbol">↗</span><span>bir qadam<span className="brand-period">.</span></span></Link>
  <nav aria-label="Asosiy menyu"><a href="#services">Xizmatlar</a><a href="#about">Biz haqimizda</a><a href="#partners">Hamkorlik</a></nav>
  <a className="header-action" href="#services">Xizmatlarni ko‘rish <ArrowUpRight size={17}/></a>
 </header>
 <section className="editorial-hero">
  <div className="hero-copy">
   <div className="hero-label"><span className="mini-line"/> SIZNING SHAHARINGIZ. SIZNING IMKONIYATINGIZ.</div>
   <h1>Hayot yaqinroq.<br/><span>Hammasi</span><br/><span className="hero-accent">bir qadamda<span className="hero-period">.</span></span></h1>
   <p>Yo‘l, taom, xarid va kundalik xizmatlar. Sizga kerak bo‘lgan hammasini bitta joydan toping.</p>
   <ServiceSearch/>
   <div className="hero-bottom"><span><MapPin size={16}/> Toshkent · Samarqand · Namangan</span><span>Butun O‘zbekiston <ArrowUpRight size={15}/></span></div>
  </div>
  <div className="hero-visual" aria-label="BIR QADAM xizmatlari">
   <div className="visual-top"><span>ODDIY. QULAY. YAQIN.</span><span>UZ / 2026</span></div>
   <div className="visual-center"><div className="orbit orbit-outer"/><div className="orbit orbit-inner"/><div className="visual-logo"><span>bir</span><span>qadam<span className="visual-dot">.</span></span></div><div className="floating-icon float-car"><CarFront size={27}/></div><div className="floating-icon float-food"><UtensilsCrossed size={25}/></div><div className="floating-icon float-bag"><ShoppingBag size={24}/></div><div className="floating-icon float-pin"><Navigation2 size={24}/></div></div>
   <div className="visual-bottom"><span>HAMMASI — BIR QADAM NARIDA.</span><ArrowUpRight size={23}/></div>
  </div>
 </section>
 <section className="trust-strip" aria-label="Afzalliklar"><span><Sparkles size={18}/> Bir ilovada ko‘plab xizmatlar</span><span><Clock3 size={18}/> Vaqtingizni qadrlaymiz</span><span><ShieldCheck size={18}/> Mahalliy hamkorlar bilan</span></section>
 <section className="section redesigned-services" id="services">
  <div className="section-head"><div><span className="kicker">01 / XIZMATLAR</span><h2>Bugun sizga<br/><em>nima kerak?</em></h2></div><p className="section-intro">Bir joydan boshlang. Kerakli xizmatni tanlang va imkoniyatlarni ko‘rib chiqing.</p></div>
  <div className="services">{services.map((s,i)=><Link href={'/services/'+s.slug} className={'service service-'+i} key={s.slug}><div className="service-top"><span className="service-number">{s.number} / 08</span><ArrowUpRight size={20} className="service-arrow"/></div><div className="service-icon"><s.icon size={32} strokeWidth={1.65}/></div><div className="service-text"><h3>{s.name}</h3><p>{s.desc}</p></div></Link>)}</div>
 </section>
 <section className="new-about" id="about"><div className="about-left"><span className="kicker">02 / BIZ HAQIMIZDA</span><h2>Bir shahar.<br/>Ming imkoniyat.<br/><span>Bir qadam.</span></h2></div><div className="about-right"><p>BIR QADAM — mijozlar va mahalliy xizmat ko‘rsatuvchi hamkorlarni birlashtirish uchun yaratilayotgan platforma.</p><p className="about-note">Platforma hozir ishlab chiqilmoqda. Xizmatlar va buyurtmalar hali ishga tushirilmagan.</p><a href="#services">Xizmatlar bilan tanishing <ArrowRight size={19}/></a></div></section>
 <footer className="new-footer" id="partners"><div className="footer-main"><strong>bir qadam<span>.</span></strong><p>Hammasi — bir qadam narida.</p></div><div className="footer-side"><span>O‘ZBEKISTON</span><span>© 2026 BIR QADAM</span></div></footer>
 </main>;
}