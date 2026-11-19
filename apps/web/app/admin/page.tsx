import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../lib/admin-server';
import {allowedAdminRegions} from '../lib/admin-access';
import AdminDashboard,{type DashboardStats,type RecentDriver} from './AdminDashboard';

export const dynamic='force-dynamic';

const unavailable:DashboardStats={
 drivers:null,activeDrivers:null,partners:null,orders:null,activePartners:null,openOrders:null
};

export default async function AdminHome(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');

 let stats:DashboardStats=unavailable;
 let recentDrivers:RecentDriver[]=[];
 let updatedAt:string|null=null;
 let managedRegions:string[]=[];
 let reviewRegions:string[]=[];
 try{
  const db=pool();
  if(admin.role==='super_admin'){
   const [overview,recent]=await Promise.all([
    db.query(`SELECT
      (SELECT count(*)::int FROM drivers WHERE deleted_at IS NULL) AS drivers,
      (SELECT count(*)::int FROM drivers WHERE deleted_at IS NULL AND status='active') AS "activeDrivers",
      (SELECT count(*)::int FROM partners) AS partners,
      (SELECT count(*)::int FROM partners WHERE is_active) AS "activePartners",
      (SELECT count(*)::int FROM orders) AS orders,
      (SELECT count(*)::int FROM orders WHERE status NOT IN ('delivered','cancelled')) AS "openOrders"`),
    db.query(`SELECT id,first_name AS first,last_name AS last,
      region_code AS region,(status='active') AS active
      FROM drivers WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 4`)
   ]);
   if(overview.rows[0]){
    const row=overview.rows[0];
    stats={
     drivers:Number(row.drivers),activeDrivers:Number(row.activeDrivers),
     partners:Number(row.partners),orders:Number(row.orders),
     activePartners:Number(row.activePartners),openOrders:Number(row.openOrders)
    };
   }
   recentDrivers=recent.rows.map(row=>({
    id:String(row.id),first:String(row.first),last:String(row.last),
    region:String(row.region),active:Boolean(row.active)
   }));
  }else{
   // Scope information comes from the database, not a browser-supplied region.
   [managedRegions,reviewRegions]=await Promise.all([
    allowedAdminRegions(admin,'partners') as Promise<string[]>,
    allowedAdminRegions(admin,'applications') as Promise<string[]>
   ]);
   const overview=await db.query(`SELECT
      (SELECT count(*)::int FROM partners WHERE region_code=ANY($1::text[])) AS partners,
      (SELECT count(*)::int FROM partners WHERE region_code=ANY($1::text[]) AND is_active=true) AS "activePartners",
      (SELECT count(*)::int FROM orders o JOIN partners p ON p.id=o.partner_id
         WHERE p.region_code=ANY($1::text[])) AS orders,
      (SELECT count(*)::int FROM orders o JOIN partners p ON p.id=o.partner_id
         WHERE p.region_code=ANY($1::text[]) AND o.status NOT IN ('delivered','cancelled')) AS "openOrders"`,
      [managedRegions]);
   const row=overview.rows[0];
   if(row)stats={
    drivers:null,activeDrivers:null,
    partners:Number(row.partners),activePartners:Number(row.activePartners),
    orders:Number(row.orders),openOrders:Number(row.openOrders)
   };
  }
  updatedAt=new Date().toISOString();
 }catch{
  // If permissions/schema/database are unavailable, never fall back to global data.
  stats=unavailable;
  recentDrivers=[];
  updatedAt=null;
  managedRegions=[];
  reviewRegions=[];
 }
 return <AdminDashboard stats={stats} recentDrivers={recentDrivers}
  adminName={admin.name} adminId={admin.id} adminRole={admin.role}
  managedRegions={managedRegions} reviewRegions={reviewRegions}
  updatedAt={updatedAt}/>;
}
