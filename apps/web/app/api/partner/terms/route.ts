import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../lib/admin-server';
import {PARTNER_COOKIE,partnerFromToken} from '../../../lib/partner-auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
const confirm=z.object({partnerId:z.string().uuid(),accept:z.literal(true)}).strict();
async function authenticate(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return null;
 return partnerFromToken(pool(),request.cookies.get(PARTNER_COOKIE)?.value);
}
export async function GET(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'partner_portal_not_launched');
 try{
  const owner=await authenticate(request);
  if(!owner)return fail(401,'Owner verification required');
  const r=await pool().query(`SELECT p.id::text AS id,p.name,p.is_active AS active,
    t.trial_days AS "trialDays",t.commission_bps AS "commissionBps",
    t.monthly_fee_uzs::text AS "monthlyFeeUzs",
    t.connection_fee_uzs::text AS "connectionFeeUzs",
    t.contract_months AS "contractMonths",
    t.trial_ends_at AS "trialEndsAt",t.contract_ends_at AS "contractEndsAt",
    t.consent_confirmed_at AS "consentConfirmedAt"
    FROM partners p LEFT JOIN partner_tariff_terms t ON t.partner_id=p.id
    WHERE p.owner_id=$1 ORDER BY p.name LIMIT 100`,[owner.id]);
  return NextResponse.json({data:r.rows},{headers});
 }catch{return fail(503,'Terms unavailable');}
}
export async function POST(request:NextRequest){
 if(process.env.BQ_PARTNER_PORTAL_ENABLED!=='true')return fail(503,'partner_portal_not_launched');
 if(request.headers.get('origin')!==new URL(request.url).origin||
    request.headers.get('x-bq-partner')!=='1')return fail(403,'Invalid origin');
 const parsed=confirm.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return fail(400,'Explicit consent is required');
 try{
  const owner=await authenticate(request);
  if(!owner)return fail(401,'Owner verification required');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const p=await db.query('SELECT id FROM partners WHERE id=$1 AND owner_id=$2 FOR UPDATE',
     [parsed.data.partnerId,owner.id]);
   if(!p.rowCount){await db.query('ROLLBACK');return fail(403,'Not your partner');}
   const term=await db.query('SELECT * FROM partner_tariff_terms WHERE partner_id=$1 FOR UPDATE',[parsed.data.partnerId]);
   if(!term.rowCount||!term.rows[0].activated_at){await db.query('ROLLBACK');return fail(409,'Agreement is not active');}
   if(term.rows[0].consent_confirmed_at){await db.query('COMMIT');return NextResponse.json({ok:true,alreadyConfirmed:true},{headers});}
   const x=term.rows[0];
   await db.query(`INSERT INTO partner_tariff_consents(partner_id,owner_id,commission_bps,monthly_fee_uzs,
    connection_fee_uzs,trial_days,contract_months,trial_ends_at,contract_ends_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [parsed.data.partnerId,owner.id,x.commission_bps,x.monthly_fee_uzs,x.connection_fee_uzs,
     x.trial_days,x.contract_months,x.trial_ends_at,x.contract_ends_at]);
   await db.query('UPDATE partner_tariff_terms SET consent_confirmed_at=now() WHERE partner_id=$1',
     [parsed.data.partnerId]);
   await db.query('COMMIT');
   return NextResponse.json({ok:true},{headers});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'Could not confirm terms');}
  finally{db.release();}
 }catch{return fail(503,'Terms unavailable');}
}
