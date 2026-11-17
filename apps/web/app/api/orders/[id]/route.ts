import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../lib/customer-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
type C={params:Promise<{id:string}>};
export async function GET(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')return fail(503,'ordering_not_launched');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 try{
  const db=pool(),customerId=await customerFromToken(db,credential.token);
  if(!customerId)return fail(401,'customer_verification_required');
  const result=await db.query(`SELECT id::text AS id,status,total_uzs::text AS "totalUzs",
   partner_id::text AS "partnerId",created_at AS "createdAt",updated_at AS "updatedAt"
   FROM orders WHERE id=$1 AND customer_id=$2 LIMIT 1`,[id,customerId]);
  if(!result.rowCount)return fail(404,'order_not_found');
  const items=await db.query(`SELECT oi.offer_id::text AS "offerId",
     oi.product_id::text AS "productId",oi.quantity,oi.unit_price_uzs::text AS "unitPriceUzs",
     COALESCE(po.title,p.name,'Item') AS name
     FROM order_items oi LEFT JOIN partner_offers po ON po.id=oi.offer_id
      LEFT JOIN products p ON p.id=oi.product_id
     WHERE oi.order_id=$1 ORDER BY oi.id`,[id]);
  return NextResponse.json({data:{...result.rows[0],items:items.rows}},{headers});
 }catch{return fail(503,'order_unavailable');}
}
