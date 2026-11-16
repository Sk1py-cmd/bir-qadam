import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=(process.env.BQ_TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const page=await fetch(base+'/partner/login',{redirect:'manual'});
assert.equal(page.status,200,'Partner entry page should respond 200');
const html=await page.text();
for(const required of ['bq-one','bq-one-header','bq-one-story','bq-one-dock','bq-one-form','bq-partner-phone','bq-partner-password']){
 assert.ok(html.includes(required),'Partner login missing key element: '+required);
}
assert.ok(html.includes('BIR QADAM'),'Brand must be present');

const source=await readFile(new URL('../app/partner/login/page.tsx',import.meta.url),'utf8');
assert.ok(source.includes("import './partner-one.css'"),'New standalone stylesheet must be imported');
assert.ok(!source.includes('admin-login.css'),'Do not reuse the administrator visual layout');
assert.ok(!source.includes('bq-entry-panel'),'Do not reintroduce the old split-card login');
assert.ok(source.includes('window.setTimeout'),'Automatic slide advance must be implemented');
assert.ok(source.includes('onPointerDown')&&source.includes('onKeyDown'),'Swipe and keyboard slide navigation must remain');
assert.ok(source.includes('prefers-reduced-motion'),'Motion preferences must be respected');
assert.ok(source.includes("'/api/partner/'"),'Original auth and activation API must be retained');
assert.ok(source.includes('/brand/bir-qadam-horizontal-inverse.svg'),'Use real brand logo');
assert.ok(!source.includes('PARTNER / 2026'),'Removed year label must stay removed');
assert.ok(!source.includes('bq-entry-story-pagination'),'Do not add numbered carousel controls');

const css=await readFile(new URL('../app/partner/login/partner-one.css',import.meta.url),'utf8');
for(const selector of ['.bq-one-content','.bq-one-story','.bq-one-dock','.bq-one-field','.bq-one-submit']){
 assert.ok(css.includes(selector),'Missing standalone partner login CSS: '+selector);
}
assert.ok(css.includes('@media(max-width:720px)'),'Mobile breakpoint missing');
assert.ok(css.includes('prefers-reduced-motion'),'Reduced-motion styles missing');
console.log('PASS: uninterrupted editorial hero, integrated login dock, auth API, motion and mobile CSS.');
