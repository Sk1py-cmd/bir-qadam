import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const headers={'Cache-Control':'no-store'};
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(admin?.role!=='super_admin')return NextResponse.json({error:'Super Admin only'},{status:403,headers});
  const result=await pool().query(`SELECT o.id::text,p.name AS partner,o.total_uzs::text AS "totalUzs",o.status
    FROM orders o JOIN partners p ON p.id=o.partner_id
    WHERE o.status IN ('delivered','cancelled')
      AND NOT EXISTS(SELECT 1 FROM refund_requests r WHERE r.order_id=o.id
        AND r.status IN ('pending','in_review','approved'))
    ORDER BY o.created_at DESC,o.id DESC LIMIT 100`);
  return NextResponse.json({data:result.rows},{headers});
 }catch{return NextResponse.json({error:'Eligible orders unavailable'},{status:503,headers});}
}
