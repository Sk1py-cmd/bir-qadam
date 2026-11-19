import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../lib/customer-auth';
import {assertOrderTransition,CheckoutError} from '../../../lib/customer-order.mjs';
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

// Cancellation is available only to the verified buyer before partner acceptance.
// Lock the same order row as partner actions so concurrent accept/cancel cannot both win.
export async function PATCH(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')return fail(503,'ordering_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')return fail(415,'json_required');
 const length=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(length)||length>100)return fail(413,'request_too_large');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 try{
  const raw=await request.text();
  if(raw.length>100)return fail(413,'request_too_large');
  const body=JSON.parse(raw);
  if(!body||Array.isArray(body)||Object.keys(body).join(',')!=='status'||body.status!=='cancelled')return fail(400,'invalid_action');
 }catch{return fail(400,'invalid_json');}
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const buyer=await customerFromToken(db,credential.token);
  if(!buyer){await db.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const found=await db.query('SELECT status FROM orders WHERE id=$1 AND customer_id=$2 FOR UPDATE',[id,buyer]);
  if(!found.rowCount){await db.query('ROLLBACK');return fail(404,'order_not_found');}
  const current=found.rows[0].status;
  if(current==='cancelled'){
   await db.query('COMMIT');
   return NextResponse.json({data:{id,status:'cancelled'}},{headers});
  }
  if(current!=='pending'){await db.query('ROLLBACK');return fail(409,'cancellation_unavailable');}
  assertOrderTransition({from:current,to:'cancelled',actorRole:'customer',isBuyer:true});
  await db.query("UPDATE orders SET status='cancelled',updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO order_events(order_id,actor_id,from_status,to_status) VALUES($1,$2,$3,'cancelled')",[id,buyer,current]);
  await db.query('COMMIT');
  return NextResponse.json({data:{id,status:'cancelled'}},{headers});
 }catch(error){
  try{await db.query('ROLLBACK');}catch{}
  if(error instanceof CheckoutError)return fail(error.status,error.code);
  return fail(503,'cancellation_unavailable');
 }finally{db.release();}
}

