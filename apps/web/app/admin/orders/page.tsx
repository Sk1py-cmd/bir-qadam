import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../../lib/admin-server';
import {allowedAdminRegions} from '../../lib/admin-access';
import OrderList,{type OrderRow} from './OrderList';

export const dynamic='force-dynamic';
const pageSize=30;
export default async function Orders({searchParams}:{searchParams:Promise<{page?:string}>}){
  const admin=await adminFromCookies();
  if(!admin)redirect('/admin/login');
  const regions=await allowedAdminRegions(admin,'partners');
  if(regions!==null&&!regions.length)redirect('/admin');
  const input=(await searchParams).page??'1';
  const page=/^[1-9]\d{0,5}$/.test(input)?Number(input):1;
  let rows:OrderRow[]|null=null;
  try {
    const result=await pool().query<OrderRow>(`SELECT o.id::text,p.name AS partner,p.city,o.status,
      o.total_uzs::text AS total,o.created_at AS created
      FROM orders o JOIN partners p ON p.id=o.partner_id
      WHERE ($1::text[] IS NULL OR p.region_code=ANY($1::text[]))
      ORDER BY o.created_at DESC,o.id DESC LIMIT $2 OFFSET $3`,[regions,pageSize+1,(page-1)*pageSize]);
    rows=result.rows;
  } catch {}
  return <OrderList rows={rows?.slice(0,pageSize)??null} page={page} more={(rows?.length??0)>pageSize}/>;
}
