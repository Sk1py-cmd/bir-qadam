import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../lib/admin-server';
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
 // Until driver/order finance summaries are territory-scoped, hide global stats from local administrators.
 if(admin.role==='super_admin')try{
  const db=pool();
  const [overview,recent]=await Promise.all([
   db.query(`
    SELECT
      (SELECT count(*)::int FROM drivers WHERE deleted_at IS NULL) AS drivers,
      (SELECT count(*)::int FROM drivers WHERE deleted_at IS NULL AND status='active') AS "activeDrivers",
      (SELECT count(*)::int FROM partners) AS partners,
      (SELECT count(*)::int FROM partners WHERE is_active) AS "activePartners",
      (SELECT count(*)::int FROM orders) AS orders,
      (SELECT count(*)::int FROM orders WHERE status NOT IN ('delivered','cancelled')) AS "openOrders"
   `),
   db.query(`
    SELECT id, first_name AS first, last_name AS last,
      region_code AS region, (status='active') AS active
    FROM drivers
    WHERE deleted_at IS NULL
    ORDER BY created_at DESC
    LIMIT 4
   `)
  ]);
  if(overview.rows[0]){
   const values=overview.rows[0];
   stats={
    drivers:Number(values.drivers),
    activeDrivers:Number(values.activeDrivers),
    partners:Number(values.partners),
    orders:Number(values.orders),
    activePartners:Number(values.activePartners),
    openOrders:Number(values.openOrders)
   };
  }
  updatedAt=new Date().toISOString();
  recentDrivers=recent.rows.map(row=>({
   id:String(row.id),first:String(row.first),last:String(row.last),
   region:String(row.region),active:Boolean(row.active)
  }));
 }catch{
  // Dashboard remains available but never substitutes illustrative figures for live data.
  stats=unavailable;
  recentDrivers=[];
  updatedAt=null;
 }
 return <AdminDashboard stats={stats} recentDrivers={recentDrivers}
  adminName={admin.name} adminRole={admin.role} updatedAt={updatedAt}/>;
}
