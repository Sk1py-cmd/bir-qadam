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
  const partner=await db.query(`SELECT p.id,p.name,p.kind,p.service_category AS category,p.city,p.address,p.region_code AS "regionCode",p.district_code AS "districtCode",
   p.working_hours AS "workingHours",p.landmark,p.website_url AS "websiteUrl",
   p.telegram_url AS "telegramUrl",
   p.description,COALESCE((SELECT '/api/market/partners/'||p.id::text||'/media/'||m.id::text
    FROM partner_media m WHERE m.partner_id=p.id AND m.role='cover' LIMIT 1),
    CASE WHEN ph.partner_id IS NOT NULL THEN '/api/market/partners/'||p.id::text||'/photo' ELSE p.photo_url END) AS "photoUrl",
    (SELECT '/api/market/partners/'||p.id::text||'/media/'||m.id::text FROM partner_media m WHERE m.partner_id=p.id AND m.role='logo' LIMIT 1) AS "logoUrl",p.public_phone AS "publicPhone"
   FROM partners p LEFT JOIN partner_profile_photos ph ON ph.partner_id=p.id WHERE p.id=$1 AND p.is_active=true LIMIT 1`,[id]);
  if(!partner.rowCount)return fail(404,'Not found');
  const offers=await db.query(`SELECT o.id,o.title,o.description,o.price_uzs::text AS price,
    COALESCE((SELECT '/api/market/offers/'||o.id::text||'/media/'||m.id::text FROM partner_offer_media m WHERE m.offer_id=o.id ORDER BY m.position LIMIT 1),o.photo_url) AS "photoUrl",
    COALESCE((SELECT json_agg('/api/market/offers/'||o.id::text||'/media/'||m.id::text ORDER BY m.position)
      FROM partner_offer_media m WHERE m.offer_id=o.id),'[]'::json) AS images
    FROM partner_offers o WHERE o.partner_id=$1 AND o.is_active=true ORDER BY o.created_at DESC LIMIT 100`,[id]);
  const gallery=await db.query(`SELECT role,'/api/market/partners/'||partner_id::text||'/media/'||id::text AS url,position
    FROM partner_media WHERE partner_id=$1 ORDER BY role,position`,[id]);
  return NextResponse.json({partner:partner.rows[0],gallery:gallery.rows,offers:offers.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
