import { ThemeSwitcher } from './components/ThemeSwitcher';
import { T, LanguageSwitcher } from './components/Language';
import Link from 'next/link';
import ServiceSearch from './components/ServiceSearch';
import { ArrowUpRight, CarFront, UtensilsCrossed, ShoppingBag, Package, BedDouble, BusFront, HeartPulse, Grid2X2, MapPin, ArrowRight, Navigation2, Clock3, ShieldCheck, Sparkles } from 'lucide-react';

const services = [
 {name:'taxi',desc:'taxi',icon:CarFront,slug:'taxi',number:'01'},
 {name:'food',desc:'food',icon:UtensilsCrossed,slug:'food',number:'02'},
 {name:'shops',desc:'shops',icon:ShoppingBag,slug:'shops',number:'03'},
 {name:'delivery',desc:'delivery',icon:Package,slug:'delivery',number:'04'},
 {name:'hotels',desc:'hotels',icon:BedDouble,slug:'hotels',number:'05'},
 {name:'transport',desc:'transport',icon:BusFront,slug:'transport',number:'06'},
 {name:'medical',desc:'medical',icon:HeartPulse,slug:'medical',number:'07'},
 {name:'more',desc:'more',icon:Grid2X2,slug:'more',number:'08'}
];
export default function Home(){
 return <main className="new-home">
 <div className="announcement"><span className="announcement-dot"/> O‘zbekiston bo‘ylab yangi platforma <span className="announcement-divider">/</span> Hozir ishlab chiqilmoqda</div>
 <header className="header new-header">
  <Link className="brand" href="/" aria-label="bir qadam — bosh sahifa"><span className="brand-symbol">↗</span><span>bir qadam<span className="brand-period">.</span></span></Link>
  <nav aria-label="Asosiy menyu"><a href="#services"><T k='nav.services'/></a><a href="#about"><T k='nav.about'/></a><a href="#partners"><T k='nav.partners'/></a></nav><div className="header-preferences"><ThemeSwitcher/><LanguageSwitcher/></div>
  <a className="header-action" href="#services">Xizmatlarni ko‘rish <ArrowUpRight size={17}/></a>
 </header>
 <section className="editorial-hero">
  <div className="hero-copy">
   <div className="hero-label"><span className="mini-line"/> SIZNING SHAHARINGIZ. SIZNING IMKONIYATINGIZ.</div>
   <h1><T k='hero.line1'/><br/><span><T k='hero.line2'/></span><br/><span className="hero-accent"><T k='hero.line3'/><span className="hero-period">.</span></span></h1>
   <p><T k='hero.desc'/></p>
   <ServiceSearch/>
   <div className="hero-bottom"><span><MapPin size={16}/> <T k='hero.cities'/></span><span><T k='hero.country'/> <ArrowUpRight size={15}/></span></div>
  </div>
  <div className="hero-visual" aria-label="BIR QADAM xizmatlari">
   <div className="visual-top"><span><T k='hero.visual'/></span><span>UZ / 2026</span></div>
   <div className="visual-center"><div className="orbit orbit-outer"/><div className="orbit orbit-inner"/><div className="visual-logo"><span>bir</span><span>qadam<span className="visual-dot">.</span></span></div><div className="floating-icon float-car"><CarFront size={27}/></div><div className="floating-icon float-food"><UtensilsCrossed size={25}/></div><div className="floating-icon float-bag"><ShoppingBag size={24}/></div><div className="floating-icon float-pin"><Navigation2 size={24}/></div></div>
   <div className="visual-bottom"><span><T k='hero.slogan'/></span><ArrowUpRight size={23}/></div>
  </div>
 </section>
 <section className="trust-strip" aria-label="Afzalliklar"><span><Sparkles size={18}/> <T k='trust.all'/></span><span><Clock3 size={18}/> <T k='trust.time'/></span><span><ShieldCheck size={18}/> <T k='trust.local'/></span></section>
 <section className="section redesigned-services" id="services">
  <div className="section-head"><div><span className="kicker"><T k='section.services'/></span><h2><T k='section.question1'/><br/><em><T k='section.question2'/></em></h2></div><p className="section-intro"><T k='section.desc'/></p></div>
  <div className="services">{services.map((s,i)=><Link href={'/services/'+s.slug} className={'service service-'+i} key={s.slug}><div className="service-top"><span className="service-number">{s.number} / 08</span><ArrowUpRight size={20} className="service-arrow"/></div><div className="service-icon"><s.icon size={32} strokeWidth={1.65}/></div><div className="service-text"><h3><T k={'service.'+s.slug as any}/></h3><p><T k={'service.'+s.slug+'.desc' as any}/></p></div></Link>)}</div>
 </section>
 <section className="new-about" id="about"><div className="about-left"><span className="kicker"><T k='about.label'/></span><h2><T k='about.line1'/><br/><T k='about.line2'/><br/><span><T k='about.line3'/></span></h2></div><div className="about-right"><p><T k='about.desc'/></p><p className="about-note"><T k='about.notice'/></p><a href="#services"><T k='about.cta'/> <ArrowRight size={19}/></a></div></section>
 <footer className="new-footer" id="partners"><div className="footer-main"><strong>bir qadam<span>.</span></strong><p><T k='footer.slogan'/></p></div><div className="footer-side"><span>O‘ZBEKISTON</span><span>© 2026 BIR QADAM</span></div></footer>
 </main>;
}