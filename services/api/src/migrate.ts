import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getPool } from './db.js';
const migrations=['001_initial.sql','002_auth_and_order_events.sql','003_regions_commissions.sql','004_partner_store_categories.sql','005_partner_flowers.sql','006_admin_drivers.sql','007_admin_auth.sql','008_super_admin_username.sql',
 '009_marketplace_admin.sql','010_partner_profiles_offers.sql','011_partner_applications.sql',
 '012_partner_application_photos.sql','013_partner_media.sql','014_admin_password_security.sql',
 '016_partner_region_code.sql','017_admin_territory_assignments.sql','018_customer_checkout_foundation.sql','019_partner_portal_sessions.sql','020_partner_application_region.sql','021_city_rides.sql','022_courier_delivery_foundation.sql','023_customer_classifieds_foundation.sql','024_classified_ad_photos.sql','025_classified_ten_photos.sql'];
const pool=getPool();
try {
 await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
 for(const name of migrations){
  const client=await pool.connect();
  try {
   await client.query('BEGIN');
   const existing=await client.query('SELECT 1 FROM schema_migrations WHERE name=$1',[name]);
   if(existing.rowCount===0){
    const sql=await readFile(fileURLToPath(new URL('../sql/'+name,import.meta.url)),'utf8');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations(name) VALUES($1)',[name]);
    console.log('Applied',name);
   }
   await client.query('COMMIT');
  }catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
 }
}finally{await pool.end();}
