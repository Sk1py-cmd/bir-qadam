import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {driverFields} from '../../../lib/driver-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
const fields=`first_name,last_name,phone_e164,region_code,vehicle_make,vehicle_model,license_plate,city_rides,intercity_rides`;
const select=(photoExpression:string)=>`SELECT id,first_name AS first,last_name AS last,phone_e164 AS phone,region_code AS region,
vehicle_make AS make,vehicle_model AS model,license_plate AS plate,city_rides AS city,
intercity_rides AS intercity,(status='active') AS active,
${photoExpression} AS "vehiclePhotoUrl"
FROM drivers d WHERE deleted_at IS NULL`;

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
  // Previous deployments without migration 030 remain readable until rollout.
  const mediaReady=await pool().query("SELECT to_regclass('public.driver_vehicle_media') IS NOT NULL AS ready");
  const photo=mediaReady.rows[0]?.ready===true?
   "CASE WHEN EXISTS (SELECT 1 FROM driver_vehicle_media m WHERE m.driver_id=d.id) THEN '/api/admin/drivers/'||d.id::text||'/photo' ELSE NULL END":
   'NULL::text';
  const result=await pool().query(select(photo)+' ORDER BY created_at DESC LIMIT 200');
  return NextResponse.json({data:result.rows,vehiclePhotosEnabled:mediaReady.rows[0]?.ready===true},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=driverFields.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid driver information');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
  const input=parsed.data;
  const values=[input.first,input.last,input.phone,input.region,input.make,input.model,input.plate.toUpperCase(),input.city,input.intercity,admin.id];
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const inserted=await db.query(`INSERT INTO drivers (${fields},created_by,status)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'disabled') RETURNING id`,values);
   await db.query("INSERT INTO driver_audit_events(driver_id,actor_id,action) VALUES($1,$2,'created')",[inserted.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:inserted.rows[0].id},{status:201});
  }catch(error){
   await db.query('ROLLBACK');
   if((error as {code?:string}).code==='23505')return fail(409,'Driver phone already exists');
   return fail(503,'Unable to save driver');
  }finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
