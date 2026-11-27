import {redirect} from 'next/navigation';
import {adminFromCookies,pool} from '../../lib/admin-server';
import FinanceBoard,{type FinanceRow} from './FinanceBoard';

export const dynamic='force-dynamic';
export default async function FinancePage(){
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 // Finance is platform-wide: regional administrators must not see global payouts.
 if(admin.role!=='super_admin')redirect('/admin');
 let records:FinanceRow[]|null=null;
 try{
  const result=await pool().query<FinanceRow>(`
   SELECT f.order_id::text AS id,p.name AS partner,o.status AS order_status,
    f.payment_route,f.commission_uzs::text,f.platform_share_uzs::text,
    f.regional_share_uzs::text,
    f.accrued_at::text,f.settled_at::text
   FROM order_financials f
   JOIN orders o ON o.id=f.order_id
   JOIN partners p ON p.id=o.partner_id
   ORDER BY f.accrued_at DESC NULLS LAST,f.order_id DESC
   LIMIT 100`);
  records=result.rows;
 }catch{}
 return <FinanceBoard rows={records}/>;
}
