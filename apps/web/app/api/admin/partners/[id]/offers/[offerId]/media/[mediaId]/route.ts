import {adminMayManagePartner} from '../../../../../../../../lib/admin-territory';
import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,pool} from '../../../../../../../../lib/admin-server';
import {recordId} from '../../../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;offerId:string;mediaId:string}>};
export async function GET(req:NextRequest,ctx:C){
 const {id,offerId,mediaId}=await ctx.params;
 if(![id,offerId,mediaId].every(x=>recordId.safeParse(x).success))return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return new NextResponse(null,{status:401});
  if(!await adminMayManagePartner(pool(),admin,id))return new NextResponse(null,{status:403});
  const row=await pool().query(`SELECT m.content_type,m.body FROM partner_offer_media m JOIN partner_offers o ON o.id=m.offer_id
   WHERE m.id=$1 AND m.offer_id=$2 AND o.partner_id=$3 LIMIT 1`,[mediaId,offerId,id]);
  if(!row.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(row.rows[0].body),{headers:{'Content-Type':row.rows[0].content_type,'Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}
