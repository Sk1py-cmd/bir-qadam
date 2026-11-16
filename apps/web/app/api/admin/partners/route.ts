import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
import {partnerData} from '../../../lib/marketplace-validation';
import {territoryFilter,adminCanAccess} from '../../../lib/admin-territory';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});

export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const scope=territoryFilter('p',admin,'manage',1);
  const data=await pool().query(`SELECT p.id,p.name,p.kind,p.service_category AS category,p.city,p.store_categories AS "storeCategories",p.region_code AS "regionCode",p.district_code AS "districtCode",p.address,p.description,p.photo_url AS "photoUrl",p.public_phone AS "publicPhone",p.is_active AS active,
    u.phone AS "ownerPhone",p.created_at AS "createdAt"
    FROM partners p JOIN users u ON u.id=p.owner_id WHERE ${scope.sql} ORDER BY p.created_at DESC LIMIT 300`,scope.params);
  return NextResponse.json({data:data.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Database unavailable');}
}

export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=partnerData.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid partner data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const x=parsed.data;
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   if(!await adminCanAccess(db,admin,'manage',x.regionCode,x.districtCode)){
    await db.query('ROLLBACK');return fail(403,'Outside assigned territory');
   }
   // Never overwrite the role or credentials of an existing account.
   let owner=await db.query('SELECT id FROM users WHERE phone=$1 FOR UPDATE',[x.ownerPhone]);
   if(!owner.rowCount)owner=await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[x.ownerPhone]);
   const result=await db.query(`INSERT INTO partners(owner_id,name,kind,service_category,city,region_code,district_code,address,description,photo_url,public_phone,store_categories,is_active)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,false) RETURNING id`,
    [owner.rows[0].id,x.name,x.kind,x.category,x.city,x.regionCode,x.districtCode||null,x.address||null,x.description,x.photoUrl||null,x.publicPhone||null,x.storeCategories]);
   await db.query("INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,'created')",[result.rows[0].id,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({id:result.rows[0].id},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch(e){
   await db.query('ROLLBACK');
   if((e as {code?:string}).code==='23505')return fail(409,'Duplicate record; retry');
   return fail(503,'Could not create partner');
  }finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
