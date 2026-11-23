import {getPool} from './db.js';

// Read-only check against the current canonical admin and partner schema (through 030).
// Legacy invitation/billing draft tables are intentionally not required;
// those experiments are not part of the automatic canonical migrations.
// Does not create tables, modify schema, or expose credentials.
const required:Record<string,string[]>={
 users:['id','phone','role','username'],
 partners:['id','owner_id','kind','city','store_categories','service_category','region_code','district_code','contact_name','working_hours','landmark','website_url','telegram_url','is_active'],
 partner_offers:['id','partner_id','title','price_uzs','is_active'],
 partner_offer_media:['id','offer_id','position','content_type','body'],
 partner_admin_events:['partner_id','actor_id','action'],
 partner_applications:['id','contact_phone','status','region_code','district_code'],
 partner_application_media:['id','application_id','role','position'],
 classified_ads:['id','title','status','created_by','moderated_by'],
 classified_ad_media:['ad_id','position','content_type','body'],
 admin_credentials:['user_id','password_hash'],
 driver_vehicle_media:['driver_id','content_type','body','updated_at'],
 admin_territory_assignments:['admin_id','region_code','district_code','can_manage_partners','revoked_by'],
 auth_identities:['user_id','provider','provider_subject','verified_at'],
 customer_sessions:['customer_id','token_hash','phone_verified_at','expires_at','revoked_at'],
 partner_sessions:['owner_id','token_hash','phone_verified_at','expires_at','revoked_at'],
 courier_accounts:['courier_id','region_code','approved_at','suspended_at'],
 courier_sessions:['courier_id','token_hash','phone_verified_at','expires_at','revoked_at'],
 delivery_assignments:['courier_id','order_id','picked_up_at'],
 city_rides:['id','customer_id','region_code','status'],
 orders:['id','customer_id','partner_id','client_request_id','request_payload_hash'],
 order_items:['order_id','offer_id','product_id']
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
