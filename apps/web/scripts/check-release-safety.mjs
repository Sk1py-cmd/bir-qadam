import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../..',import.meta.url));
const read=relative=>readFile(path.join(root,relative),'utf8');
const oldRoutes=[
  "apps/web/app/api/admin/partners/[id]/invite/route.ts",
  "apps/web/app/api/partner/activate/route.ts",
  "apps/web/app/api/partner/companies/[id]/offers/[offerId]/media/[mediaId]/route.ts",
  "apps/web/app/api/partner/companies/[id]/offers/[offerId]/media/route.ts",
  "apps/web/app/api/partner/companies/[id]/offers/[offerId]/route.ts",
  "apps/web/app/api/partner/companies/[id]/offers/route.ts",
  "apps/web/app/api/partner/companies/route.ts",
  "apps/web/app/api/partner/session/route.ts"
];
const helper=await read('apps/web/app/lib/partner-portal.ts');
assert.match(helper,/function legacyPartnerPortalEnabled\\(\\):boolean\\{return false;\\}/,
 'Incompatible legacy sessions must not be reenabled via a flag');
for(const route of oldRoutes){
 const src=await read(route);
 const endpoints=(src.match(/export async function (?:GET|POST|PUT|PATCH|DELETE)\\(/g)||[]).length;
 const guards=(src.match(/if\\(!legacyPartnerPortalEnabled\\(\\)\\)/g)||[]).length;
 assert.ok(endpoints>0,route+' has no exported handlers');
 assert.equal(guards,endpoints,route+' contains an unguarded legacy handler');
 assert.match(src,/legacy_partner_flow_disabled/);
}
const live=await read('apps/web/app/lib/partner-auth.ts');
assert.match(live,/partner_sessions/);
assert.match(live,/auth_identities/);
assert.match(live,/phone_otp/);
const offers=await read('apps/web/app/api/partner/stores/[id]/offers/route.ts');
assert.match(offers,/VALUES\\(\\$1,\\$2,\\$3,false\\) RETURNING id/,
 'New products must remain unpublished pending explicit admin approval');
assert.match(offers,/price_uzs=\\$3,is_active=false/,
 'A price change must hide the offer until reapproval');
const orders=await read('apps/web/app/api/orders/route.ts');
const workspace=await read('apps/web/app/api/partner/workspace/route.ts');
const courier=await read('apps/web/app/api/courier/orders/[id]/pickup/route.ts');
assert.match(orders,/BQ_CUSTOMER_ORDERING_ENABLED/);
assert.match(workspace,/BQ_PARTNER_PORTAL_ENABLED/);
assert.match(courier,/BQ_DELIVERY_ENABLED/);
const migrate=await read('services/api/src/migrate.ts');
assert.match(migrate,/import \\{migrations\\} from '\\.\\/migration-list\\.js'/);
assert.ok(!migrate.includes('const migrations='),'No duplicate migration manifests');
console.log('PASS: 11 legacy partner handlers fail closed, partner offers require moderation, and ordering/delivery flags remain explicit.');
