import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../lib/customer-auth';
import {placeFor} from '../../../lib/uzbekistan-locations';

export const dynamic='force-dynamic';
type Context={params:Promise<{view:string}>};
const respond=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const booking=z.object({action:z.literal('book'),key:z.string().uuid(),area:z.string().max(24),pickup:z.string().trim().min(3).max(140),destination:z.string().trim().min(3).max(140),seats:z.number().int().min(1).max(4)}).strict();
const transition=z.object({action:z.enum(['accept','start','finish','cancel']),id:z.string().uuid()}).strict();
async function handle(req:NextRequest,ctx:Context){
 if(process.env.NEXT_PUBLIC_BQ_TAXI_ENABLED!=='true')return respond({},503);
 const {view}=await ctx.params;
 if(view!=='passenger'&&view!=='driver')return respond({},404);
 const credential=customerCredential(req);
 if(!credential)return respond({},401);
 const write=req.method==='POST';
 if(write&&credential.transport==='cookie'&&req.headers.get('origin')!==req.nextUrl.origin)return respond({},403);
 const data=write?await req.json().catch(()=>null):null;
 const db=await pool().connect();
 let transactionOpen=false;
 try{
  await db.query('BEGIN');transactionOpen=true;
  const uid=await customerFromToken(db,credential.token);
  if(!uid)return respond({},401);
  const commit=async(value:unknown)=>{await db.query('COMMIT');transactionOpen=false;return respond(value);};
  if(view==='passenger'){
   if(!write){
    const result=await db.query(`SELECT r.id,r.status,r.pickup,r.destination,r.seats,r.created_at AS "createdAt",d.first_name AS driver,d.vehicle_make AS make,d.vehicle_model AS model,d.license_plate AS plate
     FROM city_rides r LEFT JOIN drivers d ON r.driver_id=d.id WHERE r.customer_id=$1 ORDER BY r.created_at DESC LIMIT 1`,[uid]);
    return await commit({rides:result.rows});
   }
   if(data?.action==='cancel'){
    const change=transition.safeParse(data);
    if(!change.success)return respond({},400);
    const result=await db.query("UPDATE city_rides SET status='cancelled' WHERE id=$1 AND customer_id=$2 AND status='waiting' RETURNING id",[change.data.id,uid]);
    return result.rowCount?await commit(result.rows[0]):respond({},409);
   }
   const parsed=booking.safeParse(data);
   if(!parsed.success)return respond({},400);
   const trip=parsed.data,place=placeFor(trip.area);
   if(!place||trip.pickup.toLowerCase()===trip.destination.toLowerCase())return respond({},400);
   const result=await db.query(`INSERT INTO city_rides(customer_id,request_key,region_code,area,pickup,destination,seats) VALUES($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT(customer_id,request_key) DO UPDATE SET request_key=excluded.request_key
    WHERE (city_rides.area,city_rides.pickup,city_rides.destination,city_rides.seats)=(excluded.area,excluded.pickup,excluded.destination,excluded.seats) RETURNING id`,
    [uid,trip.key,place.region,place.id,trip.pickup,trip.destination,trip.seats]);
   return result.rowCount?await commit(result.rows[0]):respond({},409);
  }
  const driver=(await db.query(`SELECT d.id,d.region_code,d.city_online FROM drivers d JOIN users u ON u.phone=d.phone_e164
   WHERE u.id=$1 AND d.status='active' AND d.deleted_at IS NULL AND d.city_rides FOR UPDATE OF d`,[uid])).rows[0];
  if(!driver)return respond({},403);
  if(!write){
   // Only the assigned driver sees the profile name. A pending regional offer never exposes it.
  let rides=await db.query(`SELECT r.id,r.status,r.pickup,r.destination,r.seats,r.created_at AS "createdAt",
    NULLIF(BTRIM(u.display_name),'') AS "customerName"
    FROM city_rides r JOIN users u ON u.id=r.customer_id
    WHERE r.driver_id=$1 AND r.status IN ('accepted','started')`,[driver.id]);
   if(!rides.rowCount&&driver.city_online)rides=await db.query("SELECT id,status,pickup,destination,seats,created_at AS \"createdAt\" FROM city_rides WHERE region_code=$1 AND status='waiting' AND customer_id<>$2 ORDER BY created_at LIMIT 30",[driver.region_code,uid]);
   return await commit({online:driver.city_online,rides:rides.rows});
  }
  if(data?.action==='online'||data?.action==='offline'){
   await db.query('UPDATE drivers SET city_online=$1 WHERE id=$2',[data.action==='online',driver.id]);
   return await commit({ok:true});
  }
  const parsed=transition.safeParse(data);
  if(!parsed.success)return respond({},400);
  const {id,action}=parsed.data;
  if(action==='cancel')return respond({},400);
  const result=action==='accept'
   ? await db.query("UPDATE city_rides SET driver_id=$1,status='accepted' WHERE id=$2 AND region_code=$3 AND status='waiting' AND $4 AND customer_id<>$5 RETURNING id",[driver.id,id,driver.region_code,driver.city_online,uid])
   : await db.query('UPDATE city_rides SET status=$3 WHERE id=$2 AND driver_id=$1 AND status=$4 RETURNING id',[driver.id,id,action==='start'?'started':'completed',action==='start'?'accepted':'started']);
  return result.rowCount?await commit(result.rows[0]):respond({},409);
 }catch(error){return respond({},(error as {code?:string}).code==='23505'?409:503);}
 finally{try{if(transactionOpen)await db.query('ROLLBACK');}finally{db.release();}}
}
export {handle as GET,handle as POST};
