import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=(process.env.BQ_TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const page=await fetch(base+'/partner/login',{redirect:'manual'});
assert.equal(page.status,200,'Partner login must render HTTP 200');
const html=await page.text();
for(const section of ['bq-partner-photo','bq-photo-shell','bq-photo-auth','bq-photo-story','bq-photo-dots','bq-photo-form','bq-partner-phone','bq-partner-password']){
 assert.ok(html.includes(section),'Missing photo-login element: '+section);
}
assert.ok(html.includes('BIR QADAM'),'Brand must be present');
assert.ok(!html.includes('bq-entry-home'),'No redundant home text link');

const source=await readFile(new URL('../app/partner/login/page.tsx',import.meta.url),'utf8');
assert.ok(source.includes("import './partner-photo.css'"),'Partner must import photo-slider CSS');
assert.ok(source.includes('/brand/bir-qadam-horizontal.svg'),'Use the real light-background logo');
assert.ok(source.includes("'/api/partner/'"),'Authentication and activation APIs must be preserved');
assert.ok(source.includes('window.setTimeout'),'Photo slider auto-advance must exist');
assert.ok(source.includes('onPointerDown')&&source.includes('onKeyDown'),'Swipe and keyboard support required');
assert.ok(source.includes('prefers-reduced-motion'),'Respect reduced-motion preference');
assert.ok(source.includes("'/figma/osh.png'")&&source.includes("'/figma/car.png'"),'Include restaurant and transport imagery');
assert.ok(source.includes('images.unsplash.com')&&source.includes('/figma/osh.png'),'Show photos rather than flat graphic cards');
const photoStories=source.match(/image:(?:'[^']+'|\\"[^\\"]+\\")/g)||[];
assert.ok(photoStories.length>=8,'Show at least eight photo slider stories');
assert.ok(source.includes('photo-1580489944761-15a19d654956'),'Young entrepreneur portrait should replace the prior woman photo');
assert.ok(source.includes('go\u2018')||source.includes('Xizmatlaringizni chiroyli'),'New multilingual business slides should remain present');
assert.ok(!source.includes('bq-entry-story-pagination'),'Old numbered progress bars must not return');
assert.ok(!source.includes('PARTNER / 2026'),'Unwanted year tag must not return');

const css=await readFile(new URL('../app/partner/login/partner-photo.css',import.meta.url),'utf8');
for(const selector of ['.bq-photo-shell','.bq-photo-auth','.bq-photo-story','.bq-photo-visual','.bq-photo-content','.bq-photo-form','.bq-photo-dots']){
 assert.ok(css.includes(selector),'Photo-login CSS missing selector: '+selector);
}
assert.ok(css.includes('@media(max-width:780px)'),'Mobile responsive layout missing');
assert.ok(css.includes('prefers-reduced-motion'),'CSS motion preference missing');
const shared=await readFile(new URL('../app/components/bq-design-system.css',import.meta.url),'utf8');
for(const token of ['--bq-paper:#ffffff','--bq-ink:#100f14','--bq-surface:#f5f4f0','--bq-lime:#c8f31d']){
 assert.ok(shared.includes(token),'Brand token missing: '+token);
}
const layout=await readFile(new URL('../app/layout.tsx',import.meta.url),'utf8');
assert.ok(layout.includes("import './components/bq-design-system.css'"),'Design tokens must be loaded globally');
const preferences=await readFile(new URL('../app/components/PartnerPreferences.tsx',import.meta.url),'utf8');
const dashboard=await readFile(new URL('../app/partner/PartnerWorkspace.tsx',import.meta.url),'utf8');
const cssPreferences=await readFile(new URL('../app/components/partner-preferences.css',import.meta.url),'utf8');
assert.ok(source.includes('<PartnerPreferences/>'),'Sign-in must expose common appearance control');
assert.ok(dashboard.includes('<PartnerPreferences/>'),'Owner dashboard must expose the exact same control');
assert.ok(preferences.includes('useAppearance')&&preferences.includes('useLanguage'),'Use persisted site providers, not duplicated state');
assert.ok(preferences.includes('setLocale')&&preferences.includes('setMode')&&preferences.includes('setPalette'),'All preference controls must work');
assert.ok(preferences.includes('setCustomEnabled(false)'),'A palette choice must disable stale custom accent override');
assert.ok(cssPreferences.includes('[data-mode=dark] .bq-partner-photo')&&cssPreferences.includes('[data-mode=dark] .bq-portal'),'Both screens must support dark mode');
console.log('PASS: eight photo-led slides, shared UZ/RU/EN controls, persisted mode/color and compact mobile UI.');
