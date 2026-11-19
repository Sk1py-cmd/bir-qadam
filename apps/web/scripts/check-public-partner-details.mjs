import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const get=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const [api,profile,css]=await Promise.all([
 get('app/api/market/partners/[id]/route.ts'),
 get('app/market/partners/PublicPartnerDetail.tsx'),
 get('app/market/market-public.css')
]);
for(const entry of ['workingHours','websiteUrl','telegramUrl','districtCode'])
 assert.ok(api.includes('"'+entry+'"'),'Approved-only public API omits '+entry);
assert.ok(api.includes('p.landmark'),'Approved-only public API omits landmark');
assert.ok(api.includes('p.is_active=true'),'No inactive partners may be exposed');
assert.ok(!api.includes('contact_name'),'Internal business contact name must remain private');
assert.ok(profile.includes('record.workingHours||t(\'hoursUnknown\')'),'Only fall back when hours not given');
for(const field of ['district','record.landmark','website','telegram','record.address'])
 assert.ok(profile.includes(field),'Public profile omits '+field);
for(const guard of ['rel="noopener noreferrer"','target="_blank"','/^https:','verifiedDistrict?.region===record?.regionCode'])
 assert.ok(profile.includes(guard),'Link or district safety contract missing: '+guard);
assert.ok(css.includes('.bq-public-partner-details'),'Public details layout missing');
console.log('PASS: approved partner public details, actual hours, maps and external link guards.');
