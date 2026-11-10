import Link from 'next/link';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { T, LanguageSwitcher } from './components/Language';
import ServiceSearch from './components/ServiceSearch';
import { ArrowUpRight, CarFront, UtensilsCrossed, ShoppingBag, Package, BedDouble, BusFront, HeartPulse, Grid2X2, House, Compass, UserRound, MapPin, ArrowRight, ShieldCheck, Sparkles, ChevronRight } from 'lucide-react';
const categories=[
 {slug:'taxi',icon:CarFront,tone:'mint'},
 {slug:'food',icon:UtensilsCrossed,tone:'peach'},
 {slug:'shops',icon:ShoppingBag,tone:'lavender'},
 {slug:'delivery',icon:Package,tone:'blue'},
 {slug:'hotels',icon:BedDouble,tone:'sand'},
 {slug:'transport',icon:BusFront,tone:'mint'},
 {slug:'medical',icon:HeartPulse,tone:'pink'},
 {slug:'more',icon:Grid2X2,tone:'gray'}
] as const;
export default function Home(){return <main className="bq-app">
 <header className="bq-topbar"><Link href="/" className="bq-brand" aria-label="BIR QADAM"><span className="bq-brand-mark">↗</span><span>bir qadam<span className="bq-brand-dot">.</span></span></Link><div className="bq-top-actions"><ThemeSwitcher/><LanguageSwitcher/></div></header>
 <div className="bq-content">
  <div className="bq-welcome"><span className="bq-kicker"><span className="bq-live-dot"/> <T k="site.announcement"/></span><h1><T k="hero.line2"/> <span><T k="hero.line3"/></span><span className="bq-heading-dot">.</span></h1><p><T k="hero.desc"/></p></div>
  <div className="bq-search"><ServiceSearch/></div>
  <section className="bq-categories" id="services"><div className="bq-section-heading"><div><span className="bq-overline">01 / <T k="nav.services"/></span><h2><T k="section.question1"/> <T k="section.question2"/></h2></div><Link href="/services" className="bq-see-all" aria-label="All services"><ArrowUpRight size={21}/></Link></div>
   <div className="bq-grid">{categories.map(({slug,icon:Icon,tone})=><Link key={slug} className="bq-category" href={'/services/'+slug}><span className={'bq-category-icon bq-tone-'+tone}><Icon size={27} strokeWidth={1.8}/></span><strong><T k={('service.'+slug) as any}/></strong><ChevronRight className="bq-category-chevron" size={15}/></Link>)}</div>
  </section>
  <section className="bq-discover" id="about"><div className="bq-discover-copy"><span className="bq-overline"><T k="about.label"/></span><h2><T k="about.line2"/><br/><T k="about.line3"/></h2><p><T k="about.desc"/></p><Link href="/services"><T k="about.cta"/> <ArrowRight size={18}/></Link></div><div className="bq-discover-art" aria-hidden="true"><div className="bq-art-orbit"><MapPin size={42}/></div><div className="bq-art-circle">↗</div></div></section>
  <div className="bq-status"><ShieldCheck size={19}/><span><T k="about.notice"/></span></div>
  <footer className="bq-footer"><strong>bir qadam<span>.</span></strong><span><T k="footer.slogan"/></span></footer>
 </div>
 <nav className="bq-mobile-nav" aria-label="Navigation"><Link href="/" className="active"><House size={22}/><span><T k="services.back"/></span></Link><Link href="/services"><Compass size={22}/><span><T k="nav.services"/></span></Link><Link href="/#about"><Sparkles size={22}/><span><T k="nav.about"/></span></Link><Link href="/admin"><UserRound size={22}/><span>Admin</span></Link></nav>
 </main>}