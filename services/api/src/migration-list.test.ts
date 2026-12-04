import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {migrations,legacyDraftMigrations} from './migration-list.js';
import {resolvedDatabaseUrl} from './db.js';
const before=(first:string,last:string)=>{
 const a=migrations.indexOf(first as typeof migrations[number]),b=migrations.indexOf(last as typeof migrations[number]);
 assert.ok(a>=0&&b>=0&&a<b,`${first} must precede ${last}`);
};
test('canonical list: all files exist, no duplicate, actual runner imports it',async()=>{
 assert.equal(migrations.length,35);
 assert.equal(new Set(migrations).size,migrations.length);
 for(const filename of migrations){
  assert.match(filename,/^\d{3}_[a-z_]+\.sql$/);
  const sql=await readFile(new URL('../sql/'+filename,import.meta.url),'utf8');
  assert.ok(sql.trim().length>100,`Empty: ${filename}`);
 }
 const actual=await readFile(new URL('migrate.ts',import.meta.url),'utf8');
 assert.match(actual,/import\s*\{migrations\}\s*from\s*['\"]\.\/migration-list\.js['\"]/);
 assert.ok(!/const migrations\s*=/.test(actual),'A second migration list would allow silent drift');
});
test('legacy partner and billing experiments stay excluded',()=>{
 assert.equal(legacyDraftMigrations.length,3);
 for(const name of legacyDraftMigrations)assert.ok(!migrations.includes(name as typeof migrations[number]),name+' unexpectedly active');
});
test('canonical SQL dependencies are in correct order',()=>{
 for(const [a,b] of [
  ['008_super_admin_username.sql','009_marketplace_admin.sql'],
  ['009_marketplace_admin.sql','010_partner_profiles_offers.sql'],
  ['010_partner_profiles_offers.sql','011_partner_applications.sql'],
  ['011_partner_applications.sql','013_partner_media.sql'],
  ['013_partner_media.sql','016_partner_region_code.sql'],
  ['016_partner_region_code.sql','017_admin_territory_assignments.sql'],
  ['017_admin_territory_assignments.sql','018_customer_checkout_foundation.sql'],
  ['018_customer_checkout_foundation.sql','019_partner_portal_sessions.sql'],
  ['019_partner_portal_sessions.sql','020_partner_application_region.sql'],
  ['020_partner_application_region.sql','021_city_rides.sql'],
  ['021_city_rides.sql','022_courier_delivery_foundation.sql'],
  ['022_courier_delivery_foundation.sql','023_customer_classifieds_foundation.sql'],
  ['023_customer_classifieds_foundation.sql','024_classified_ad_photos.sql'],
  ['024_classified_ad_photos.sql','025_classified_ten_photos.sql'],
  ['025_classified_ten_photos.sql','026_regional_admin_username.sql'],
  ['026_regional_admin_username.sql','027_admin_district_scopes.sql'],
  ['027_admin_district_scopes.sql','028_admin_territory_revocation_audit.sql'],
  ['028_admin_territory_revocation_audit.sql','029_partner_profile_details.sql'],
  ['029_partner_profile_details.sql','030_driver_vehicle_media.sql'],
  ['030_driver_vehicle_media.sql','031_phone_otp_rate_limits.sql'],
  ['031_phone_otp_rate_limits.sql','032_telegram_oidc_login.sql'],
  ['032_telegram_oidc_login.sql','034_partner_tariff_terms_preview.sql'],
  ['034_partner_tariff_terms_preview.sql','035_partner_tariff_consent_preview.sql'],
  ['035_partner_tariff_consent_preview.sql','036_partner_renewals_preview.sql'],
  ['036_partner_renewals_preview.sql','037_partner_term_notifications_preview.sql']
 ])before(a,b);
});
test('region and verified-session schema stays deny-by-default',async()=>{
 const read=(name:string)=>readFile(new URL('../sql/'+name,import.meta.url),'utf8');
 assert.match(await read('016_partner_region_code.sql'),/ADD COLUMN IF NOT EXISTS region_code/);
 assert.match(await read('017_admin_territory_assignments.sql'),/DEFAULT false/);
 assert.match(await read('018_customer_checkout_foundation.sql'),/CREATE TABLE IF NOT EXISTS customer_sessions/);
 assert.match(await read('019_partner_portal_sessions.sql'),/CREATE TABLE IF NOT EXISTS partner_sessions/);
 assert.match(await read('022_courier_delivery_foundation.sql'),/CREATE TABLE IF NOT EXISTS courier_sessions/);
 assert.match(await read('026_regional_admin_username.sql'),/users_admin_identity_check/);
 assert.match(await read('027_admin_district_scopes.sql'),/partner_applications_district_code_valid/);
 assert.match(await read('028_admin_territory_revocation_audit.sql'),/ADD COLUMN IF NOT EXISTS revoked_by/);
 assert.match(await read('029_partner_profile_details.sql'),/partners_contact_details_valid/);
 assert.match(await read('030_driver_vehicle_media.sql'),/CREATE TABLE IF NOT EXISTS driver_vehicle_media/);
 assert.match(await read('031_phone_otp_rate_limits.sql'),/CREATE TABLE IF NOT EXISTS phone_otp_attempts/);
 assert.match(await read('032_telegram_oidc_login.sql'),/telegram_oidc/);
});

test('migrations and web admin target the same named database without leaking credentials',()=>{
 const originalUrl=process.env.DATABASE_URL;
 const originalName=process.env.BQ_DATABASE_NAME;
 try {
  process.env.DATABASE_URL='postgresql://user:private-secret@db.example.test:5432/neondb?sslmode=require';
  process.env.BQ_DATABASE_NAME='birqadam';
  const target=new URL(resolvedDatabaseUrl());
  assert.equal(target.pathname,'/birqadam');
  assert.equal(target.host,'db.example.test:5432');
  assert.equal(target.searchParams.get('sslmode'),'require');
  process.env.BQ_DATABASE_NAME='invalid/name';
  assert.throws(()=>resolvedDatabaseUrl(),/Invalid BQ_DATABASE_NAME/);
  delete process.env.BQ_DATABASE_NAME;
  assert.equal(new URL(resolvedDatabaseUrl()).pathname,'/neondb');
 } finally {
  if(originalUrl===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=originalUrl;
  if(originalName===undefined)delete process.env.BQ_DATABASE_NAME;else process.env.BQ_DATABASE_NAME=originalName;
 }
});
