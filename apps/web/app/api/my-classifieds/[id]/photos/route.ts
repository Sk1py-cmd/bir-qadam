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
const MAX_BYTES=3_300_000;
export async function PUT(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED!=='true')return fail(503,'classifieds_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 if(!(request.headers.get('content-type')||'').toLowerCase().startsWith('multipart/form-data;'))
  return fail(415,'multipart_required');
 const bytes=Number(request.headers.get('content-length')||0);
 if(!Number.isFinite(bytes)||bytes>MAX_BYTES)return fail(413,'photos_too_large');
 let files:{mime:string;body:Buffer}[]=[];
 let expectedUpdatedAt:string;
 try{
  const form=await request.formData();
  if([...form.keys()].some(key=>key!=='photos'&&key!=='expectedUpdatedAt')||
     form.getAll('expectedUpdatedAt').length!==1) return fail(400,'invalid_form');
  const raw=form.get('expectedUpdatedAt');
  if(typeof raw!=='string'||raw.length>70||!Number.isFinite(Date.parse(raw)))return fail(400,'invalid_revision');
  expectedUpdatedAt=new Date(raw).toISOString();
  const uploaded=form.getAll('photos');
  if(uploaded.length>3||uploaded.some(value=>!(value instanceof File)))return fail(400,'invalid_photo_count');
  const total=uploaded.reduce((n,value)=>n+(value instanceof File?value.size:0),0);
  if(total>3*1048576)return fail(413,'photos_too_large');
  files=await Promise.all(uploaded.map(file=>validateImage(file as File)));
 }catch{return fail(400,'invalid_photos');}
 let client;
 try{client=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await client.query('BEGIN');
  const owner=await customerFromToken(client,credential.token);
  if(!owner){await client.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const found=await client.query('SELECT id,status,updated_at FROM classified_ads WHERE id=$1 AND created_by=$2 FOR UPDATE',[id,owner]);
  if(!found.rowCount){await client.query('ROLLBACK');return fail(404,'classified_not_found');}
  if(found.rows[0].status==='closed'){await client.query('ROLLBACK');return fail(409,'classified_closed');}
  if(new Date(found.rows[0].updated_at).toISOString()!==expectedUpdatedAt){
   await client.query('ROLLBACK');return fail(409,'classified_changed_reload');
  }
  await client.query('DELETE FROM classified_ad_media WHERE ad_id=$1',[id]);
  for(let position=0;position<files.length;position++){
   const photo=files[position];
   await client.query('INSERT INTO classified_ad_media(ad_id,position,content_type,body) VALUES($1,$2,$3,$4)',
    [id,position,photo.mime,photo.body]);
  }
  // Changing or removing images always revokes existing approval.
  await client.query("UPDATE classified_ads SET status='pending',moderated_by=NULL,moderated_at=NULL,updated_at=now() WHERE id=$1",[id]);
  await client.query('INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',
   [id,owner,found.rows[0].status==='pending'?'edited':'returned_to_review']);
  await client.query('COMMIT');
  return NextResponse.json({ok:true,status:'pending',photoCount:files.length},{headers});
 }catch{
  try{await client.query('ROLLBACK')}catch{}
  return fail(503,'photos_unavailable');
 }finally{client.release();}
}
