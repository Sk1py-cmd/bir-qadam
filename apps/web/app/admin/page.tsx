import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../lib/admin-server';
import {allowedAdminTerritories} from '../lib/admin-access';
import AdminDashboard,{type DashboardStats,type RecentDriver} from './AdminDashboard';

export const dynamic='force-dynamic';

const unavailable:DashboardStats={
 drivers:null,activeDrivers:null,partners:null,orders:null,activePartners:null,openOrders:null,
 classifieds:null,pendingClassifieds:null,pendingApplications:null
};

export default async function AdminHome(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');

 let stats:DashboardStats=unavailable;
 let recentDrivers:RecentDriver[]=[];
 let updatedAt:string|null=null;
 let managedRegions:string[]=[];
 let reviewRegions:string[]=[];
 let managedTerritories:{regionCode:string;districtCode:string|null}[]=[];
 let reviewTerritories:{regionCode:string;districtCode:string|null}[]=[];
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
      (SELECT count(*)::int FROM orders WHERE status NOT IN ('delivered','cancelled')) AS "openOrders",
      (SELECT count(*)::int FROM classified_ads) AS classifieds,
      (SELECT count(*)::int FROM classified_ads WHERE status='pending') AS "pendingClassifieds",
      (SELECT count(*)::int FROM partner_applications WHERE status='pending') AS "pendingApplications"`),
    db.query(`SELECT id,first_name AS first,last_name AS last,
      region_code AS region,(status='active') AS active
      FROM drivers WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 4`)
   ]);
   if(overview.rows[0]){
    const row=overview.rows[0];
    stats={
     drivers:Number(row.drivers),activeDrivers:Number(row.activeDrivers),
     partners:Number(row.partners),orders:Number(row.orders),
     activePartners:Number(row.activePartners),openOrders:Number(row.openOrders),
     classifieds:Number(row.classifieds),pendingClassifieds:Number(row.pendingClassifieds),pendingApplications:Number(row.pendingApplications)
    };
   }
   recentDrivers=recent.rows.map(row=>({
    id:String(row.id),first:String(row.first),last:String(row.last),
    region:String(row.region),active:Boolean(row.active)
   }));
  }else{
   // Scope information comes from the database, not a browser-supplied region.
   const [managedGrants,reviewGrants]=await Promise.all([
    allowedAdminTerritories(admin,'partners'),
    allowedAdminTerritories(admin,'applications')
   ]);
   managedTerritories=managedGrants??[];
   reviewTerritories=reviewGrants??[];
   managedRegions=Array.from(new Set(managedTerritories.map(grant=>grant.regionCode)));
   reviewRegions=Array.from(new Set(reviewTerritories.map(grant=>grant.regionCode)));
   // Subqueries enforce exact region/district scope for every count;
   // no aggregate for a district-scoped admin may include the rest of a region.
   const overview=await db.query(`SELECT
      (SELECT count(*)::int FROM partners p
       WHERE EXISTS(SELECT 1 FROM admin_territory_assignments t
         WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_manage_partners=true
         AND t.region_code=p.region_code AND (t.district_code IS NULL OR t.district_code=p.district_code))) AS partners,
      (SELECT count(*)::int FROM partners p WHERE p.is_active=true
       AND EXISTS(SELECT 1 FROM admin_territory_assignments t
         WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_manage_partners=true
         AND t.region_code=p.region_code AND (t.district_code IS NULL OR t.district_code=p.district_code))) AS "activePartners",
      (SELECT count(*)::int FROM orders o JOIN partners p ON p.id=o.partner_id
       WHERE EXISTS(SELECT 1 FROM admin_territory_assignments t
         WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_manage_partners=true
         AND t.region_code=p.region_code AND (t.district_code IS NULL OR t.district_code=p.district_code))) AS orders,
      (SELECT count(*)::int FROM orders o JOIN partners p ON p.id=o.partner_id
       WHERE o.status NOT IN ('delivered','cancelled') AND EXISTS(SELECT 1 FROM admin_territory_assignments t
         WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_manage_partners=true
         AND t.region_code=p.region_code AND (t.district_code IS NULL OR t.district_code=p.district_code))) AS "openOrders",
      (SELECT count(*)::int FROM partner_applications a
       WHERE a.status='pending' AND EXISTS(SELECT 1 FROM admin_territory_assignments t
         WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_review_applications=true
         AND t.region_code=a.region_code AND (t.district_code IS NULL OR t.district_code=a.district_code))) AS "pendingApplications"`,
      [admin.id]);
   const row=overview.rows[0];
   if(row)stats={
    drivers:null,activeDrivers:null,
    partners:Number(row.partners),activePartners:Number(row.activePartners),
    orders:Number(row.orders),openOrders:Number(row.openOrders),pendingApplications:Number(row.pendingApplications)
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
  managedTerritories=[];
  reviewTerritories=[];
 }
 return <AdminDashboard stats={stats} recentDrivers={recentDrivers}
  adminName={admin.name} adminId={admin.id} adminRole={admin.role}
  managedRegions={managedRegions} reviewRegions={reviewRegions}
  managedTerritories={managedTerritories} reviewTerritories={reviewTerritories}
  updatedAt={updatedAt}/>;
}
