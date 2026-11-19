import {getPool} from './db.js';

// Read-only check for a staging environment. Does not create tables,
// modify schema, expose credentials or change real customer records.
const required:Record<string,string[]>={
 users:['id','phone','role','username'],
 partners:['id','owner_id','kind','city','store_categories','service_category','region_code','district_code','is_active'],
 partner_offers:['id','partner_id','title','price_uzs','is_active'],
 partner_offer_media:['id','offer_id','position','content_type','body'],
 partner_admin_events:['partner_id','actor_id','action'],
 partner_applications:['id','contact_phone','status','region_code','district_code'],
 partner_application_media:['id','application_id','role','position'],
 classified_ads:['id','title','status','created_by','moderated_by'],
 admin_credentials:['user_id','password_hash'],
 admin_territory_assignments:['admin_id','region_code','district_code','can_manage_partners'],
 billing_tariffs:['service_code','fixed_price_uzs','percent_bps','enabled'],
 partner_portal_credentials:['user_id','password_hash'],
 partner_portal_sessions:['user_id','token_hash','expires_at','revoked_at'],
 partner_portal_invites:['partner_id','user_id','token_hash','expires_at','used_at'],
 partner_offer_owner_events:['offer_id','actor_id','action']
};
const db=getPool();
try{
 const result=await db.query<{table_name:string;column_name:string}>(`
  SELECT table_name,column_name FROM information_schema.columns
  WHERE table_schema=current_schema() AND table_name=ANY($1::text[])`,
  [Object.keys(required)]);
 const present=new Set(result.rows.map(r=>r.table_name+'.'+r.column_name));
 const missing=Object.entries(required).flatMap(([table,columns])=>
  columns.filter(column=>!present.has(table+'.'+column)).map(column=>table+'.'+column));
 if(missing.length){
  console.error('BIR QADAM database schema is incomplete. Missing:');
  missing.forEach(m=>console.error(' - '+m));
  process.exitCode=1;
 }else{
  console.log('BIR QADAM database schema check passed: '+Object.keys(required).length+' required tables.');
 }
}catch(error){
 console.error('Cannot verify schema; check private database connection and migration status.');
 process.exitCode=1;
}finally{
 await db.end();
}
