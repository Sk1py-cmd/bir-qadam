import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const error=(status:number,code:string)=>NextResponse.json({error:code},{status,headers});
export async function GET(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return error(503,'partner_portal_not_launched');
 const token=request.cookies.get(PARTNER_COOKIE)?.value;
 if(!token)return error(401,'partner_verification_required');
 try{
  const db=pool(),owner=await partnerFromToken(db,token);
  if(!owner)return error(401,'partner_verification_required');
  const partners=await db.query(`SELECT p.id::text AS id,p.name,p.kind,p.city,p.is_active AS "active",
    (SELECT count(*)::int FROM partner_offers f WHERE f.partner_id=p.id AND f.is_active=true) AS "offerCount"
    FROM partners p WHERE p.owner_id=$1 ORDER BY p.name,p.id LIMIT 100`,[owner.id]);
  const orders=await db.query(`SELECT o.id::text AS id,o.partner_id::text AS "partnerId",
      p.name AS "partnerName",o.status,o.total_uzs::text AS "totalUzs",
      o.recipient_name AS "recipientName",o.recipient_phone AS "recipientPhone",
      o.delivery_address AS "deliveryAddress",o.delivery_note AS "deliveryNote",
      o.created_at AS "createdAt",o.updated_at AS "updatedAt",
      da.courier_id::text AS "assignedCourierId",
      NULLIF(BTRIM(cu.display_name),'') AS "assignedCourierName",
      COALESCE((SELECT json_agg(json_build_object(
         'name',COALESCE(po.title,pr.name,'Item'),
         'quantity',oi.quantity,'unitPriceUzs',oi.unit_price_uzs::text
       ) ORDER BY oi.id)
       FROM order_items oi
       LEFT JOIN partner_offers po ON po.id=oi.offer_id
       LEFT JOIN products pr ON pr.id=oi.product_id
       WHERE oi.order_id=o.id),'[]'::json) AS items
    FROM orders o JOIN partners p ON p.id=o.partner_id
    LEFT JOIN delivery_assignments da ON da.order_id=o.id
    LEFT JOIN users cu ON cu.id=da.courier_id
    WHERE p.owner_id=$1 ORDER BY o.created_at DESC,o.id DESC LIMIT 50`,[owner.id]);
  return NextResponse.json({data:{partners:partners.rows,orders:orders.rows}},{headers});
 }catch{return error(503,'partner_data_unavailable');}
}
