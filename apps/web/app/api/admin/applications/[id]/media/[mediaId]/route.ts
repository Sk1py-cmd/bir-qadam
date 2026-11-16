import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../../lib/admin-server';
import {territoryFilter} from '../../../../../../lib/admin-territory';
import {recordId} from '../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;mediaId:string}>};
export async function GET(req:NextRequest,ctx:C){
 const {id,mediaId}=await ctx.params;if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return new NextResponse(null,{status:401});
  const scope=territoryFilter('a',admin,'review',3);
  const r=await pool().query(`SELECT m.content_type,m.body FROM partner_application_media m JOIN partner_applications a ON a.id=m.application_id WHERE m.application_id=$1 AND m.id=$2 AND ${scope.sql} LIMIT 1`,[id,mediaId,...scope.params]);
  if(!r.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(r.rows[0].body),{headers:{'Content-Type':r.rows[0].content_type,'Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}