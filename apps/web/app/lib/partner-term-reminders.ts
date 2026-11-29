import {pool} from './admin-server';
const reminders=[
 {kind:'trial',days:7},{kind:'trial',days:3},{kind:'trial',days:1},{kind:'contract',days:7},{kind:'contract',days:3},{kind:'contract',days:1}
] as const;

/** Writes only in-app notification rows. No messages or payment side effects. */
export async function checkPartnerTermDeadlines(){
 const client=await pool().connect();
 try{
  await client.query('BEGIN');
  let inserted=0;
  for(const type of ['trial','contract'] as const){
   const dueColumn=type==='trial'?'trial_ends_at':'contract_ends_at';
   for(const {kind,days} of reminders.filter(x=>x.kind===type)){
    const ev=kind+'_'+days+'d';
    // At most one reminder per partner, event, date and audience.
    // Use day boundaries in Asia/Tashkent; no catch-up for older stages.
    const q=await client.query(`INSERT INTO partner_term_notifications
     (partner_id,recipient_type,event_type,deadline_at)
     SELECT p.id,a.recipient,$1,t.${dueColumn}
     FROM partners p JOIN partner_tariff_terms t ON t.partner_id=p.id
     CROSS JOIN (VALUES('admin'),('partner')) AS a(recipient)
     WHERE p.is_active=true AND t.activated_at IS NOT NULL
       AND ($3::boolean OR t.trial_days>0)
       AND (t.${dueColumn} AT TIME ZONE 'Asia/Tashkent')::date
         =(now() AT TIME ZONE 'Asia/Tashkent')::date+$2::integer
     ON CONFLICT(partner_id,recipient_type,event_type,deadline_at) DO NOTHING`,[ev,days,type==='contract']);
    inserted+=q.rowCount??0;
   }
   const expired=await client.query(`INSERT INTO partner_term_notifications
    (partner_id,recipient_type,event_type,deadline_at)
    SELECT p.id,a.recipient,$1,t.${dueColumn}
    FROM partners p JOIN partner_tariff_terms t ON t.partner_id=p.id
    CROSS JOIN (VALUES('admin'),('partner')) AS a(recipient)
    WHERE p.is_active=true AND t.activated_at IS NOT NULL
      AND ($2::boolean OR t.trial_days>0)
      AND t.${dueColumn}<=now()
    ON CONFLICT(partner_id,recipient_type,event_type,deadline_at) DO NOTHING`,[type+'_expired',type==='contract']);
   inserted+=expired.rowCount??0;
  }
  await client.query('COMMIT');
  return inserted;
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error}
 finally{client.release()}
}
