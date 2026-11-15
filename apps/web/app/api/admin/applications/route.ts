import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401,headers:{'Cache-Control':'no-store'}});
  const result=await pool().query(`SELECT id,name,contact_name AS "contactName",contact_phone AS phone,
    kind,service_category AS category,city,address,description,status,review_note AS note,
    created_at AS "createdAt",reviewed_at AS "reviewedAt",partner_id AS "partnerId"
    FROM partner_applications ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END,created_at DESC LIMIT 300`);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Database unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
