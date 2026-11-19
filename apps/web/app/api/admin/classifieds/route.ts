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
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
  // Admin media review is independent from the public customer launch flag.
  // Older installations without the photo migration show an empty gallery safely.
  const mediaSchema=await pool().query("SELECT to_regclass('public.classified_ad_media') IS NOT NULL AS ready");
  const photoSelect=mediaSchema.rows[0]?.ready===true ? `COALESCE((SELECT json_agg(json_build_object('id',m.id::text,'url',
     '/api/admin/classifieds/'||a.id::text||'/media/'||m.id::text) ORDER BY m.position)
      FROM classified_ad_media m WHERE m.ad_id=a.id),'[]'::json)` : "'[]'::json";
  const data=await pool().query(`SELECT a.id,a.title,a.description,a.category,a.city,a.contact_phone AS phone,
    a.price_uzs::text AS price,a.status,a.created_at AS "createdAt",
    ${photoSelect} AS photos
    FROM classified_ads a ORDER BY a.created_at DESC LIMIT 300`);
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
  if(admin.role!=='super_admin')return fail(403,'Super Admin only');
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
