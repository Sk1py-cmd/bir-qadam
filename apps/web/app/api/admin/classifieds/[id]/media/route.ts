import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../lib/admin-server';
import {validateImage} from '../../../../../lib/market-media';
import {recordId} from '../../../../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
// Admins can attach at most six reviewed photos. This does not enable
// customer classifieds, public listing or automatic approval.
const MAX_ADMIN_PHOTOS=6;
const MAX_BODY=1_200_000;
export async function GET(request:NextRequest,ctx:Context){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value).catch(()=>null);
 if(!admin)return fail(401,'unauthorized');
 if(admin.role!=='super_admin')return fail(403,'forbidden');
 try{
  const result=await pool().query(`SELECT id::text AS id,position,
   '/api/admin/classifieds/'||ad_id::text||'/media/'||id::text AS url
   FROM classified_ad_media WHERE ad_id=$1 ORDER BY position`,[id]);
  return NextResponse.json({data:result.rows},{headers});
 }catch{return fail(503,'photo_storage_unavailable')}
}
export async function POST(request:NextRequest,ctx:Context){
 if(!csrfSafe(request))return fail(403,'invalid_origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value).catch(()=>null);
 if(!admin)return fail(401,'unauthorized');
 if(admin.role!=='super_admin')return fail(403,'forbidden');
 if(!(request.headers.get('content-type')||'').startsWith('multipart/form-data;'))
  return fail(415,'multipart_required');
 const declared=Number(request.headers.get('content-length'));
 if(!Number.isFinite(declared)||declared<=0||declared>MAX_BODY)return fail(413,'photo_too_large');
 let image:Awaited<ReturnType<typeof validateImage>>;
 try{
  const form=await request.formData();
  if([...form.keys()].some(key=>key!=='photo')||form.getAll('photo').length!==1)
   return fail(400,'invalid_form');
  const photo=form.get('photo');
  if(!(photo instanceof File))return fail(400,'invalid_photo');
  image=await validateImage(photo);
 }catch{return fail(400,'invalid_photo')}
 let db;
 try{db=await pool().connect()}catch{return fail(503,'database_unavailable')}
 try{
  await db.query('BEGIN');
  const found=await db.query('SELECT status FROM classified_ads WHERE id=$1 FOR UPDATE',[id]);
  if(!found.rowCount){await db.query('ROLLBACK');return fail(404,'not_found')}
  if(found.rows[0].status==='closed'){await db.query('ROLLBACK');return fail(409,'closed')}
  const photos=await db.query('SELECT count(*)::int AS count FROM classified_ad_media WHERE ad_id=$1',[id]);
  const count=Number(photos.rows[0].count);
  if(count>=MAX_ADMIN_PHOTOS){await db.query('ROLLBACK');return fail(409,'photo_limit')}
  await db.query('INSERT INTO classified_ad_media(ad_id,position,content_type,body) VALUES($1,$2,$3,$4)',
   [id,count,image.mime,image.body]);
  await db.query("UPDATE classified_ads SET status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'edited')",[id,admin.id]);
  await db.query('COMMIT');
  return NextResponse.json({ok:true,photoCount:count+1,status:'pending'},{headers});
 }catch{
  await db.query('ROLLBACK').catch(()=>{});
  return fail(503,'photo_storage_unavailable');
 }finally{db.release()}
}
