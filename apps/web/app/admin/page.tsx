import {adminFromCookies} from '../lib/admin-server';
import {redirect} from 'next/navigation';
export const dynamic='force-dynamic';
import BrandLogo from '../components/BrandLogo';
import {AdminDriverLink} from './drivers/AdminDrivers';
import SettingsMenu from '../components/SettingsMenu';
import { T } from '../components/Language';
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
export default async function AdminPreview(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 return <main className="admin-preview">
 <header className="admin-header"><Link href="/" className="admin-back"><ArrowLeft size={17}/> <T k='admin.back'/></Link><BrandLogo className="admin-brand"/><div className="header-preferences"><SettingsMenu/></div><span className="admin-mode"><LockKeyhole size={14}/> <T k='admin.demo'/></span></header>
 <div className="admin-shell"><aside className="admin-side"><div className="admin-side-heading">BIR QADAM / HQ</div><div className="admin-nav-active"><Landmark size={18}/> <T k='admin.center'/></div><div className="admin-side-note"><T k='admin.sideNote'/></div></aside>
 <div className="admin-content"><div className="admin-eyebrow"><span/> <T k='admin.eyebrow'/></div><div className="admin-title-row"><div><h1><T k='admin.center'/><span>.</span></h1><p><T k='admin.intro'/></p></div><div className="admin-badge"><T k='admin.preview'/> <ArrowUpRight size={16}/></div></div>
 <div className="admin-notice"><LockKeyhole size={20}/><div><strong><T k='admin.noticeTitle'/></strong><p><T k='admin.notice'/></p></div></div>
 <div className="admin-section-heading"><div><span><T k='admin.section'/></span><h2><T k='admin.modules'/></h2></div><span><T k='admin.modulesCount'/></span></div>
 <AdminDriverLink/><div className="admin-module-grid">{modules.map((m,i)=><article className={'admin-module admin-module-'+i} key={m.title}><div className="admin-module-top"><span><T k={('admin.category.'+(['structure','management','partnership','finance','operations','security'] as const)[i]) as any}/></span><ArrowUpRight size={17}/></div><div className="admin-module-icon"><m.icon size={25} strokeWidth={1.7}/></div><h3><T k={'admin.'+(['regions','offices','partners','commissions','orders','access'] as const)[i] as any}/></h3><p><T k={'admin.'+(['regions','offices','partners','commissions','orders','access'] as const)[i]+'.desc' as any}/></p><small><T k='admin.soon'/></small></article>)}</div>
 <div className="admin-bottom"><div><span><T k='admin.model'/></span><h2><T k='admin.modelTitle'/></h2></div><p><T k='admin.modelDesc'/></p></div>
 </div></div></main>}