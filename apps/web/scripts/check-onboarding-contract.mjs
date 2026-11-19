import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../../..',import.meta.url));
const read=relative=>readFile(path.join(root,relative),'utf8');
const [mobile,intro,web,webAssets,nativeAssets]=await Promise.all([
 read('apps/mobile/App.js'),
 read('apps/mobile/FirstVisitIntro.js'),
 read('apps/web/app/admin/FirstVisitSlides.tsx'),
 read('apps/web/app/admin/onboarding-photos.ts'),
 read('apps/mobile/OnboardingPhotos.js')
]);
assert.match(mobile,/const SLIDE_COUNT\s*=\s*4\s*;/,'Mobile must stop at four client slides.');
assert.match(intro,/const TOTAL\s*=\s*4\s*;/,'Native onboarding must contain four client slides.');
const roleSlice=(source,start,end)=>source.split(start)[1]?.split(end)[0]||'';
for(const [role,prefix,next,expected] of [
 ['client',' client:[','\n admin:[',4],
 ['admin',' admin:[','\n super_admin:[',3],
 ['super_admin',' super_admin:[','\n};',3]
]){
 const section=roleSlice(web,prefix,next);
 const count=(section.match(/\{icon:/g)||[]).length;
 assert.equal(count,expected,`Expected ${expected} web onboarding steps for ${role}, got ${count}`);
}
assert.equal((nativeAssets.match(/require\('\.\/assets\/onboarding\/client-\d\d\.jpg'\)/g)||[]).length,4,'Expo must bundle exactly four approved customer pictures.');
for(const [role,count] of [['client',4],['admin',3],['super',3]]){
 for(let i=1;i<=count;i++){
  const asset=`${role}-${String(i).padStart(2,'0')}.jpg`;
  for(const folder of ['apps/web/public/onboarding','apps/mobile/assets/onboarding']){
   const filename=path.join(root,folder,asset);
   const s=await stat(filename);
   assert.ok(s.size>10000,`Image too small or missing: ${filename}`);
  }
  assert.ok(webAssets.includes(`/onboarding/${asset}`),`Web background missing: ${asset}`);
 }
}
assert.ok(mobile.includes('bq.mobile.introDone.v4'),'The four-screen intro version must be a fresh first-visit flag.');
console.log('PASS: BIR QADAM first visit has 4 customer + 3 regional + 3 central screens, all 20 image copies.');
