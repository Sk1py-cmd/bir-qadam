import {NextRequest,NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {pool} from '../../lib/admin-server';
import {applicationInput} from '../../lib/application-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:NextRequest){
 const origin=request.headers.get('origin');
 if(!origin||origin!==new URL(request.url).origin)return fail(403,'Invalid origin');
 const raw=await request.text().catch(()=>'');
 if(raw.length>7000)return fail(413,'Request too large');
 let body:unknown;
 try{body=JSON.parse(raw)}catch{return fail(400,'Invalid request')}
 const parsed=applicationInput.safeParse(body);
 if(!parsed.success)return fail(400,'Invalid application');
 const x=parsed.data;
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
   await db.query(`INSERT INTO partner_applications
    (name,contact_name,contact_phone,kind,service_category,city,address,description)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
    [x.name,x.contactName,x.phone,x.kind,x.category,x.city,x.address,x.description]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Unable to submit application')}
  finally{db.release();}
 }catch{return fail(503,'Service unavailable')}
}
