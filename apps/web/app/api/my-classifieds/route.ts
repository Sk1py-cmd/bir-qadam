import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../lib/admin-server';
import {customerCredential,customerFromToken} from '../../lib/customer-auth';
import {classifiedData} from '../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const enabled=()=>process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED==='true';
const select=`SELECT a.id::text AS id,a.title,a.description,a.category,a.city,a.contact_phone AS phone,
 a.price_uzs::text AS price,a.status,a.created_at AS "createdAt",a.updated_at AS "updatedAt",
 COALESCE((SELECT json_agg(json_build_object('id',m.id::text,'url',
 '/api/my-classifieds/'||a.id::text||'/media/'||m.id::text) ORDER BY m.position)
 FROM classified_ad_media m WHERE m.ad_id=a.id),'[]'::json) AS photos
 FROM classified_ads a WHERE a.created_by=$1 ORDER BY a.created_at DESC,a.id DESC LIMIT 50`;

export async function GET(request:NextRequest){
 if(!enabled())return fail(503,'classifieds_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if([...request.nextUrl.searchParams.keys()].length)return fail(400,'unexpected_query');
 try{
  const db=pool();
  const owner=await customerFromToken(db,credential.token);
  if(!owner)return fail(401,'customer_verification_required');
  const found=await db.query(select,[owner]);
  return NextResponse.json({data:found.rows},{headers});
 }catch{return fail(503,'database_unavailable');}
}
export async function POST(request:NextRequest){
 if(!enabled())return fail(503,'classifieds_not_launched');
 const credential=customerCredential(request);
 if(!credential)return fail(401,'customer_verification_required');
 if(credential.transport==='cookie'&&request.headers.get('origin')!==request.nextUrl.origin)
  return fail(403,'invalid_origin');
 if((request.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase()!=='application/json')
  return fail(415,'json_required');
 let parsed;
 try{
  if(Number(request.headers.get('content-length')||0)>6000)return fail(413,'request_too_large');
  const raw=await request.text();
  if(raw.length>6000)return fail(413,'request_too_large');
  parsed=classifiedData.safeParse(JSON.parse(raw));
 }catch{return fail(400,'invalid_json');}
 if(!parsed.success)return fail(400,'invalid_classified_data');
 let client;
 try{client=await pool().connect();}catch{return fail(503,'database_unavailable');}
 try{
  await client.query('BEGIN');
  const owner=await customerFromToken(client,credential.token);
  if(!owner){await client.query('ROLLBACK');return fail(401,'customer_verification_required');}
  // Database-verified owner, never a supplied created_by or status.
  const x=parsed.data;
  const row=await client.query(
   `INSERT INTO classified_ads(title,description,category,city,contact_phone,price_uzs,created_by,status)
    VALUES($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING id::text AS id,updated_at AS "updatedAt"`,
   [x.title,x.description,x.category,x.city,x.phone,x.price,owner]);
  await client.query(
   "INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'created')",
   [row.rows[0].id,owner]);
  await client.query('COMMIT');
  return NextResponse.json({id:row.rows[0].id,status:'pending',updatedAt:row.rows[0].updatedAt},{status:201,headers});
 }catch{
  try{await client.query('ROLLBACK')}catch{}
  return fail(503,'classified_creation_unavailable');
 }finally{client.release();}
}
