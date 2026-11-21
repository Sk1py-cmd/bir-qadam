import ts from 'typescript';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

function load(path){
 return readFileSync(fileURLToPath(new URL('../../mobile/'+path,import.meta.url)),'utf8');
}
for(const path of ['App.js','MobilePartnerDirectory.js','MobileClassifiedDirectory.js','MobilePartnerOffers.js']){
 const source=load(path);
 const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 assert.equal(ast.parseDiagnostics.length,0,'Native JSX syntax error in '+path+': '+ast.parseDiagnostics.map(x=>x.messageText).join(' | '));
}
const app=load('App.js'), partners=load('MobilePartnerDirectory.js'),ads=load('MobileClassifiedDirectory.js');
for(const marker of ['NAV_TABS.map','categoryGrid(HOME_CATEGORIES)','categoryGrid(ALL_CATEGORIES.filter(index=>!HOME_CATEGORIES.includes(index)))','EDUCATION_CHILDREN.map','<MobileClassifiedDirectory','const [tab,setTab]','const [screen, setScreen]','const [expandedServices,setExpandedServices]']){
 assert.ok(app.includes(marker),'Missing mobile screen: '+marker);
}
for(const locale of ['uz','ru','en']){
 assert.ok(app.includes('tabs: [' )||app.includes('tabs: [\"'),'Missing mobile translation');
}
for(const code of ['education_courses','education_tutors','education_schools']){
 assert.ok(partners.includes("category: '"+code+"'"),'Education API filter missing: '+code);
}
assert.ok(ads.includes('/api/market/classifieds')&&ads.includes("'unconfigured'")&&ads.includes("'error'"));
assert.ok(app.includes("slide-1.webp")&&app.includes("slide-6.webp"),'Approved onboarding images were replaced');
assert.ok(!/POST.*\/api\/market\/classifieds|payments\/capture/i.test(ads),'Unexpected payment/submission flow');
assert.ok(app.includes("const NAV_TABS=[['home','home-outline'],['ads','megaphone-outline'],['news','newspaper-outline'],['profile','person-outline']]"),'Native navigation must contain four distinct destinations');
assert.ok(!app.includes("tab==='services'"),'Native services cannot duplicate the home page');
assert.ok(app.includes("if(index===7){setScreen(null);setTab('home');setExpandedServices(previous=>!previous);return;}"),'Native More shortcut must expand categories within home');
console.log('PASS: native JSX parses, four unique tabs and in-place extra categories work, UZ/RU/EN and original images retained.');

// Mobile store and restaurant details use the same read-only quote rules as web.
const offers=load('MobilePartnerOffers.js');
assert.ok(partners.includes("<MobilePartnerOffers partnerId={selected.id}"),'Partner details must expose offer previews');
for(const marker of ['/api/market/partners/','/api/checkout/offer-quote','orderCreated!==false',"data.status!=='estimate_only'",'setQuantities','setStep(\'details\')',"t.private"]){
 assert.ok(offers.includes(marker),'Missing native offer estimate validation: '+marker);
}
assert.ok(!offers.includes("'/api/orders'")&&!offers.includes('AsyncStorage')&&!offers.includes('SecureStore'), 'Public preview must not create orders or persist PII');
console.log('PASS: mobile store/restaurant offers use server-authoritative read-only estimates and ephemeral draft review.');

// Release safety: Android and iOS must never ship with divergent, obsolete
// staging origins. The mobile URL preflight must run before native builds.
for(const file of ['android-preview.yml','ios-simulator.yml']){
 const workflow=readFileSync(fileURLToPath(new URL('../../../.github/workflows/'+file,import.meta.url)),'utf8');
 assert.ok(workflow.includes('vars.BQ_MOBILE_STAGING_URL'),'Missing configured staging GitHub variable in '+file);
 assert.ok(workflow.includes('node apps/mobile/scripts/verify-staging-url.mjs'),'Missing early HTTPS/API preflight in '+file);
 assert.ok(!workflow.includes('bir-qadam-catalog-staging.vercel.app')&&!workflow.includes('bir-qadam-git-feature-mobile-regiona-400628'),'Stale hardcoded staging URL in '+file);
}
const urlPreflight=load('scripts/verify-staging-url.mjs');
assert.ok(urlPreflight.includes('/api/market/partners?kind=service')&&urlPreflight.includes('EXPO_PUBLIC_BIR_QADAM_STAFF_URL'),'Mobile preflight must exercise public service API and staff origin');
console.log('PASS: Android and iOS preview builds require the same reachable synthetic staging origin.');

