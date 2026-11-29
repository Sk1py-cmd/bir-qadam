import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../../lib/admin-server';
import RegionIncomeBoard,{type RegionIncomeRow} from './RegionIncomeBoard';
export const dynamic='force-dynamic';
export default async function MyIncomePage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 let rows:RegionIncomeRow[]|null=null;
 try{
  const result=await pool().query<RegionIncomeRow>(`
   SELECT f.order_id::text AS id,p.name AS partner,
    p.region_code AS "regionCode",p.city,
    f.commission_uzs::text AS "commissionUzs",
    f.regional_share_uzs::text AS "regionalShareUzs",
    f.settled_at::text AS "settledAt",f.accrued_at::text AS "accruedAt"
   FROM order_financials f
   JOIN orders o ON o.id=f.order_id
   JOIN partners p ON p.id=o.partner_id
   WHERE f.accrued_at IS NOT NULL
    AND ($1::boolean OR EXISTS(
     SELECT 1 FROM admin_territory_assignments g
     WHERE g.admin_id=$2 AND g.revoked_at IS NULL
       AND g.can_manage_partners=true
       AND g.region_code=p.region_code
       AND (g.district_code IS NULL OR g.district_code=p.district_code)))
   ORDER BY f.accrued_at DESC NULLS LAST,f.order_id DESC
   LIMIT 100`,[admin.role==='super_admin',admin.id]);
  rows=result.rows;
 }catch{}
 return <RegionIncomeBoard rows={rows}/>;
}
