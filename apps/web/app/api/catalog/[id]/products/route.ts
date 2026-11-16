import {NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {validId} from '../../../../lib/catalog-api';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!validId(id))return NextResponse.json({error:'bad_id'},{status:400});
 try{
  const result=await pool().query(`SELECT listing.id,listing.name,listing.description,listing.price_uzs,listing.photo_url AS "photoUrl"
   FROM (
    SELECT id,partner_id,title AS name,description,price_uzs::text AS price_uzs,created_at,
     COALESCE((SELECT '/api/market/offers/'||partner_offers.id::text||'/media/'||m.id::text
      FROM partner_offer_media m WHERE m.offer_id=partner_offers.id ORDER BY m.position LIMIT 1),photo_url) AS photo_url
    FROM partner_offers WHERE partner_id=$1 AND is_active=true
    UNION ALL
    SELECT id,partner_id,name,description,price_uzs::text,created_at,NULL::text
    FROM products WHERE partner_id=$1 AND is_available=true
   ) listing JOIN partners p ON p.id=listing.partner_id
   WHERE p.is_active=true AND p.kind IN ('store','restaurant')
   ORDER BY listing.created_at DESC,listing.id DESC LIMIT 100`,[id]);
  return NextResponse.json({data:result.rows,source:'live'},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'catalog_unavailable'},{status:503})}
}
