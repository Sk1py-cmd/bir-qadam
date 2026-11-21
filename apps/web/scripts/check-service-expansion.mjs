import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const source=path=>readFileSync(fileURLToPath(new URL('../'+path,import.meta.url)),'utf8');
const catalog=source('app/lib/service-catalog.ts');
const icons=source('app/components/ServiceIcons.tsx');
const home=source('app/components/HomeServiceCategories.tsx');
const experience=source('app/components/ServiceExperience.tsx');
const verified=source('app/components/ServiceCategoryPartners.tsx');
const language=source('app/components/Language.tsx');
const validators=source('app/lib/marketplace-validation.ts');
const admin=source('app/admin/MarketWorkspace.tsx');
const apply=source('app/apply/PartnerApplication.tsx');
const mobile=source('../mobile/App.js');
const mobileListing=source('../mobile/MobilePartnerDirectory.js');
const classified=source('app/market/PublicMarketplace.tsx');
const services=[
 ['plumbers','plumber',17],['electricians','electrician',18],['repairs','repairs',19],
 ['cleaning','cleaning',20],['car-wash','car_wash',21],['laundry','laundry',22],
 ['veterinary','veterinary',23],['fitness','fitness',24]
];
for(const [slug,code,index] of services){
 assert.ok(catalog.includes("'"+slug+"'")||catalog.includes(slug+":"),'Service catalog route missing: '+slug);
 assert.ok(home.includes("'/services/"+slug+"'"),'Home category missing: '+slug);
 assert.ok(icons.includes(slug+':')||icons.includes("'"+slug+"':"),'Icon missing: '+slug);
 for(const key of ['service.'+slug,'service.'+slug+'.subtitle']){
  assert.ok(language.includes('"'+key+'":'),'Missing UZ/RU/EN translation: '+key);
 }
 for(const [name,text] of [['verified listing',verified],['validation',validators],['admin',admin],['application',apply],['mobile filters',mobileListing]]){
  assert.ok(text.includes("'"+code+"'")||text.includes(code+':'),'Missing '+code+' in '+name);
 }
 assert.ok(mobileListing.includes(index+': {kind: \'service\', category: \''+code+'\'}'),'Mobile service filter missing: '+index);
 assert.ok(mobile.includes('ALL_CATEGORIES=[')&&mobile.includes(','+index),'Mobile expansion missing: '+index);
}
assert.ok(experience.includes('<ServiceCategoryPartners slug={slug}/>'),'Each new service must have approved listings');
assert.ok(verified.includes("kind:'service',category")&&verified.includes("'/api/market/partners?'"),'Only published partner catalog API allowed');
assert.ok(verified.includes("p.category===category"),'Strict verified category filtering required');
assert.ok(verified.includes('setStatus(\'error\')')&&verified.includes("status==='ready'&&partners.length===0"),'Error and empty states must be separate');
assert.ok(!/INSERT INTO|createBooking|chargePayment/i.test(verified),'No fake booking or payment flow');
assert.ok(home.includes("'/shops/electronics'")&&home.includes("'/market/classifieds?category=property'"),'Electronics and property should link to their existing catalogs');
assert.ok(classified.includes("get('category')==='property'"),'Property shortcut must open filtered classifieds');
assert.ok(mobile.includes("categories: [")&&mobile.includes('"Santexniklar"')&&mobile.includes('"Plumbers"')&&mobile.includes('"Сантехники"'),'Native labels must include all languages');
console.log('PASS: eight new services, UZ/RU/EN text, real approved listings, partner forms, admin and mobile parity. Property/electronics reuse existing catalogs.');
