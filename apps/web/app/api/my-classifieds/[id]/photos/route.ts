import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../../lib/customer-auth';
import {validateImage} from '../../../../lib/market-media';
import {recordId} from '../../../../lib/marketplace-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const MAX_PHOTOS=10;
const MAX_UPLOAD_BYTES=1_200_000; // One 1-MiB image + multipart metadata per request.
const active=()=>process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED==='true';
function verifyWrite(request:NextRequest){
 const credential=customerCredential(request);
 if(!credential)return {error:fail(401,'customer_verification_required')};
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return {error:fail(403,'invalid_origin')};
 return {token:credential.token};
}
function revision(value:unknown){
 if(typeof value!=='string'||value.length>70||!Number.isFinite(Date.parse(value)))return null;
 return new Date(value).toISOString();
}
export async function PUT(request:NextRequest,ctx:C){
 if(!active())return fail(503,'classifieds_not_launched');
 const credential=verifyWrite(request);
 if(credential.error)return credential.error;
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 if(!(request.headers.get('content-type')||'').toLowerCase().startsWith('multipart/form-data;'))
  return fail(415,'multipart_required');
 const declared=Number(request.headers.get('content-length'));
 if(!Number.isFinite(declared)||declared<=0||declared>MAX_UPLOAD_BYTES)return fail(413,'photo_too_large');
 let photo:{mime:string;body:Buffer};
 let expectedUpdatedAt:string;
 let position:number;
 let replace:boolean;
 try{
  const form=await request.formData();
  if([...form.keys()].some(key=>!['photo','position','replace','expectedUpdatedAt'].includes(key))||
   form.getAll('photo').length!==1||form.getAll('position').length!==1||
   form.getAll('replace').length!==1||form.getAll('expectedUpdatedAt').length!==1)
   return fail(400,'invalid_form');
  const value=form.get('photo');
  const pos=form.get('position');
  const overwrite=form.get('replace');
  const updated=revision(form.get('expectedUpdatedAt'));
  if(!(value instanceof File)||typeof pos!=='string'||!/^(?:[0-9])$/.test(pos)||
     (overwrite!=='true'&&overwrite!=='false')||!updated)return fail(400,'invalid_form');
  position=Number(pos);
  replace=overwrite==='true';
  if(replace&&position!==0)return fail(400,'invalid_position');
  expectedUpdatedAt=updated;
  photo=await validateImage(value);
 }catch{return fail(400,'invalid_photo');}
 let client;
 try{client=await pool().connect()}catch{return fail(503,'database_unavailable')}
 try{
  await client.query('BEGIN');
  const owner=await customerFromToken(client,credential.token!);
  if(!owner){await client.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const rows=await client.query(
   'SELECT status,updated_at FROM classified_ads WHERE id=$1 AND created_by=$2 FOR UPDATE',[id,owner]);
  if(!rows.rowCount){await client.query('ROLLBACK');return fail(404,'classified_not_found');}
  const current=rows.rows[0];
  if(current.status==='closed'){await client.query('ROLLBACK');return fail(409,'classified_closed');}
  if(new Date(current.updated_at).toISOString()!==expectedUpdatedAt){
   await client.query('ROLLBACK');return fail(409,'classified_changed_reload');
  }
  const count=await client.query('SELECT count(*)::int AS n FROM classified_ad_media WHERE ad_id=$1',[id]);
  const existing=replace?0:Number(count.rows[0].n);
  if(position!==existing||existing>=MAX_PHOTOS){
   await client.query('ROLLBACK');return fail(409,'photo_position_conflict');
  }
  if(replace)await client.query('DELETE FROM classified_ad_media WHERE ad_id=$1',[id]);
  await client.query(
   'INSERT INTO classified_ad_media(ad_id,position,content_type,body) VALUES($1,$2,$3,$4)',
   [id,position,photo.mime,photo.body]);
  // Publishing is never automatic, even when only the photos change.
  const updated=await client.query(
   "UPDATE classified_ads SET status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=clock_timestamp() WHERE id=$1 RETURNING updated_at AS \"updatedAt\"",
   [id]);
  await client.query('INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',
   [id,owner,current.status==='pending'?'edited':'returned_to_review']);
  await client.query('COMMIT');
  return NextResponse.json({ok:true,status:'pending',photoCount:existing+1,updatedAt:updated.rows[0].updatedAt},{headers});
 }catch{
  try{await client.query('ROLLBACK')}catch{}
  return fail(503,'photos_unavailable');
 }finally{client.release()}
}
export async function DELETE(request:NextRequest,ctx:C){
 if(!active())return fail(503,'classifieds_not_launched');
 const credential=verifyWrite(request);
 if(credential.error)return credential.error;
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')
  return fail(415,'json_required');
 let expectedUpdatedAt:string|null=null;
 try{
  if(Number(request.headers.get('content-length')||0)>1500)return fail(413,'request_too_large');
  const body=await request.text();
  if(body.length>1500)return fail(413,'request_too_large');
  const parsed=JSON.parse(body);
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||
   Object.keys(parsed).length!==1||!Object.hasOwn(parsed,'expectedUpdatedAt'))
   return fail(400,'invalid_form');
  expectedUpdatedAt=revision(parsed.expectedUpdatedAt);
 }catch{return fail(400,'invalid_json');}
 if(!expectedUpdatedAt)return fail(400,'invalid_revision');
 let client;
 try{client=await pool().connect()}catch{return fail(503,'database_unavailable')}
 try{
  await client.query('BEGIN');
  const owner=await customerFromToken(client,credential.token!);
  if(!owner){await client.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const found=await client.query(
   'SELECT status,updated_at FROM classified_ads WHERE id=$1 AND created_by=$2 FOR UPDATE',[id,owner]);
  if(!found.rowCount){await client.query('ROLLBACK');return fail(404,'classified_not_found');}
  const current=found.rows[0];
  if(current.status==='closed'){await client.query('ROLLBACK');return fail(409,'classified_closed');}
  if(new Date(current.updated_at).toISOString()!==expectedUpdatedAt){
   await client.query('ROLLBACK');return fail(409,'classified_changed_reload');
  }
  const deleted=await client.query('DELETE FROM classified_ad_media WHERE ad_id=$1',[id]);
  if(!deleted.rowCount){await client.query('COMMIT');return NextResponse.json({ok:true,status:current.status,photoCount:0,updatedAt:current.updated_at},{headers});}
  const update=await client.query(
   "UPDATE classified_ads SET status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=clock_timestamp() WHERE id=$1 RETURNING updated_at AS \"updatedAt\"",
   [id]);
  await client.query('INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',
   [id,owner,current.status==='pending'?'edited':'returned_to_review']);
  await client.query('COMMIT');
  return NextResponse.json({ok:true,status:'pending',photoCount:0,updatedAt:update.rows[0].updatedAt},{headers});
 }catch{
  try{await client.query('ROLLBACK')}catch{}
  return fail(503,'photos_unavailable');
 }finally{client.release()}
}
