import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../../lib/admin-server';
import {recordId} from '../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;mediaId:string}>};
export async function GET(request:NextRequest,ctx:C){
 const {id,mediaId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return new NextResponse(null,{status:401});
  if(admin.role!=='super_admin')return new NextResponse(null,{status:403});
  const photo=await pool().query('SELECT content_type,body FROM classified_ad_media WHERE id=$1 AND ad_id=$2 LIMIT 1',[mediaId,id]);
  if(!photo.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(photo.rows[0].body),{headers:{
   'Content-Type':photo.rows[0].content_type,'Content-Disposition':'inline',
   'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
   'Content-Security-Policy':"default-src 'none'; sandbox"
  }});
 }catch{return new NextResponse(null,{status:503});}
}
