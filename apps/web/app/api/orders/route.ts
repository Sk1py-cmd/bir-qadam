import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../lib/customer-auth';
import {CheckoutError,parseCustomerOrderRequest,payloadDigest,priceValidatedOffers} from '../../lib/customer-order.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const enabled=()=>process.env.BQ_CUSTOMER_ORDERING_ENABLED==='true';

export async function POST(request:NextRequest){
 // Explicit rollout gate. Never enable until OTP, partner login and courier confirmation exist.
 if(!enabled())return fail(503,'ordering_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')return fail(415,'json_required');
 const length=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(length)||length>4096)return fail(413,'request_too_large');
 let cart;
 try{
  const raw=await request.text();
  if(raw.length>4096)return fail(413,'request_too_large');
  cart=parseCustomerOrderRequest(JSON.parse(raw));
 }catch(error){
  if(error instanceof CheckoutError)return fail(error.status,error.code);
  return fail(400,'invalid_json');
 }
 let db;
 try{db=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await db.query('BEGIN');
  const customerId=await customerFromToken(db,credential.token);
  if(!customerId){await db.query('ROLLBACK');return fail(401,'customer_verification_required');}
  // Serialize retry attempts for the same customer+request key, even across concurrent devices.
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[customerId,cart.idempotencyKey]);
  const digest=payloadDigest(cart);
  const previous=await db.query(`SELECT id::text AS id,status,total_uzs::text AS total
   ,request_payload_hash AS hash FROM orders
   WHERE customer_id=$1 AND client_request_id=$2 LIMIT 1`,[customerId,cart.idempotencyKey]);
  if(previous.rowCount){
   await db.query('COMMIT');
   if(previous.rows[0].hash!==digest)return fail(409,'idempotency_conflict');
   return NextResponse.json({id:previous.rows[0].id,status:previous.rows[0].status,totalUzs:previous.rows[0].total,
    currency:'UZS',existing:true},{headers});
  }
  const partner=await db.query(`SELECT id FROM partners WHERE id=$1 AND is_active=true
    AND kind IN ('store','restaurant') FOR SHARE`,[cart.partnerId]);
  if(!partner.rowCount){await db.query('ROLLBACK');return fail(409,'partner_unavailable');}
  const found=await db.query(`SELECT id::text AS id,title,price_uzs::text AS price_uzs
   FROM partner_offers WHERE partner_id=$1 AND id=ANY($2::uuid[])
   AND is_active=true AND price_uzs IS NOT NULL FOR SHARE`,[cart.partnerId,cart.items.map(x=>x.offerId)]);
  let priced;
  try{priced=priceValidatedOffers(cart,found.rows);}
  catch(error){
   await db.query('ROLLBACK');
   if(error instanceof CheckoutError)return fail(error.status,error.code);
   return fail(409,'unavailable_offers');
  }
  const order=await db.query(`INSERT INTO orders(customer_id,partner_id,status,delivery_address,total_uzs,
    client_request_id,request_payload_hash,recipient_name,recipient_phone,delivery_note)
    VALUES($1,$2,'pending',$3,$4,$5,$6,$7,$8,$9) RETURNING id::text AS id`,[
     customerId,cart.partnerId,cart.deliveryAddress,priced.totalUzs,
     cart.idempotencyKey,digest,cart.recipientName,cart.recipientPhone,cart.deliveryNote]);
  const id=order.rows[0].id;
  for(const item of priced.items){
   await db.query(`INSERT INTO order_items(order_id,product_id,offer_id,quantity,unit_price_uzs)
     VALUES($1,NULL,$2,$3,$4)`,[id,item.offerId,item.quantity,item.unitPriceUzs]);
  }
  await db.query(`INSERT INTO order_events(order_id,actor_id,from_status,to_status)
    VALUES($1,$2,NULL,'pending')`,[id,customerId]);
  await db.query('COMMIT');
  return NextResponse.json({id,status:'pending',totalUzs:priced.totalUzs,currency:'UZS',existing:false},
    {status:201,headers});
 }catch{
  try{await db.query('ROLLBACK');}catch{}
  return fail(503,'order_unavailable');
 }finally{db.release();}
}
