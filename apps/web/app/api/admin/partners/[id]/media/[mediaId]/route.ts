import {adminMayManagePartner} from '../../../../../../lib/admin-territory';
import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../../lib/admin-server';
import {recordId} from '../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;mediaId:string}>};
export async function GET(req:NextRequest,ctx:C){
 const {id,mediaId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return new NextResponse(null,{status:401});
  if(!await adminMayManagePartner(pool(),admin,id))return new NextResponse(null,{status:403});
  const row=await pool().query('SELECT content_type,body FROM partner_media WHERE partner_id=$1 AND id=$2 LIMIT 1',[id,mediaId]);
  if(!row.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(row.rows[0].body),{headers:{'Content-Type':row.rows[0].content_type,'Cache-Control':'private,no-store','Content-Disposition':'inline','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}
