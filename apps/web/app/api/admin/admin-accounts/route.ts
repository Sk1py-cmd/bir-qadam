import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401});
  if(admin.role!=='super_admin')return NextResponse.json({error:'Forbidden'},{status:403});
  const result=await pool().query(`SELECT u.id,COALESCE(u.display_name,'Администратор') AS name,u.phone
   FROM users u WHERE u.role='admin' AND EXISTS(SELECT 1 FROM admin_credentials c WHERE c.user_id=u.id)
   ORDER BY u.display_name NULLS LAST,u.created_at DESC LIMIT 200`);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Database unavailable'},{status:503})}
}
