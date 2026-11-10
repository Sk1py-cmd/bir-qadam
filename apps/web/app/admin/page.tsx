import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Building2, Handshake, Landmark, MapPinned, ShieldCheck, Wallet, Layers3, LockKeyhole } from 'lucide-react';
const modules=[
 {icon:MapPinned,title:'Hududlar',detail:'Viloyatlar va hududiy ofislar',tag:'Tuzilma'},
 {icon:Building2,title:'Vakolatxonalar',detail:'Shaxsiy ofislar va franchayzing',tag:'Boshqaruv'},
 {icon:Handshake,title:'Hamkorlar',detail:'Do‘kon, restoran va xizmatlar',tag:'Hamkorlik'},
 {icon:Wallet,title:'Komissiyalar',detail:'Hamkorlar bilan kelishilgan foizlar',tag:'Moliya'},
 {icon:Layers3,title:'Buyurtmalar',detail:'Buyurtma holati va hisob-kitob',tag:'Operatsiyalar'},
 {icon:ShieldCheck,title:'Ruxsatlar',detail:'Markaziy va hududiy rollar',tag:'Xavfsizlik'}
];
export default function AdminPreview(){return <main className="admin-preview">
 <header className="admin-header"><Link href="/" className="admin-back"><ArrowLeft size={17}/> Saytga qaytish</Link><Link href="/" className="admin-logo">bir qadam<span>.</span></Link><span className="admin-mode"><LockKeyhole size={14}/> DEMO KONSEPT</span></header>
 <div className="admin-shell"><aside className="admin-side"><div className="admin-side-heading">BIR QADAM / HQ</div><div className="admin-nav-active"><Landmark size={18}/> Boshqaruv markazi</div><div className="admin-side-note">Bu interfeys faqat dizaynni ko‘rish uchun. Haqiqiy ma’lumotlar yoki boshqaruv huquqlari hali ulanmagan.</div></aside>
 <div className="admin-content"><div className="admin-eyebrow"><span/> MARKAZIY BOSHQARUV / KO‘RINISH</div><div className="admin-title-row"><div><h1>Boshqaruv markazi<span>.</span></h1><p>Butun O‘zbekiston bo‘ylab yagona hamkorlik platformasi.</p></div><div className="admin-badge">Dizayn namoyishi <ArrowUpRight size={16}/></div></div>
 <div className="admin-notice"><LockKeyhole size={20}/><div><strong>Hozircha namoyish rejimi</strong><p>Bu yerda haqiqiy statistika, ofislar yoki hamkorlar ko‘rsatilmaydi. Xavfsiz avtorizatsiya va API ulangach, real boshqaruv funksiyalari ochiladi.</p></div></div>
 <div className="admin-section-heading"><div><span>01 / MODULLAR</span><h2>Platforma tuzilmasi</h2></div><span>6 ta rejalashtirilgan bo‘lim</span></div>
 <div className="admin-module-grid">{modules.map((m,i)=><article className={'admin-module admin-module-'+i} key={m.title}><div className="admin-module-top"><span>{m.tag}</span><ArrowUpRight size={17}/></div><div className="admin-module-icon"><m.icon size={25} strokeWidth={1.7}/></div><h3>{m.title}</h3><p>{m.detail}</p><small>Tez orada</small></article>)}</div>
 <div className="admin-bottom"><div><span>02 / BIZNES MODELI</span><h2>Har bir hudud —<br/>yagona tizimda.</h2></div><p>Hududiy ofislar hamkorlar bilan mustaqil kelishadi. Komissiya shartlari saqlanadi, markaziy kompaniya esa barcha hududlar bo‘yicha nazoratga ega bo‘ladi.</p></div>
 </div></div></main>}