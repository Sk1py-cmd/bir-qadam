import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../lib/admin-server';
import {validateImage} from '../../../../../lib/market-media';
import {driverUuid} from '../../../../../lib/driver-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const maxMultipartBytes=1_200_000;

export async function GET(request:NextRequest,ctx:Context){
 const {id}=await ctx.params;
 if(!driverUuid.safeParse(id).success)return fail(400,'invalid_id');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'unauthorized');
  if(admin.role!=='super_admin')return fail(403,'forbidden');
  const media=await pool().query(`SELECT m.content_type,m.body FROM driver_vehicle_media m
    JOIN drivers d ON d.id=m.driver_id
    WHERE m.driver_id=$1 AND d.deleted_at IS NULL LIMIT 1`,[id]);
  if(!media.rowCount)return fail(404,'not_found');
  return new NextResponse(new Uint8Array(media.rows[0].body),{
   headers:{...headers,'Content-Type':media.rows[0].content_type,
    'Content-Disposition':'inline','Content-Security-Policy':"default-src 'none'; sandbox"}
  });
 }catch{return fail(503,'photo_storage_unavailable');}
}

export async function PUT(request:NextRequest,ctx:Context){
 if(!csrfSafe(request))return fail(403,'invalid_origin');
 const {id}=await ctx.params;
 if(!driverUuid.safeParse(id).success)return fail(400,'invalid_id');
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value).catch(()=>null);
 if(!admin)return fail(401,'unauthorized');
 if(admin.role!=='super_admin')return fail(403,'forbidden');
 if(!(request.headers.get('content-type')||'').startsWith('multipart/form-data;'))return fail(415,'multipart_required');
 const bytes=Number(request.headers.get('content-length'));
 if(!Number.isFinite(bytes)||bytes<=0||bytes>maxMultipartBytes)return fail(413,'photo_too_large');
 let image:Awaited<ReturnType<typeof validateImage>>;
 try{
  const form=await request.formData();
  if([...form.keys()].some(k=>k!=='photo')||form.getAll('photo').length!==1)return fail(400,'invalid_form');
  const file=form.get('photo');
  if(!(file instanceof File))return fail(400,'invalid_photo');
  image=await validateImage(file);
 }catch{return fail(400,'invalid_photo')}
 let db;
 try{db=await pool().connect()}catch{return fail(503,'database_unavailable')}
 try{
  await db.query('BEGIN');
  const driver=await db.query('SELECT id FROM drivers WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id]);
  if(!driver.rowCount){await db.query('ROLLBACK');return fail(404,'driver_not_found')}
  await db.query(`INSERT INTO driver_vehicle_media(driver_id,content_type,body) VALUES($1,$2,$3)
    ON CONFLICT(driver_id) DO UPDATE SET content_type=EXCLUDED.content_type,body=EXCLUDED.body,updated_at=now()`,
   [id,image.mime,image.body]);
  await db.query("UPDATE drivers SET updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO driver_audit_events(driver_id,actor_id,action) VALUES($1,$2,'updated')",[id,admin.id]);
  await db.query('COMMIT');
  return NextResponse.json({ok:true,photoUrl:'/api/admin/drivers/'+id+'/photo'},{headers});
 }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'photo_storage_unavailable')}
 finally{db.release()}
}

export async function DELETE(request:NextRequest,ctx:Context){
 if(!csrfSafe(request))return fail(403,'invalid_origin');
 const {id}=await ctx.params;
 if(!driverUuid.safeParse(id).success)return fail(400,'invalid_id');
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value).catch(()=>null);
 if(!admin)return fail(401,'unauthorized');
 if(admin.role!=='super_admin')return fail(403,'forbidden');
 let db;
 try{db=await pool().connect()}catch{return fail(503,'database_unavailable')}
 try{
  await db.query('BEGIN');
  const driver=await db.query('SELECT id FROM drivers WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id]);
  if(!driver.rowCount){await db.query('ROLLBACK');return fail(404,'driver_not_found')}
  const removed=await db.query('DELETE FROM driver_vehicle_media WHERE driver_id=$1 RETURNING driver_id',[id]);
  if(!removed.rowCount){await db.query('ROLLBACK');return fail(404,'photo_not_found')}
  await db.query("UPDATE drivers SET updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO driver_audit_events(driver_id,actor_id,action) VALUES($1,$2,'updated')",[id,admin.id]);
  await db.query('COMMIT');
  return NextResponse.json({ok:true},{headers});
 }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'photo_storage_unavailable')}
 finally{db.release()}
}
