import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(code:number,message:string)=>NextResponse.json({error:message},{status:code,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const city=(request.nextUrl.searchParams.get('city')||'').trim();
 if(city.length>100)return fail(400,'Invalid city');
 try{
  const results=await pool().query(`SELECT o.id,o.title,o.description,o.price_uzs::text AS price,
   o.partner_id AS "partnerId",p.name AS "partnerName",p.city,
   COALESCE((SELECT '/api/market/offers/'||o.id::text||'/media/'||m.id::text
     FROM partner_offer_media m WHERE m.offer_id=o.id ORDER BY m.position LIMIT 1),o.photo_url) AS "photoUrl"
   FROM partner_offers o
   JOIN partners p ON p.id=o.partner_id
   WHERE o.is_active=true AND p.is_active=true
    AND ($1::text='' OR p.city ILIKE '%'||$1||'%')
   ORDER BY o.created_at DESC,o.id DESC LIMIT 6`,[city]);
  return NextResponse.json({data:results.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Offers temporarily unavailable')}
}
