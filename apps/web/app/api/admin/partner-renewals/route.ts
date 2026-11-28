import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const input=z.object({
 partnerId:z.string().uuid(),commissionBps:z.number().int().min(0).max(10000),
 monthlyFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),
 connectionFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),
 contractMonths:z.number().int().min(1).max(60)
}).strict();
export async function POST(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=input.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid renewal proposal');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(admin?.role!=='super_admin')return fail(403,'Super Admin only');
  const x=parsed.data,db=await pool().connect();
  try{
   await db.query('BEGIN');
   const partner=await db.query('SELECT id,is_active FROM partners WHERE id=$1 FOR UPDATE',[x.partnerId]);
   if(!partner.rowCount){await db.query('ROLLBACK');return fail(404,'Partner not found');}
   const terms=await db.query('SELECT activated_at FROM partner_tariff_terms WHERE partner_id=$1 FOR UPDATE',[x.partnerId]);
   if(!terms.rows[0]?.activated_at){await db.query('ROLLBACK');return fail(409,'Partner must be activated before renewal');}
   await db.query("UPDATE partner_tariff_renewal_proposals SET status='superseded',responded_at=now() WHERE partner_id=$1 AND status='pending'",[x.partnerId]);
   const result=await db.query(`INSERT INTO partner_tariff_renewal_proposals
      (partner_id,proposed_by,commission_bps,monthly_fee_uzs,connection_fee_uzs,contract_months)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING id::text`,
      [x.partnerId,admin.id,x.commissionBps,x.monthlyFeeUzs,x.connectionFeeUzs,x.contractMonths]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,id:result.rows[0].id},{headers});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not propose renewal');}
  finally{db.release();}
 }catch{return fail(503,'Renewal service unavailable');}
}
