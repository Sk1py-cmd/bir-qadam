import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {recordId} from '../../../../lib/marketplace-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(_request:NextRequest,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(404,'Not found');
 try{
  const db=pool();
  const partner=await db.query(`SELECT p.id,p.name,p.kind,p.service_category AS category,p.city,p.address,
   p.description,CASE WHEN ph.partner_id IS NOT NULL THEN '/api/market/partners/'||p.id::text||'/photo' ELSE p.photo_url END AS "photoUrl",p.public_phone AS "publicPhone"
   FROM partners p LEFT JOIN partner_profile_photos ph ON ph.partner_id=p.id WHERE p.id=$1 AND p.is_active=true LIMIT 1`,[id]);
  if(!partner.rowCount)return fail(404,'Not found');
  const offers=await db.query(`SELECT id,title,description,price_uzs::text AS price,photo_url AS "photoUrl"
    FROM partner_offers WHERE partner_id=$1 AND is_active=true ORDER BY created_at DESC LIMIT 100`,[id]);
  return NextResponse.json({partner:partner.rows[0],offers:offers.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
