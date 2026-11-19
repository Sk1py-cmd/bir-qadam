import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../lib/admin-server';
import {canReviewApplication} from '../../../../../lib/admin-access';
import {recordId} from '../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
export async function GET(request:NextRequest,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return new NextResponse(null,{status:401});
  if(!await canReviewApplication(admin,id))return new NextResponse(null,{status:403});
  const result=await pool().query('SELECT content_type,body FROM partner_application_photos WHERE application_id=$1 LIMIT 1',[id]);
  if(!result.rowCount)return new NextResponse(null,{status:404});
  const photo=result.rows[0];
  return new NextResponse(new Uint8Array(photo.body),{headers:{'Content-Type':photo.content_type,'Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}