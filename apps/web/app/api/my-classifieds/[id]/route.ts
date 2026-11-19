import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../../lib/customer-auth';
import {classifiedData,recordId} from '../../../lib/marketplace-validation';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const edit=z.object({action:z.literal('edit'),expectedUpdatedAt:z.string().datetime({offset:true}),data:classifiedData}).strict();
const close=z.object({action:z.literal('close'),expectedUpdatedAt:z.string().datetime({offset:true})}).strict();

export async function PATCH(request:NextRequest,ctx:C){
 if(process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED!=='true')return fail(503,'classifieds_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')
  return fail(415,'json_required');
 let payload;
 try{
  if(Number(request.headers.get('content-length')||0)>6000)return fail(413,'request_too_large');
  const raw=await request.text();
  if(raw.length>6000)return fail(413,'request_too_large');
  const json=JSON.parse(raw);
  payload=json?.action==='close'?close.safeParse(json):edit.safeParse(json);
 }catch{return fail(400,'invalid_json');}
 if(!payload.success)return fail(400,'invalid_classified_data');
 let client;
 try{client=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await client.query('BEGIN');
  const owner=await customerFromToken(client,credential.token);
  if(!owner){await client.query('ROLLBACK');return fail(401,'customer_verification_required');}
  const found=await client.query(
   'SELECT id,status,updated_at FROM classified_ads WHERE id=$1 AND created_by=$2 FOR UPDATE',
   [id,owner]);
  if(!found.rowCount){await client.query('ROLLBACK');return fail(404,'classified_not_found');}
  const current=found.rows[0];
  if(current.status==='closed'){await client.query('ROLLBACK');return fail(409,'classified_closed');}
  if(new Date(current.updated_at).toISOString()!==new Date(payload.data.expectedUpdatedAt).toISOString()){
   await client.query('ROLLBACK');return fail(409,'classified_changed_reload');
  }
  if(payload.data.action==='close'){
   await client.query(
    "UPDATE classified_ads SET status='closed',moderated_by=NULL,moderated_at=NULL,updated_at=now() WHERE id=$1",
    [id]);
   await client.query("INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'closed')",[id,owner]);
   await client.query('COMMIT');
   return NextResponse.json({id,status:'closed'},{headers});
  }
  // Only customer-editable fields; never accept requested status or owner IDs.
  const x=payload.data.data;
  const edited=await client.query(
   `UPDATE classified_ads SET title=$2,description=$3,category=$4,city=$5,
     contact_phone=$6,price_uzs=$7,status='pending',moderated_by=NULL,moderated_at=NULL,
     updated_at=now() WHERE id=$1 RETURNING updated_at AS "updatedAt"`,
   [id,x.title,x.description,x.category,x.city,x.phone,x.price]);
  await client.query(
   'INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,$3)',
   [id,owner,current.status==='pending'?'edited':'returned_to_review']);
  await client.query('COMMIT');
  return NextResponse.json({id,status:'pending',updatedAt:edited.rows[0].updatedAt},{headers});
 }catch{
  try{await client.query('ROLLBACK');}catch{}
  return fail(503,'classified_update_unavailable');
 }finally{client.release();}
}
