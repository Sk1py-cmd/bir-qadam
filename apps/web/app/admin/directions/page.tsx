import Link from 'next/link';
import {redirect} from 'next/navigation';
import {CarFront, Megaphone, ShoppingBag, UtensilsCrossed, Scissors, Wrench, Truck, Hotel, Stethoscope, BusFront, GraduationCap, BookOpen, House, Smartphone, BriefcaseMedical, ArrowUpRight, Layers3} from 'lucide-react';
import {adminFromCookies,pool} from '../../lib/admin-server';
import ServiceDirections from './ServiceDirections';

export const dynamic='force-dynamic';

export type CategoryCount={count:number|null;unit:'partners'|'drivers'|'classifieds'};
export default async function DirectionsPage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 // Global counts may only be shown to the platform owner. Regional admins
 // must never see aggregate data belonging to other territories.
 const counts:Record<string,CategoryCount>={};
 if(admin.role==='super_admin'){
  try{
   const db=pool();
   const [partnerCounts,driverCount,classifiedCount]=await Promise.all([
    db.query<{kind:string;count:number}>(`SELECT kind,COUNT(*)::int AS count FROM partners GROUP BY kind`),
    db.query<{count:number}>(`SELECT COUNT(*)::int AS count FROM drivers WHERE deleted_at IS NULL`),
    db.query<{count:number}>(`SELECT COUNT(*)::int AS count FROM classified_ads`)
   ]);
   for(const item of partnerCounts.rows){
    if(item.kind==='store')counts.shops={count:Number(item.count),unit:'partners'};
    if(item.kind==='restaurant')counts.food={count:Number(item.count),unit:'partners'};
   }
   counts.taxi={count:Number(driverCount.rows[0]?.count??0),unit:'drivers'};
   counts.classifieds={count:Number(classifiedCount.rows[0]?.count??0),unit:'classifieds'};
  }catch{
   // A failed read is unknown, never silently reported as zero.
  }
 }
 return <ServiceDirections counts={counts} />;
}
