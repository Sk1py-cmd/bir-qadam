import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../../lib/admin-server';
import {recordId} from '../../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string;mediaId:string}>};
export async function GET(request:NextRequest,ctx:C){
 const {id,mediaId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)return new NextResponse(null,{status:404});
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return new NextResponse(null,{status:401});
  if(admin.role!=='super_admin')return new NextResponse(null,{status:403});
  const photo=await pool().query('SELECT content_type,body FROM classified_ad_media WHERE id=$1 AND ad_id=$2 LIMIT 1',[mediaId,id]);
  if(!photo.rowCount)return new NextResponse(null,{status:404});
  return new NextResponse(new Uint8Array(photo.rows[0].body),{headers:{
   'Content-Type':photo.rows[0].content_type,'Content-Disposition':'inline',
   'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
   'Content-Security-Policy':"default-src 'none'; sandbox"
  }});
 }catch{return new NextResponse(null,{status:503});}
}

const jsonFail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'private, no-store'}});
export async function DELETE(request:NextRequest,ctx:C){
 if(!csrfSafe(request))return jsonFail(403,'invalid_origin');
 const {id,mediaId}=await ctx.params;
 if(!recordId.safeParse(id).success||!recordId.safeParse(mediaId).success)
  return jsonFail(400,'invalid_id');
 const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value).catch(()=>null);
 if(!admin)return jsonFail(401,'unauthorized');
 if(admin.role!=='super_admin')return jsonFail(403,'forbidden');
 let db;
 try{db=await pool().connect()}catch{return jsonFail(503,'database_unavailable')}
 try{
  await db.query('BEGIN');
  const ad=await db.query('SELECT status FROM classified_ads WHERE id=$1 FOR UPDATE',[id]);
  if(!ad.rowCount){await db.query('ROLLBACK');return jsonFail(404,'not_found')}
  if(ad.rows[0].status==='closed'){await db.query('ROLLBACK');return jsonFail(409,'closed')}
  const removed=await db.query('DELETE FROM classified_ad_media WHERE id=$1 AND ad_id=$2 RETURNING position',[mediaId,id]);
  if(!removed.rowCount){await db.query('ROLLBACK');return jsonFail(404,'photo_not_found')}
  // Compact positions in ascending order to respect UNIQUE(ad_id,position).
  const trailing=await db.query('SELECT id,position FROM classified_ad_media WHERE ad_id=$1 AND position>$2 ORDER BY position',
   [id,removed.rows[0].position]);
  for(const row of trailing.rows)await db.query(
   'UPDATE classified_ad_media SET position=$2 WHERE id=$1',[row.id,row.position-1]);
  await db.query("UPDATE classified_ads SET status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=now() WHERE id=$1",[id]);
  await db.query("INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'edited')",[id,admin.id]);
  await db.query('COMMIT');
  return NextResponse.json({ok:true,status:'pending'},{headers:{'Cache-Control':'private, no-store'}});
 }catch{
  await db.query('ROLLBACK').catch(()=>{});
  return jsonFail(503,'photo_storage_unavailable');
 }finally{db.release()}
}
