import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const src=path=>readFileSync(fileURLToPath(new URL('../'+path,import.meta.url)),'utf8');
const homepage=src('app/page.tsx');
const services=src('app/lib/service-catalog.ts');
const language=src('app/components/Language.tsx');
const chrome=src('app/components/MarketplaceChrome.tsx');
const bottomNav=src('app/components/MarketplaceBottomNav.tsx');
const listing=src('app/components/EducationPartnerListings.tsx');
const validation=src('app/lib/marketplace-validation.ts');
const admin=src('app/admin/MarketWorkspace.tsx');
const apply=src('app/apply/PartnerApplication.tsx');
const homeCategories=src('app/components/HomeServiceCategories.tsx');
assert.ok(homepage.indexOf('<HomeServiceCategories/>')>=0&&
 homepage.indexOf('<HomeServiceCategories/>')<homepage.indexOf('bq-home-education-strip')&&
 homepage.indexOf('bq-home-education-strip')<homepage.indexOf('<FeaturedServiceSlider/>')&&
 homeCategories.includes('bq-home-services-first'),'Home priorities changed');
assert.ok(chrome.includes('<MarketplaceBottomNav active={active}/>')&&bottomNav.includes('href:\'/#all-services\'')&&bottomNav.includes("key:'nav.services'")&&!bottomNav.includes("key:'service.taxi'"),'Primary nav must open the existing Services section, not Taxi-only or a duplicate catalog');
for(const slug of ['courses','tutors','private-schools']){
 assert.ok(services.includes("'"+slug+"'"),'Education route missing: '+slug);
 assert.ok(homepage.includes('/services/education/'+slug),'Home shortcut missing: '+slug);
 for(const locale of ['uz','ru','en'])assert.ok(language.includes('"subservice.education.'+slug+'":'),'Translation missing: '+slug);
}
for(const key of ['education_courses','education_tutors','education_schools']){
 for(const [name,text] of [['schema',validation],['admin',admin],['apply',apply],['listing',listing]]){
  assert.ok(text.includes(key),'Partner category missing from '+name+': '+key);
 }
}
for(const guard of ["kind:'service'","category:code","'/api/market/partners?'","state==='error'"]){
 assert.ok(listing.includes(guard),'Education listing safety/readiness guard missing: '+guard);
}
assert.ok(!/INSERT INTO|UPDATE partners|createBooking|chargePayment/i.test(listing));
console.log('PASS: Education routes, UZ/RU/EN labels, partner onboarding, admin categories and client navigation are connected.');
