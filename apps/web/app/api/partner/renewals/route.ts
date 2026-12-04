import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const responseSchema=z.object({proposalId:z.string().uuid(),accept:z.boolean()}).strict();
async function owner(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return null;
 return partnerFromToken(pool(),request.cookies.get(PARTNER_COOKIE)?.value);
}
export async function GET(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'Partner portal not launched');
 try{
  const person=await owner(request);
  if(!person)return fail(401,'Owner verification required');
  const r=await pool().query(`SELECT n.id::text,n.partner_id::text AS "partnerId",n.commission_bps AS "commissionBps",
      n.monthly_fee_uzs::text AS "monthlyFeeUzs",n.connection_fee_uzs::text AS "connectionFeeUzs",
      n.contract_months AS "contractMonths",n.created_at AS "createdAt"
    FROM partner_tariff_renewal_proposals n JOIN partners p ON p.id=n.partner_id
    WHERE p.owner_id=$1 AND n.status='pending'
    ORDER BY n.created_at DESC LIMIT 100`,[person.id]);
  return NextResponse.json({data:r.rows},{headers});
 }catch{return fail(503,'Renewals unavailable');}
}
export async function POST(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'Partner portal not launched');
 if(request.headers.get('origin')!==new URL(request.url).origin||
   request.headers.get('x-bq-partner')!=='1')return fail(403,'Invalid origin');
 const parsed=responseSchema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Explicit answer required');
 try{
  const person=await owner(request);
  if(!person)return fail(401,'Owner verification required');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   // Ownership is checked under lock before proposal can be read or accepted.
   const row=await db.query(`SELECT n.*,p.owner_id FROM partner_tariff_renewal_proposals n
     JOIN partners p ON p.id=n.partner_id
     WHERE n.id=$1 AND p.owner_id=$2 FOR UPDATE OF n,p`,[parsed.data.proposalId,person.id]);
   if(!row.rowCount){await db.query('ROLLBACK');return fail(404,'Proposal not found');}
   const n=row.rows[0];
   if(n.status!=='pending'){await db.query('ROLLBACK');return fail(409,'Proposal no longer pending');}
   if(parsed.data.accept){
    const term=await db.query('SELECT * FROM partner_tariff_terms WHERE partner_id=$1 FOR UPDATE',[n.partner_id]);
    if(!term.rows[0]?.activated_at){await db.query('ROLLBACK');return fail(409,'Agreement not active');}
    const x=term.rows[0];
    const date=new Date(Math.max(Date.now(),x.contract_ends_at?new Date(x.contract_ends_at).getTime():0));
    if(!Number.isFinite(date.getTime())){await db.query('ROLLBACK');return fail(409,'Invalid existing term');}
    await db.query(`UPDATE partner_tariff_terms SET commission_bps=$2,monthly_fee_uzs=$3,
      connection_fee_uzs=$4,contract_months=$5,contract_ends_at=$6::timestamptz+
      $5::int*interval '1 month',consent_confirmed_at=now(),updated_at=now()
      WHERE partner_id=$1`,[n.partner_id,n.commission_bps,n.monthly_fee_uzs,n.connection_fee_uzs,n.contract_months,date.toISOString()]);
    await db.query(`INSERT INTO partner_tariff_consents(partner_id,owner_id,commission_bps,
       monthly_fee_uzs,connection_fee_uzs,trial_days,contract_months,trial_ends_at,contract_ends_at)
       SELECT t.partner_id,$2,t.commission_bps,t.monthly_fee_uzs,t.connection_fee_uzs,
              t.trial_days,t.contract_months,t.trial_ends_at,t.contract_ends_at
       FROM partner_tariff_terms t WHERE t.partner_id=$1`,[n.partner_id,person.id]);
   }
   await db.query('UPDATE partner_tariff_renewal_proposals SET status=$2,responded_by=$3,responded_at=now() WHERE id=$1',
      [n.id,parsed.data.accept?'accepted':'declined',person.id]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true,accepted:parsed.data.accept},{headers});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not respond to renewal');}
  finally{db.release();}
 }catch{return fail(503,'Renewals unavailable');}
}
