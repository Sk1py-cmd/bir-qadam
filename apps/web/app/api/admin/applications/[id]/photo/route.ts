import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../lib/admin-server';
import {territoryFilter} from '../../../../../lib/admin-territory';
import {recordId} from '../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
export async function GET(request:NextRequest,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return new NextResponse(null,{status:401});
  const scope=territoryFilter('a',admin,'review',2);
  const result=await pool().query(`SELECT ph.content_type,ph.body FROM partner_application_photos ph JOIN partner_applications a ON a.id=ph.application_id WHERE ph.application_id=$1 AND ${scope.sql} LIMIT 1`,[id,...scope.params]);
  if(!result.rowCount)return new NextResponse(null,{status:404});
  const photo=result.rows[0];
  return new NextResponse(new Uint8Array(photo.body),{headers:{'Content-Type':photo.content_type,'Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}