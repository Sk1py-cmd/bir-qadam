import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const schema=z.object({
 partnerId:z.string().uuid(),trialDays:z.number().int().min(0).max(90),
 commissionBps:z.number().int().min(0).max(10000),
 monthlyFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),
 connectionFeeUzs:z.string().regex(/^(0|[1-9][0-9]{0,13})$/),
 contractMonths:z.number().int().min(1).max(60)
}).strict();
export async function GET(request:NextRequest){
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(!admin)return fail(401,'Unauthorized');
  const result=await pool().query(`SELECT p.id::text,p.name,p.kind,p.is_active AS active,
      p.region_code AS "regionCode",p.city,
      COALESCE(t.trial_days,30) AS "trialDays",COALESCE(t.commission_bps,0) AS "commissionBps",
      COALESCE(t.monthly_fee_uzs,0)::text AS "monthlyFeeUzs",
      COALESCE(t.connection_fee_uzs,0)::text AS "connectionFeeUzs",
      COALESCE(t.contract_months,1) AS "contractMonths",
      t.activated_at AS "activatedAt",t.trial_ends_at AS "trialEndsAt",
      t.contract_ends_at AS "contractEndsAt",
      t.consent_confirmed_at AS "consentConfirmedAt"
    FROM partners p LEFT JOIN partner_tariff_terms t ON t.partner_id=p.id
    WHERE ($1::boolean OR EXISTS(SELECT 1 FROM admin_territory_assignments g
       WHERE g.admin_id=$2 AND g.revoked_at IS NULL AND g.can_manage_partners=true
       AND g.region_code=p.region_code AND (g.district_code IS NULL OR g.district_code=p.district_code)))
    ORDER BY p.created_at DESC LIMIT 300`,
    [admin.role==='super_admin',admin.id]);
  return NextResponse.json({data:result.rows,canEdit:admin.role==='super_admin'},{headers});
 }catch{return fail(503,'Partner terms unavailable');}
}
export async function PUT(request:NextRequest){
 if(!csrfSafe(request))return fail(403,'Invalid origin');
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Invalid partner terms');
 try{
  const admin=await adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value);
  if(admin?.role!=='super_admin')return fail(403,'Super Admin only');
  const x=parsed.data;
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const partner=await db.query('SELECT is_active FROM partners WHERE id=$1 FOR UPDATE',[x.partnerId]);
   if(!partner.rowCount){await db.query('ROLLBACK');return fail(404,'Partner not found');}
   const existing=await db.query('SELECT activated_at FROM partner_tariff_terms WHERE partner_id=$1 FOR UPDATE',[x.partnerId]);
   if(partner.rows[0].is_active||existing.rows[0]?.activated_at){
    await db.query('ROLLBACK');return fail(409,'Active agreement cannot be modified without a renewal and partner consent');
   }
   await db.query(`INSERT INTO partner_tariff_terms
    (partner_id,trial_days,commission_bps,monthly_fee_uzs,connection_fee_uzs,contract_months,updated_by)
    VALUES($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT(partner_id) DO UPDATE SET trial_days=EXCLUDED.trial_days,
    commission_bps=EXCLUDED.commission_bps,monthly_fee_uzs=EXCLUDED.monthly_fee_uzs,
    connection_fee_uzs=EXCLUDED.connection_fee_uzs,contract_months=EXCLUDED.contract_months,
    updated_at=now(),updated_by=EXCLUDED.updated_by`,
    [x.partnerId,x.trialDays,x.commissionBps,x.monthlyFeeUzs,x.connectionFeeUzs,x.contractMonths,admin.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not save agreement');}
  finally{db.release()}
 }catch{return fail(503,'Partner terms unavailable');}
}
