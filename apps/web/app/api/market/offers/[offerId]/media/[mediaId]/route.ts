import {NextResponse} from 'next/server';
import {pool} from '../../../../../../lib/admin-server';
import {recordId} from '../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{offerId:string;mediaId:string}>};
export async function GET(_req:Request,ctx:C){
 const {offerId,mediaId}=await ctx.params;if(!recordId.safeParse(offerId).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 try{
  const r=await pool().query(`SELECT m.content_type,m.body FROM partner_offer_media m JOIN partner_offers o ON o.id=m.offer_id
   JOIN partners p ON p.id=o.partner_id WHERE m.offer_id=$1 AND m.id=$2 AND o.is_active=true AND p.is_active=true LIMIT 1`,[offerId,mediaId]);
  if(!r.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(r.rows[0].body),{headers:{'Content-Type':r.rows[0].content_type,'Content-Disposition':'inline','Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new NextResponse(null,{status:503})}
}