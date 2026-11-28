import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {partnerData,partnerStatus,recordId} from '../../../../lib/marketplace-validation';
import {UZ_PLACES} from '../../../../lib/uzbekistan-locations';
import {allowedAdminTerritories,territoryAllows,canManagePartner,holdAdminTerritoryPermission} from '../../../../lib/admin-access';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function change(request:NextRequest,ctx:C,statusOnly:boolean){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid id');
 const parsed=(statusOnly?partnerStatus:partnerData).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid partner data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  if(!await canManagePartner(admin,id))return fail(403,'Region not assigned');
  if(!statusOnly){
   const nextRegion=partnerData.parse(parsed.data).regionCode;
   const nextDistrict=partnerData.parse(parsed.data).districtCode;
   const grants=await allowedAdminTerritories(admin,'partners');
   if(!nextRegion||!territoryAllows(grants,nextRegion,nextDistrict||null))return fail(403,'Target territory not assigned');
   if(nextDistrict&&!UZ_PLACES.some(place=>place.id===nextDistrict&&place.region===nextRegion))
    return fail(400,'Invalid district for selected region');
   const nextCity=partnerData.parse(parsed.data).city;
   if(!nextDistrict&&!UZ_PLACES.some(p=>p.region===nextRegion&&p.uz===nextCity)
    &&UZ_PLACES.some(p=>p.region!==nextRegion&&p.uz===nextCity))
    return fail(400,'This locality belongs to another region');
   const next=partnerData.parse(parsed.data);
   if(next.kind==='store'&&!next.storeCategories.length)return fail(400,'Choose a store category');
   if(next.kind!=='store'&&next.storeCategories.length)return fail(400,'Non-store partner cannot have store categories');
  }
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const locked=await db.query('SELECT id,is_active,region_code,district_code FROM partners WHERE id=$1 FOR UPDATE',[id]);
   if(!locked.rowCount){await db.query('ROLLBACK');return fail(404,'Not found');}
   const current=locked.rows[0];
   if(!await holdAdminTerritoryPermission(db,admin,'partners',current.region_code,current.district_code)){
    await db.query('ROLLBACK');return fail(403,'Region not assigned');
   }
   if(!statusOnly){
    const destination=partnerData.parse(parsed.data);
    if(!await holdAdminTerritoryPermission(db,admin,'partners',destination.regionCode,destination.districtCode||null)){
     await db.query('ROLLBACK');return fail(403,'Target territory not assigned');
    }
   }
   let action:'updated'|'approved'|'suspended'='updated';
   if(statusOnly){
    const data=partnerStatus.parse(parsed.data);
    await db.query('UPDATE partners SET is_active=$2 WHERE id=$1',[id,data.active]);
    // Start the welcome trial only on first activation; reactivation never resets it.
    // No billing or monetary charge is triggered by this update.
    // Old isolated integration fixtures do not yet include the preview-only table.
    // Production release requires applying and testing the canonical migration first.
    if(data.active&&(await db.query("SELECT to_regclass('public.partner_tariff_terms') AS present")).rows[0]?.present){
     await db.query(`INSERT INTO partner_tariff_terms(partner_id,activated_at,trial_ends_at,contract_ends_at)
      SELECT $1,now(),now()+COALESCE(t.trial_days,30)*interval '1 day',
       now()+COALESCE(t.contract_months,1)*interval '1 month'
      FROM (SELECT 1) seed LEFT JOIN partner_tariff_terms t ON t.partner_id=$1
      ON CONFLICT(partner_id) DO UPDATE SET
       activated_at=COALESCE(partner_tariff_terms.activated_at,now()),
       trial_ends_at=CASE WHEN partner_tariff_terms.activated_at IS NULL
          THEN now()+partner_tariff_terms.trial_days*interval '1 day'
          ELSE partner_tariff_terms.trial_ends_at END,
       contract_ends_at=CASE WHEN partner_tariff_terms.activated_at IS NULL
          THEN now()+partner_tariff_terms.contract_months*interval '1 month'
          ELSE partner_tariff_terms.contract_ends_at END`,[id]);
    }
    action=data.active?'approved':'suspended';
   }else{
    const x=partnerData.parse(parsed.data);
    if(!x.regionCode){await db.query('ROLLBACK');return fail(400,'A verified region is required');}
    let owner=await db.query('SELECT id FROM users WHERE phone=$1 FOR UPDATE',[x.ownerPhone]);
    if(!owner.rowCount)owner=await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[x.ownerPhone]);
    await db.query('UPDATE partners SET owner_id=$2,name=$3,kind=$4,service_category=$5,city=$6,address=$7,description=$8,photo_url=$9,public_phone=$10,region_code=$11,district_code=$12,store_categories=$13::text[],contact_name=$14,working_hours=$15,landmark=$16,website_url=$17,telegram_url=$18 WHERE id=$1',
      [id,owner.rows[0].id,x.name,x.kind,x.category,x.city,x.address||null,x.description,x.photoUrl||null,x.publicPhone||null,x.regionCode,x.districtCode||null,x.storeCategories,x.contactName||null,x.workingHours||null,x.landmark||null,x.websiteUrl||null,x.telegramUrl||null]);
   }
   await db.query('INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,action]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Could not update partner');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
export async function PUT(request:NextRequest,ctx:C){return change(request,ctx,false);}
export async function PATCH(request:NextRequest,ctx:C){return change(request,ctx,true);}
