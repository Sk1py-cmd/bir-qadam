import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {partnerData,partnerStatus,recordId} from '../../../../lib/marketplace-validation';
import {adminCanAccess} from '../../../../lib/admin-territory';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function change(request:NextRequest,ctx:C,statusOnly:boolean){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'Invalid id');
 const parsed=(statusOnly?partnerStatus:partnerData).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid partner data');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const locked=await db.query('SELECT id,is_active,region_code,district_code FROM partners WHERE id=$1 FOR UPDATE',[id]);
   if(!locked.rowCount){await db.query('ROLLBACK');return fail(404,'Not found');}
   const current=locked.rows[0];
   if(!await adminCanAccess(db,admin,'manage',current.region_code,current.district_code)){
    await db.query('ROLLBACK');return fail(403,'Outside assigned territory');
   }
   let action:'updated'|'approved'|'suspended'='updated';
   if(statusOnly){
    const data=partnerStatus.parse(parsed.data);
    await db.query('UPDATE partners SET is_active=$2 WHERE id=$1',[id,data.active]);
    action=data.active?'approved':'suspended';
   }else{
    const x=partnerData.parse(parsed.data);
    if(!await adminCanAccess(db,admin,'manage',x.regionCode,x.districtCode)){
     await db.query('ROLLBACK');return fail(403,'Cannot move partner outside assigned territory');
    }
    let owner=await db.query('SELECT id FROM users WHERE phone=$1 FOR UPDATE',[x.ownerPhone]);
    if(!owner.rowCount)owner=await db.query("INSERT INTO users(phone,role) VALUES($1,'partner') RETURNING id",[x.ownerPhone]);
    await db.query('UPDATE partners SET owner_id=$2,name=$3,kind=$4,service_category=$5,city=$6,region_code=$7,district_code=$8,address=$9,description=$10,photo_url=$11,public_phone=$12,store_categories=$13 WHERE id=$1',
      [id,owner.rows[0].id,x.name,x.kind,x.category,x.city,x.regionCode,x.districtCode||null,x.address||null,x.description,x.photoUrl||null,x.publicPhone||null,x.storeCategories]);
   }
   await db.query('INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,action]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK');return fail(503,'Could not update partner');}
  finally{db.release();}
 }catch{return fail(503,'Database unavailable');}
}
export async function PUT(request:NextRequest,ctx:C){return change(request,ctx,false);}
export async function PATCH(request:NextRequest,ctx:C){return change(request,ctx,true);}
