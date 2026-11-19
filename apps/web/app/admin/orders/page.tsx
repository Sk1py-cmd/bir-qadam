import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../../lib/admin-server';
import {allowedAdminTerritories} from '../../lib/admin-access';
import OrderList,{type OrderRow} from './OrderList';

export const dynamic='force-dynamic';
const pageSize=30;
export default async function Orders({searchParams}:{searchParams:Promise<{page?:string}>}){
  const admin=await adminFromCookies();
  if(!admin)redirect('/admin/login');
  const regions=await allowedAdminTerritories(admin,'partners');
  if(regions!==null&&!regions.length)redirect('/admin');
  const input=(await searchParams).page??'1';
  const page=/^[1-9]\d{0,5}$/.test(input)?Number(input):1;
  let rows:OrderRow[]|null=null;
  try {
    const result=await pool().query<OrderRow>(`SELECT o.id::text,p.name AS partner,p.city,o.status,
      o.total_uzs::text AS total,o.created_at AS created
      FROM orders o JOIN partners p ON p.id=o.partner_id
      WHERE ($1::boolean OR EXISTS(
       SELECT 1 FROM admin_territory_assignments t
       WHERE t.admin_id=$2 AND t.revoked_at IS NULL AND t.can_manage_partners=true
         AND t.region_code=p.region_code
         AND (t.district_code IS NULL OR t.district_code=p.district_code)))
      ORDER BY o.created_at DESC,o.id DESC LIMIT $3 OFFSET $4`,[admin.role==='super_admin',admin.id,pageSize+1,(page-1)*pageSize]);
    rows=result.rows;
  } catch {}
  return <OrderList rows={rows?.slice(0,pageSize)??null} page={page} more={(rows?.length??0)>pageSize}/>;
}
