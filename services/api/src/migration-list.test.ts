import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {migrations} from './migration-list.js';

function before(earlier:string,later:string){
 const i=migrations.indexOf(earlier as typeof migrations[number]);
 const j=migrations.indexOf(later as typeof migrations[number]);
 assert.ok(i>=0&&j>=0, `Missing migration: ${earlier} or ${later}`);
 assert.ok(i<j,`${earlier} must precede ${later}`);
}

test('all migrations exist and names are unique',async()=>{
 assert.equal(new Set(migrations).size,migrations.length);
 for(const filename of migrations){
  assert.match(filename,/^\d{3}_[a-z_]+\.sql$/);
  const sql=await readFile(new URL('../sql/'+filename,import.meta.url),'utf8');
  assert.ok(sql.trim().length>100,`Empty migration: ${filename}`);
 }
});

test('marketplace and application schema exists before regional grants',()=>{
 before('001_initial.sql','009_regional_admin_billing.sql');
 before('010_partner_profiles_offers.sql','009_regional_admin_billing.sql');
 before('011_partner_applications.sql','009_regional_admin_billing.sql');
 before('013_partner_media.sql','009_regional_admin_billing.sql');
 before('015_marketplace_admin_schema.sql','009_regional_admin_billing.sql');
});

test('portal schema exists after partner offer and regional schema',()=>{
 before('010_partner_profiles_offers.sql','010_partner_portal.sql');
 before('011_partner_applications.sql','010_partner_portal.sql');
 before('013_partner_media.sql','010_partner_portal.sql');
 before('009_regional_admin_billing.sql','010_partner_portal.sql');
});

test('region migration adds partner and application scope columns',async()=>{
 const sql=await readFile(new URL('../sql/009_regional_admin_billing.sql',import.meta.url),'utf8');
 for(const required of ['ALTER TABLE partners ADD COLUMN IF NOT EXISTS region_code',
   'ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code',
   'CREATE TABLE IF NOT EXISTS admin_territory_assignments']){
  assert.ok(sql.includes(required),`Missing: ${required}`);
 }
});

test('portal auth schema references partner offers from prerequisite migration',async()=>{
 const offers=await readFile(new URL('../sql/010_partner_profiles_offers.sql',import.meta.url),'utf8');
 const portal=await readFile(new URL('../sql/010_partner_portal.sql',import.meta.url),'utf8');
 assert.match(offers,/CREATE TABLE IF NOT EXISTS partner_offers/);
 assert.match(portal,/REFERENCES partner_offers\(id\)/);
});

test('required web admin schema is present before portal migration',async()=>{
 before('015_marketplace_admin_schema.sql','010_partner_portal.sql');
 const sql=await readFile(new URL('../sql/015_marketplace_admin_schema.sql',import.meta.url),'utf8');
 for(const required of [
  'ALTER TABLE partners ADD COLUMN IF NOT EXISTS service_category',
  'CREATE TABLE IF NOT EXISTS partner_admin_events',
  'CREATE TABLE IF NOT EXISTS classified_ads',
  'CREATE TABLE IF NOT EXISTS classified_admin_events'
 ]){
  assert.ok(sql.includes(required),`Missing: ${required}`);
 }
});
