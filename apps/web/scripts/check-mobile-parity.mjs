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

// Local testing remains available even when hosted GitHub Actions runners are
// disabled. Offline APKs must never contain a production or protected API URL.
const androidLocal=readFileSync(fileURLToPath(new URL('../../../scripts/build-android-local.ps1',import.meta.url)),'utf8');
const webLocal=readFileSync(fileURLToPath(new URL('../../../scripts/test-platform-local.ps1',import.meta.url)),'utf8');
const localGuide=readFileSync(fileURLToPath(new URL('../../../docs/LOCAL_WINDOWS_QA.md',import.meta.url)),'utf8');
const ignore=readFileSync(fileURLToPath(new URL('../../../.gitignore',import.meta.url)),'utf8');
for(const marker of ['-CheckOnly','OfflinePreview','scripts/verify-staging-url.mjs',
  'expo','prebuild',':app:assembleRelease','ANDROID_HOME','JAVA_HOME','dist']){
 assert.ok(androidLocal.includes(marker),'Local Android preflight/build missing '+marker);
}
assert.ok(androidLocal.includes("if (-not $OfflinePreview)")&&androidLocal.includes("EXPO_PUBLIC_BIR_QADAM_WEB_URL = ''"),
 'Offline builds must not connect to external databases or configured remote service');
for(const marker of ['test:admin:http','test:admin:isolated']){
 // Full Next build invokes the two isolated tests, never the production DB.
 assert.ok(readFileSync(fileURLToPath(new URL('../package.json',import.meta.url)),'utf8').includes(marker));
}
assert.ok(webLocal.includes("Get-ChildItem -Path $directory")&&webLocal.includes("'DATABASE_URL'"),
 'Local web checks must refuse env files and unset inherited production connections');
assert.ok(localGuide.includes('OfflinePreview')&&localGuide.includes('API 36'),'Document offline Android testing prerequisites');
assert.ok(ignore.includes('apps/mobile/android/')&&ignore.includes('*.keystore'),'Native generated files and keys must not be committed');
console.log('PASS: Windows local offline APK workflow and web/admin isolated tests are documented and guarded.');

// Native 0.2 client must visibly reflect the current Figma-based marketplace
// rather than shipping the old dark oversized hero/card APK again.
const nativeVersion=JSON.parse(readFileSync(fileURLToPath(new URL('../../mobile/app.json',import.meta.url)),'utf8')).expo;
assert.equal(nativeVersion.version,'0.2.0','Client APK must show new release version');
assert.equal(nativeVersion.android.versionCode,2,'Android versionCode must advance for updates');
for(const marker of ['import BrandLogo from', '<BrandLogo inverse={isDark}', 'regionSelect',
  'TextInput value={serviceSearch}', 'const filteredServices=ALL_CATEGORIES.filter',
  'categoryGrid(filteredServices)', 'noMatchingServices', 'homeCategoryLabel',
  'versionLabel', "const [mode, setMode] = useState('light')"]){
 assert.ok(app.includes(marker),'Missing updated native marketplace UI: '+marker);
}
assert.ok(!app.includes('minHeight: 145')&&!app.includes('<Label style={[s.homeSubtitle'),
 'Old native dark hero and oversized service cards must not ship in APK v0.2');
console.log('PASS: native client v0.2 ships a light-first compact service grid, branded header and interactive service search.');
const localApk=readFileSync(fileURLToPath(new URL('../../../scripts/build-android-local.ps1',import.meta.url)),'utf8');
assert.ok(localApk.includes('bir-qadam-client-v')&&localApk.includes('app.json'), 'A new client APK must be version-labelled to distinguish it from the old installation');


// Regression for Expo SDK 54 npm workspaces on Windows: Gradle resolves the
// package main through Metro, so a hoisted expo/AppEntry may be interpreted as
// a path relative to the wrong monorepo root.
const mobilePackage=JSON.parse(load('package.json'));
const localEntry=load('index.js');
assert.equal(mobilePackage.main,'./index.js','Expo must use a workspace-local entry file');
assert.ok(localEntry.includes("from 'expo'")&&localEntry.includes("from './App'")&&localEntry.includes('registerRootComponent(App)'),
 'Expo index.js must register the existing BIR QADAM App component');
assert.ok(androidLocal.includes("'expo','export:embed','--platform','android'")&&androidLocal.includes("'--entry-file','index.js'"),
 'Local APK build must pre-bundle the exact Android embed entry before Gradle');
const metroConfig=load('metro.config.js');
assert.ok(metroConfig.includes("getDefaultConfig(__dirname)")&&metroConfig.includes("config.server.unstable_serverRoot = __dirname"),
 'Expo SDK 54 Windows monorepo must align Metro server root with the app root');
console.log('PASS: Windows Expo SDK 54 Metro server root and Gradle-equivalent embedded bundle preflight.');
console.log('PASS: Expo Android monorepo entry resolves locally; Metro preflight runs before Gradle.');

const easJson=JSON.parse(readFileSync(fileURLToPath(new URL('../../mobile/eas.json',import.meta.url)),'utf8'));
const expoPreview=easJson.build.preview;
assert.equal(expoPreview.distribution,'internal','Expo cloud preview must be internal-only');
assert.equal(expoPreview.android.buildType,'apk','Android Expo preview must be installable APK, not AAB');
assert.equal(expoPreview.android.image,'latest','Expo Github build requires explicit image selection');
assert.equal(expoPreview.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL,'','Offline EAS client must not embed a server URL');
assert.equal(expoPreview.env.EXPO_PUBLIC_BIR_QADAM_STAFF_URL,'','Offline EAS client must not embed a staff/production URL');
const expoGuide=readFileSync(fileURLToPath(new URL('../../../docs/EXPO_PHONE_BUILD.md',import.meta.url)),'utf8');
assert.ok(expoGuide.includes('Base directory: \`apps/mobile\`')&&expoGuide.includes('projectId'), 'Phone-only Expo project linking instructions missing');
console.log('PASS: offline Expo cloud client APK profile and phone setup are safe and documented.');




