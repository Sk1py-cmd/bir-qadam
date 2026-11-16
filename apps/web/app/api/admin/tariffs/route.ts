import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {adminCanAccess,validTerritory} from '../../../lib/admin-territory';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(code:number,message:string)=>NextResponse.json({error:message},{status:code,headers:{'Cache-Control':'no-store'}});
const tariffInput=z.object({
 serviceCode:z.enum(['partner_connection','partner_monthly','ad_placement','classified_placement']),
 regionCode:z.string().nullable(),
 districtCode:z.string().nullable(),
 fixedPriceUzs:z.number().int().min(0).max(1000000000000).nullable(),
 percentBps:z.number().int().min(0).max(10000).nullable(),
 percentageBase:z.enum(['order_total','partner_revenue']).nullable(),
 enabled:z.boolean()
}).strict().superRefine((value,ctx)=>{
 const percentage=value.serviceCode==='partner_monthly';
 if(percentage?(value.percentBps===null||value.percentageBase===null||value.fixedPriceUzs!==null):
   (value.fixedPriceUzs===null||value.percentBps!==null||value.percentageBase!==null)){
  ctx.addIssue({code:'custom',message:'Amount and percentage basis do not match the service'});
 }
 if(value.regionCode===null&&value.districtCode!==null)ctx.addIssue({code:'custom',message:'District requires region'});
 else if(value.regionCode&&!validTerritory(value.regionCode,value.districtCode))ctx.addIssue({code:'custom',message:'Unknown territory'});
});
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const global=admin.role==='super_admin';
  const result=await pool().query(`SELECT t.id,t.service_code AS "serviceCode",s.name AS "serviceName",s.kind,s.enabled AS "serviceAvailable",
   t.region_code AS "regionCode",t.district_code AS "districtCode",
   t.fixed_price_uzs::text AS "fixedPriceUzs",t.percent_bps AS "percentBps",
   t.percentage_base AS "percentageBase",t.enabled,t.valid_from AS "validFrom"
   FROM billing_tariffs t JOIN billing_service_catalog s ON s.code=t.service_code
   WHERE t.valid_until IS NULL AND (${global?'TRUE':`t.region_code IS NOT NULL AND EXISTS (
    SELECT 1 FROM admin_territory_assignments a WHERE a.admin_id=$1 AND a.revoked_at IS NULL
     AND a.can_manage_local_prices=true AND a.region_code=t.region_code
     AND (a.district_code IS NULL OR a.district_code=t.district_code))`})
   ORDER BY t.region_code NULLS FIRST,t.district_code NULLS FIRST,t.service_code LIMIT 500`,
   global?[]:[admin.id]);
  const services=await pool().query('SELECT code,name,kind,unit,enabled FROM billing_service_catalog ORDER BY code');
  return NextResponse.json({data:result.rows,services:services.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable')}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=tariffInput.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid pricing');
 const x=parsed.data;
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(admin.role!=='super_admin'&&!x.regionCode)return fail(403,'Global prices are owner-only');
  // Platform connection fees and monthly percentages are set centrally.
  // Local administrators may adjust advertising/classified listing tariffs only.
  if(admin.role!=='super_admin'&&!['ad_placement','classified_placement'].includes(x.serviceCode))
   return fail(403,'Platform prices are owner-only');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   if(x.regionCode&&!await adminCanAccess(db,admin,'pricing',x.regionCode,x.districtCode)){
    await db.query('ROLLBACK');return fail(403,'No pricing permission for this territory');
   }
   const key=[x.serviceCode,x.regionCode||'',x.districtCode||''].join(':');
   await db.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',['birqadam-tariff',key]);
   const prior=await db.query(`SELECT * FROM billing_tariffs WHERE service_code=$1
    AND region_code IS NOT DISTINCT FROM $2 AND district_code IS NOT DISTINCT FROM $3
    AND valid_until IS NULL FOR UPDATE`,[x.serviceCode,x.regionCode,x.districtCode]);
   if(prior.rowCount){
    await db.query('UPDATE billing_tariffs SET valid_until=now() WHERE id=$1',[prior.rows[0].id]);
    await db.query(`INSERT INTO billing_audit_events (actor_id,action,target_type,target_id,before_value)
      VALUES($1,'tariff_closed','tariff',$2,$3::jsonb)`,[admin.id,prior.rows[0].id,JSON.stringify(prior.rows[0])]);
   }
   const insert=await db.query(`INSERT INTO billing_tariffs
    (service_code,region_code,district_code,fixed_price_uzs,percent_bps,percentage_base,enabled,changed_by)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [x.serviceCode,x.regionCode,x.districtCode,x.fixedPriceUzs,x.percentBps,x.percentageBase,x.enabled,admin.id]);
   await db.query(`INSERT INTO billing_audit_events(actor_id,action,target_type,target_id,after_value)
    VALUES($1,'tariff_created','tariff',$2,$3::jsonb)`,[admin.id,insert.rows[0].id,JSON.stringify(x)]);
   await db.query('COMMIT');
   return NextResponse.json({id:insert.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch(error){
   await db.query('ROLLBACK').catch(()=>{});
   return fail((error as {code?:string}).code==='23505'?409:503,'Unable to save tariff');
  }finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
