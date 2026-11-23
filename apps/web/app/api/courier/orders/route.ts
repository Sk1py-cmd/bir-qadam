import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {courierCredential,courierFromToken} from '../../../lib/courier-auth';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
export async function GET(request:NextRequest){
 if(process.env.BQ_DELIVERY_ENABLED!=='true'||process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')
  return fail(503,'delivery_not_launched');
 const credential=courierCredential(request);
 if(!credential)return fail(401,'courier_verification_required');
 try{
  const db=pool();
  const courier=await courierFromToken(db,credential.token);
  if(!courier)return fail(401,'courier_verification_required');
  const rows=await db.query(
   'SELECT o.id::text AS id,o.status,o.total_uzs::text AS "totalUzs",o.created_at AS "createdAt",'+
   'p.name AS "partnerName",p.city,p.address AS "pickupAddress",p.public_phone AS "partnerPhone",o.delivery_address AS "deliveryAddress",'+
   'o.recipient_name AS "recipientName",o.recipient_phone AS "recipientPhone",'+
   'da.picked_up_at AS "pickedUpAt" '+
   'FROM delivery_assignments da JOIN orders o ON o.id=da.order_id '+
   'JOIN partners p ON p.id=o.partner_id '+
   "WHERE da.courier_id=$1 AND o.status IN ('preparing','on_the_way','delivered') "+
   'ORDER BY o.created_at DESC,o.id DESC LIMIT 50',[courier.id]);
  return NextResponse.json({data:rows.rows},{headers});
 }catch{return fail(503,'courier_orders_unavailable');}
}
