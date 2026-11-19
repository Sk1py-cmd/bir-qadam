import {NextRequest,NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {pool} from '../../lib/admin-server';
import {applicationInput} from '../../lib/application-validation';
import {validTerritory} from '../../lib/admin-territory';
import {MAX_UPLOAD_BYTES,readMedia} from '../../lib/market-media';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:NextRequest){
 const origin=request.headers.get('origin');
 if(!origin||origin!==new URL(request.url).origin)return fail(403,'Invalid origin');
 const contentType=request.headers.get('content-type')||'';
 const limit=MAX_UPLOAD_BYTES;
 if(Number(request.headers.get('content-length')||'0')>limit)return fail(413,'Photo too large');
 let body:unknown;
 let picture:Buffer|null=null;
 let pictureMime:string|null=null;
 let media:Awaited<ReturnType<typeof readMedia>>=[];
 if(contentType.startsWith('multipart/form-data')){
  const form=await request.formData().catch(()=>null);
  if(!form)return fail(400,'Invalid form');
  try{media=await readMedia(form)}catch{return fail(400,'Invalid images; max 10 gallery and 3.2 MB total')}
  const json=form.get('application');
  if(typeof json!=='string'||json.length>7000)return fail(400,'Invalid application');
  try{body=JSON.parse(json)}catch{return fail(400,'Invalid application')}
  const file=form.get('photo');
  if(file!==null){
   if(!(file instanceof File)||file.size>1048576||file.size<32)return fail(400,'Invalid photo');
   const allowed=['image/jpeg','image/png','image/webp'];
   if(!allowed.includes(file.type))return fail(400,'Invalid photo type');
   const bytes=Buffer.from(await file.arrayBuffer());
   const jpeg=bytes.length>=4&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
   const png=bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR';
   const webp=bytes.length>=20&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
   if(!((file.type==='image/jpeg'&&jpeg)||(file.type==='image/png'&&png)||(file.type==='image/webp'&&webp)))return fail(400,'Invalid photo content');
   picture=bytes;pictureMime=file.type;
  }
 }else if(contentType.startsWith('application/json')){
  const raw=await request.text().catch(()=>'');
  if(raw.length>7000)return fail(413,'Request too large');
  try{body=JSON.parse(raw)}catch{return fail(400,'Invalid request')}
 }else return fail(415,'Unsupported media type');
 const parsed=applicationInput.safeParse(body);
 if(!parsed.success)return fail(400,'Invalid application');
 const x=parsed.data;
 if(x.districtCode&&(!x.regionCode||!validTerritory(x.regionCode,x.districtCode)))return fail(400,'Invalid district for region');
 // Silent honeypot for automated submissions. No data stored.
 if(x.website)return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 try{
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   // Atomic per-phone limit. The hash avoids saving phone numbers in the limiter.
   const phoneKey='phone:'+createHash('sha256').update(x.phone).digest('hex');
   const limit=await db.query(`
    INSERT INTO partner_application_rate_limits(bucket,window_started_at,attempts)
    VALUES($1,now(),1)
    ON CONFLICT(bucket) DO UPDATE SET
      attempts=CASE WHEN partner_application_rate_limits.window_started_at < now()-interval '24 hours' THEN 1 ELSE partner_application_rate_limits.attempts+1 END,
      window_started_at=CASE WHEN partner_application_rate_limits.window_started_at < now()-interval '24 hours' THEN now() ELSE partner_application_rate_limits.window_started_at END
    RETURNING attempts`,[phoneKey]);
   if(Number(limit.rows[0].attempts)>3){await db.query('ROLLBACK');return fail(429,'Too many applications');}
   const existing=await db.query(`SELECT 1 FROM partner_applications
    WHERE contact_phone=$1 AND status='pending' AND created_at > now()-interval '30 days' LIMIT 1`,[x.phone]);
   if(existing.rowCount){await db.query('ROLLBACK');return fail(409,'Application already pending');}
   const submission=await db.query(`INSERT INTO partner_applications
    (name,contact_name,contact_phone,kind,service_category,city,address,description,region_code,district_code)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [x.name,x.contactName,x.phone,x.kind,x.category,x.city,x.address,x.description,x.regionCode??null,x.districtCode||null]);
   for(const item of media){await db.query('INSERT INTO partner_application_media(application_id,role,position,content_type,body) VALUES($1,$2,$3,$4,$5)',[submission.rows[0].id,item.role,item.position,item.image.mime,item.image.body]);}
   if(picture&&pictureMime)await db.query(
    'INSERT INTO partner_application_photos(application_id,content_type,body) VALUES($1,$2,$3)',
    [submission.rows[0].id,pictureMime,picture]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to submit application')}
  finally{db.release();}
 }catch{return fail(503,'Service unavailable')}
}
