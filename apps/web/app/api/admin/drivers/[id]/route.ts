import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../lib/admin-server';
import {driverFields,driverStatus,driverUuid} from '../../../../lib/driver-validation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
async function edit(request:NextRequest,context:Context,action:'update'|'status'|'delete'){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const {id}=await context.params;
 if(!driverUuid.safeParse(id).success)return fail(400,'Invalid driver ID');
 const parsed=action==='delete'?null:(action==='status'?driverStatus:driverFields).safeParse(await request.json().catch(()=>null));
 if(action!=='delete'&&!parsed?.success)return fail(400,'Invalid input');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  // Legacy records are not yet tagged to a verified district; owner-only until migrated.
  if(admin.role!=='super_admin')return fail(403,'Not available to regional administrators');
  const conn=await pool().connect();
  try {
   await conn.query('BEGIN');
   const locked=await conn.query('SELECT status FROM drivers WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id]);
   if(!locked.rowCount){await conn.query('ROLLBACK');return fail(404,'Driver not found');}
   let changedAction:string='updated';
   if(action==='update'){
    const x=driverFields.parse(parsed?.data);
    await conn.query(`UPDATE drivers SET first_name=$2,last_name=$3,phone_e164=$4,region_code=$5,
      vehicle_make=$6,vehicle_model=$7,license_plate=$8,city_rides=$9,intercity_rides=$10,updated_at=now()
      WHERE id=$1`,[id,x.first,x.last,x.phone,x.region,x.make,x.model,x.plate.toUpperCase(),x.city,x.intercity]);
   }else if(action==='status'){
    const active=driverStatus.parse(parsed?.data).active;
    changedAction=active?'activated':'disabled';
    await conn.query('UPDATE drivers SET status=$2,updated_at=now() WHERE id=$1',[id,active?'active':'disabled']);
   }else{
    changedAction='deleted';
    await conn.query("UPDATE drivers SET status='deleted',deleted_at=now(),updated_at=now() WHERE id=$1",[id]);
   }
   await conn.query('INSERT INTO driver_audit_events(driver_id,actor_id,action) VALUES($1,$2,$3)',[id,admin.id,changedAction]);
   await conn.query('COMMIT');
   return NextResponse.json({ok:true});
  }catch(error){
   await conn.query('ROLLBACK');
   if((error as {code?:string}).code==='23505')return fail(409,'Driver phone already exists');
   return fail(503,'Unable to update driver');
  }finally{conn.release();}
 }catch{return fail(503,'Database unavailable');}
}
export async function PUT(request:NextRequest,context:Context){return edit(request,context,'update');}
export async function PATCH(request:NextRequest,context:Context){return edit(request,context,'status');}
export async function DELETE(request:NextRequest,context:Context){return edit(request,context,'delete');}
