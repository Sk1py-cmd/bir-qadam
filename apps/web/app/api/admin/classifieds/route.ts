import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {classifiedData} from '../../../lib/marketplace-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  // Legacy records are not yet tagged to a verified district; owner-only until migrated.
  if(admin.role!=='super_admin')return fail(403,'Not available to regional administrators');
  const data=await pool().query(`SELECT id,title,description,category,city,contact_phone AS phone,
    price_uzs::text AS price,status,created_at AS "createdAt"
    FROM classified_ads ORDER BY created_at DESC LIMIT 300`);
  return NextResponse.json({data:data.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=classifiedData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid classified data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  // Legacy records are not yet tagged to a verified district; owner-only until migrated.
  if(admin.role!=='super_admin')return fail(403,'Not available to regional administrators');
  const x=parsed.data,db=await pool().connect();
  try{
   await db.query('BEGIN');
   const result=await db.query(`INSERT INTO classified_ads(title,description,category,city,contact_phone,price_uzs,created_by)
     VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
     [x.title,x.description,x.category,x.city,x.phone,x.price,admin.id]);
   await db.query("INSERT INTO classified_admin_events(ad_id,actor_id,action) VALUES($1,$2,'created')",[result.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Could not create ad');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
