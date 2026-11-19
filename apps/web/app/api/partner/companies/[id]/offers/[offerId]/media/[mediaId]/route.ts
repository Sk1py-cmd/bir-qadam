import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../../../../../lib/admin-server';
import {recordId} from '../../../../../../../../lib/marketplace-validation';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,partnerFromToken} from '../../../../../../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string;offerId:string;mediaId:string}>};
export async function GET(request:NextRequest,ctx:Context){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 const {id,offerId,mediaId}=await ctx.params;
 if(![id,offerId,mediaId].every(value=>recordId.safeParse(value).success))
  return new NextResponse(null,{status:404});
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return new NextResponse(null,{status:401});
  const found=await pool().query(`SELECT m.content_type,m.body FROM partner_offer_media m
   JOIN partner_offers o ON o.id=m.offer_id
   JOIN partners p ON p.id=o.partner_id
   WHERE m.id=$1 AND o.id=$2 AND p.id=$3 AND p.owner_id=$4 LIMIT 1`,
   [mediaId,offerId,id,user.id]);
  if(!found.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(found.rows[0].body),{headers:{
   'Content-Type':found.rows[0].content_type,'Content-Disposition':'inline',
   'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
   'Content-Security-Policy':"default-src 'none'; sandbox"
  }});
 }catch{return new NextResponse(null,{status:503})}
}
