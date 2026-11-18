import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../../lib/customer-auth';
import {assertOrderTransition,CheckoutError} from '../../../../lib/customer-order.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});

// Buyer acknowledgement is server-verified evidence of handoff, not a courier-supplied flag.
// No payment capture, commission or settlement occurs here.
export async function POST(request:NextRequest,ctx:C){
 if(process.env.BQ_DELIVERY_ENABLED!=='true'||process.env.BQ_CUSTOMER_ORDERING_ENABLED!=='true')
  return fail(503,'delivery_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 if(Number(request.headers.get('content-length')||0)>0)return fail(400,'body_not_allowed');
 const {id}=await ctx.params;
 if(!UUID.test(id))return fail(400,'invalid_order_id');
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const buyer=await customerFromToken(db,credential.token);
  if(!buyer){await db.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const result=await db.query(
   'SELECT o.status,da.courier_id,da.picked_up_at FROM orders o '+
   'LEFT JOIN delivery_assignments da ON da.order_id=o.id '+
   'WHERE o.id=$1 AND o.customer_id=$2 FOR UPDATE OF o',[id,buyer]);
  if(!result.rowCount){await db.query('ROLLBACK');return fail(404,'order_not_found');}
  const current=result.rows[0];
  if(current.status==='delivered'){
   const previous=await db.query('SELECT 1 FROM buyer_delivery_confirmations WHERE order_id=$1 AND buyer_id=$2',[id,buyer]);
   if(!previous.rowCount){await db.query('ROLLBACK');return fail(409,'delivery_not_confirmed_by_buyer');}
   await db.query('COMMIT');
   return NextResponse.json({data:{id,status:'delivered',existing:true}},{headers});
  }
  if(current.status!=='on_the_way'||!current.courier_id||!current.picked_up_at){
   await db.query('ROLLBACK');return fail(409,'delivery_not_ready');
  }
  try{assertOrderTransition({from:current.status,to:'delivered',actorRole:'customer',isBuyer:true,hasDeliveryProof:true});}
  catch(error){
   await db.query('ROLLBACK');
   if(error instanceof CheckoutError)return fail(error.status,error.code);
   return fail(409,'invalid_transition');
  }
  await db.query('INSERT INTO buyer_delivery_confirmations(order_id,buyer_id,courier_id) VALUES($1,$2,$3)',[id,buyer,current.courier_id]);
  await db.query('UPDATE delivery_assignments SET delivered_at=now() WHERE order_id=$1',[id]);
  await db.query("UPDATE orders SET status='delivered',updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO order_events(order_id,actor_id,from_status,to_status) VALUES($1,$2,'on_the_way','delivered')",[id,buyer]);
  await db.query('COMMIT');
  return NextResponse.json({data:{id,status:'delivered',existing:false}},{headers});
 }catch{
  try{await db.query('ROLLBACK');}catch{}
  return fail(503,'buyer_receipt_unavailable');
 }finally{db.release();}
}
