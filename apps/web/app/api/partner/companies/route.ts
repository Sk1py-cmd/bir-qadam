import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {legacyPartnerPortalEnabled,PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-portal';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!legacyPartnerPortalEnabled())return NextResponse.json({error:'legacy_partner_flow_disabled'},{status:503,headers:{'Cache-Control':'no-store'}});
 try{
  const user=await partnerFromToken(request.cookies.get(PARTNER_COOKIE)?.value);
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
  const result=await pool().query(`SELECT p.id,p.name,p.kind,p.city,
    p.is_active AS active,p.region_code AS "regionCode",p.district_code AS "districtCode"
   FROM partners p WHERE p.owner_id=$1 ORDER BY p.created_at DESC LIMIT 100`,[user.id]);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Service unavailable'},{status:503})}
}
