import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {applicationReview} from '../../../../lib/application-validation';
import {recordId} from '../../../../lib/marketplace-validation';
import {holdAdminTerritoryPermission} from '../../../../lib/admin-access';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function PATCH(request:NextRequest,ctx:Context){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid id');
 const parsed=applicationReview.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid decision');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const result=await db.query(`SELECT * FROM partner_applications WHERE id=$1 FOR UPDATE`,[id]);
   if(!result.rowCount){await db.query('ROLLBACK');return fail(404,'Not found')}
   const row=result.rows[0];
   // Check inside the transaction while holding the active region/district
   // assignment. A concurrent revoke must wait for this review to finish.
   if(!await holdAdminTerritoryPermission(db,admin,'applications',row.region_code,row.district_code)){
    await db.query('ROLLBACK');return fail(403,'Region not assigned');
   }
   if(row.status!=='pending'){await db.query('ROLLBACK');return fail(409,'Already reviewed')}
   const x=parsed.data;
   if(x.status==='approved'){
    // Existing customer/admin role is never modified. Creating a listing does not grant login access.
    await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') ON CONFLICT(phone) DO NOTHING",[row.contact_phone]);
    const owners=await db.query('SELECT id FROM users WHERE phone=$1 LIMIT 1',[row.contact_phone]);
    if(!owners.rowCount)throw Error('Owner not found');
    const ownerId=owners.rows[0].id;
    const partner=await db.query(`INSERT INTO partners
     (owner_id,name,kind,service_category,city,address,description,public_phone,is_active,region_code,district_code)
     VALUES($1,$2,$3,$4,$5,$6,$7,NULL,false,$8,$9) RETURNING id`,
     [ownerId,row.name,row.kind,row.service_category,row.city,row.address||null,row.description,row.region_code||null,row.district_code||null]);
    await db.query(`INSERT INTO partner_profile_photos(partner_id,content_type,body)
     SELECT $2,content_type,body FROM partner_application_photos WHERE application_id=$1
     ON CONFLICT(partner_id) DO NOTHING`,[id,partner.rows[0].id]);
    await db.query(`INSERT INTO partner_media(partner_id,role,position,content_type,body)
      SELECT $2,role,position,content_type,body FROM partner_application_media WHERE application_id=$1
      ON CONFLICT(partner_id,role,position) DO NOTHING`,[id,partner.rows[0].id]);
    await db.query(`UPDATE partner_applications SET status='approved',reviewed_by=$2,
     reviewed_at=now(),review_note=$3,partner_id=$4 WHERE id=$1`,[id,admin.id,x.note||null,partner.rows[0].id]);
    await db.query("INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,'created')",[partner.rows[0].id,admin.id]);
   }else{
    await db.query(`UPDATE partner_applications SET status=$2,reviewed_by=$3,
     reviewed_at=now(),review_note=$4 WHERE id=$1`,[id,x.status,admin.id,x.note||null]);
   }
   await db.query('INSERT INTO partner_application_events(application_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,x.status==='pending'?'returned':x.status]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to review')}
  finally{db.release()}
 }catch{return fail(503,'Database unavailable')}
}
