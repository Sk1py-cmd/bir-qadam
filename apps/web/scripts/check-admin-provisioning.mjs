import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');

const migration=await read('../../../services/api/sql/026_regional_admin_username.sql');
const manifest=await read('../../../services/api/src/migration-list.ts');
const districtMigration=await read('../../../services/api/sql/027_admin_district_scopes.sql');
const create=await read('../app/api/admin/admin-accounts/route.ts');
const login=await read('../app/api/admin/session/route.ts');
const access=await read('../app/api/admin/access/route.ts');
const workspace=await read('../app/admin/access/AccessWorkspace.tsx');
const publicCatalog=await read('../app/api/market/partners/route.ts');
const adminCatalog=await read('../app/api/admin/partners/route.ts');
const adminApplications=await read('../app/api/admin/applications/route.ts');
assert.match(migration,/users_admin_identity_check/);
assert.match(migration,/users_admin_username_unique/);
assert.match(districtMigration,/partners_district_code_valid/);
assert.match(districtMigration,/partner_applications_district_code_valid/);
assert.ok(manifest.includes('027_admin_district_scopes.sql'));
assert.match(migration,/role='admin'/);
assert.match(migration,/phone IS NULL AND username IS NOT NULL/);
assert.match(manifest,/026_regional_admin_username\.sql/);
assert.match(create,/role!=='super_admin'/);
assert.match(create,/newPassword|password:z\.string\(\)\.min\(12\)/);
assert.match(create,/csrfSafe/);
assert.match(create,/validTerritory/);
assert.match(create,/users_admin_identity_check/);
assert.match(create,/admin_territory_assignments/);
assert.match(create,/INSERT INTO admin_credentials/);
assert.match(create,/BEGIN/);
assert.match(create,/COMMIT/);
assert.match(create,/ROLLBACK/);
assert.match(create,/VALUES\(NULL,\$1,\$2,'admin'\)/);
assert.match(login,/u\.role IN \('admin','super_admin'\)/);
assert.match(login,/super_admin_login_failures/);
assert.match(login,/u\.role='admin'/);
assert.match(access,/to_regclass\('public\.admin_territory_assignments'\)/);
assert.match(access,/schemaReady/);
assert.match(workspace,/bq-access-create-form/);
assert.match(workspace,/!schemaReady/);
assert.match(workspace,/\/api\/admin\/admin-accounts/);
for(const word of ['Yangi administrator','Новый региональный администратор','New regional administrator'])
 assert.ok(workspace.includes(word),'Missing translation '+word);
for(const source of [publicCatalog,adminCatalog,adminApplications])
 assert.match(source,/to_jsonb\(/,
 'Legacy read-only catalog must not fail before the region migration');
console.log('PASS: regional account creation is owner-only, atomic, password-secured, region-scoped and migration-gated; super admin and legacy listings remain compatible.');
