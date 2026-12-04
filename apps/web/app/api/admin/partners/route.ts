import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {partnerData} from '../../../lib/marketplace-validation';
import {UZ_PLACES} from '../../../lib/uzbekistan-locations';
import {allowedAdminTerritories,territoryAllows,holdAdminTerritoryPermission} from '../../../lib/admin-access';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const onboarding=partnerData.extend({onboardingTariff:z.object({trialDays:z.number().int().min(0).max(90),commissionBps:z.number().int().min(0).max(10000),monthlyFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),connectionFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),contractMonths:z.number().int().min(1).max(60)}).strict().optional()});
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  // Server-side territorial scope is checked for every row. A district grant
  // can never reveal partners from another district in the same region.
  const data=await pool().query(`SELECT p.id,p.name,p.kind,p.service_category AS category,p.city,(to_jsonb(p)->>'region_code') AS "regionCode",p.address,p.description,p.district_code AS "districtCode",
    p.contact_name AS "contactName",p.working_hours AS "workingHours",p.landmark,
    p.website_url AS "websiteUrl",p.telegram_url AS "telegramUrl",p.store_categories AS "storeCategories",p.photo_url AS "photoUrl",p.public_phone AS "publicPhone",p.is_active AS active,
    u.phone AS "ownerPhone",p.created_at AS "createdAt",
    (SELECT '/api/admin/partners/'||p.id::text||'/media/'||m.id::text
     FROM partner_media m WHERE m.partner_id=p.id AND m.role='logo'
     ORDER BY m.position LIMIT 1) AS "logoUrl",
    (SELECT '/api/admin/partners/'||p.id::text||'/media/'||m.id::text
     FROM partner_media m WHERE m.partner_id=p.id AND m.role='cover'
     ORDER BY m.position LIMIT 1) AS "coverUrl",
    (SELECT count(*)::int FROM partner_media m
     WHERE m.partner_id=p.id AND m.role='gallery') AS "galleryCount"
    FROM partners p JOIN users u ON u.id=p.owner_id
    WHERE ($1::boolean OR EXISTS(SELECT 1 FROM admin_territory_assignments t
     WHERE t.admin_id=$2 AND t.revoked_at IS NULL AND t.can_manage_partners=true
       AND t.region_code=p.region_code
       AND (t.district_code IS NULL OR t.district_code=p.district_code)))
    ORDER BY p.created_at DESC LIMIT 300`,
    [admin.role==='super_admin',admin.id]);
  return NextResponse.json({data:data.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}

export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=onboarding.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid partner data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const x=parsed.data;
  if(x.onboardingTariff&&admin.role!=='super_admin')return fail(403,'Only Super Admin can set commercial terms');
  if(!x.regionCode)return fail(400,'A verified region is required');
  if(x.districtCode&&!UZ_PLACES.some(place=>place.id===x.districtCode&&place.region===x.regionCode))
   return fail(400,'Invalid district for selected region');
  // Never silently assign a known city/district to the wrong region.
  if(!x.districtCode&&!UZ_PLACES.some(p=>p.region===x.regionCode&&p.uz===x.city)
   &&UZ_PLACES.some(p=>p.region!==x.regionCode&&p.uz===x.city))
   return fail(400,'This locality belongs to another region');
  // The list contains administrative places, not every settlement. Accept a
  // manually entered locality inside a verified region and optionally a district.
  // The partner remains inactive until an authorized administrator approves it.
  if(x.kind==='store'&&!x.storeCategories.length)return fail(400,'Choose a store category');
  if(x.kind!=='store'&&x.storeCategories.length)return fail(400,'Non-store partner cannot have store categories');
  const grants=await allowedAdminTerritories(admin,'partners');
  if(!territoryAllows(grants,x.regionCode,x.districtCode||null))return fail(403,'Territory not assigned');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   // Hold the exact scope until COMMIT so a revoked admin cannot create a
   // partner after Super Admin has withdrawn the grant.
   if(!await holdAdminTerritoryPermission(db,admin,'partners',x.regionCode,x.districtCode||null)){
    await db.query('ROLLBACK');return fail(403,'Territory not assigned');
   }
   // Never overwrite the role or credentials of an existing account.
   let owner=await db.query('SELECT id FROM users WHERE phone=$1 FOR UPDATE',[x.ownerPhone]);
   if(!owner.rowCount)owner=await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[x.ownerPhone]);
   const result=await db.query(`INSERT INTO partners(owner_id,name,kind,service_category,city,address,description,photo_url,public_phone,region_code,district_code,store_categories,is_active,contact_name,working_hours,landmark,website_url,telegram_url)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::text[],false,$13,$14,$15,$16,$17) RETURNING id`,
    [owner.rows[0].id,x.name,x.kind,x.category,x.city,x.address||null,x.description,x.photoUrl||null,x.publicPhone||null,x.regionCode,x.districtCode||null,x.storeCategories,x.contactName||null,x.workingHours||null,x.landmark||null,x.websiteUrl||null,x.telegramUrl||null]);
   if(x.onboardingTariff){
    const terms=x.onboardingTariff;
    await db.query(`INSERT INTO partner_tariff_terms(partner_id,trial_days,commission_bps,monthly_fee_uzs,connection_fee_uzs,contract_months,updated_by)
      VALUES($1,$2,$3,$4,$5,$6,$7)`,[result.rows[0].id,terms.trialDays,terms.commissionBps,terms.monthlyFeeUzs,terms.connectionFeeUzs,terms.contractMonths,admin.id]);
   }
   await db.query("INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,'created')",[result.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK');
   if((e as {code?:string}).code==='23505')return fail(409,'Duplicate record; retry');
   return fail(503,'Could not create partner');
  }finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
