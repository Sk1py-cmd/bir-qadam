import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=(process.env.BQ_TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const page=await fetch(base+'/partner/login',{redirect:'manual'});
assert.equal(page.status,200,'Partner entry page should respond 200');
const html=await page.text();
for(const required of ['bq-entry','bq-entry-panel','bq-entry-story','bq-entry-story-slide','bq-entry-form','bq-partner-phone','bq-partner-password']){
 assert.ok(html.includes(required),'Partner entry is missing a required element: '+required);
}
assert.ok(html.includes('BIR QADAM'),'Brand must be present');
assert.ok(!html.includes('bq-entry-home'),'Redundant underlined home link must not return');

const source=await readFile(new URL('../app/partner/login/page.tsx',import.meta.url),'utf8');
assert.ok(source.includes("import './partner-entry.css'"),'Dedicated partner entry stylesheet must be imported');
assert.ok(!source.includes('admin-login.css'),'Partner design must not reuse admin layout styling');
assert.ok(!source.includes('bq-flow-login'),'Partner design must not copy admin layout markup');
assert.ok(source.includes('window.setTimeout'),'Automatic slide advance must be implemented');
assert.ok(!source.includes('PARTNER / 2026'),'Unnecessary year label must not return');
assert.ok(!source.includes('bq-entry-story-pagination'),'Unwanted slider counter and progress bars must not return');
assert.ok(source.includes('onPointerDown')&&source.includes('onKeyDown'),'Swipe and keyboard slide navigation must remain');
assert.ok(source.includes('prefers-reduced-motion'),'Motion preferences must be respected');
assert.ok(source.includes("'/api/partner/'"),'Original partner session and activation API must be retained');
assert.ok(source.includes('/brand/bir-qadam-horizontal-inverse.svg'),'Use real BIR QADAM brand logo');

const css=await readFile(new URL('../app/partner/login/partner-entry.css',import.meta.url),'utf8');
for(const selector of ['.bq-entry-main','.bq-entry-panel','.bq-entry-story','.bq-entry-story-slide','.bq-entry-story-overline','.bq-entry-form','.bq-entry-submit']){
 assert.ok(css.includes(selector),'Missing original entry CSS: '+selector);
}
assert.ok(css.includes('@media(max-width:760px)'),'Mobile breakpoint missing');
assert.ok(!css.includes('.bq-entry-story-pagination'),'Unused numbered progress styles must be removed');
assert.ok(css.includes('margin:auto 0'),'Slides must remain visually centered after removing pagination');
assert.ok(css.includes('prefers-reduced-motion'),'Reduced-motion styles missing');
for(const token of ['--entry-bg:#100f14','--entry-paper:#ffffff','--entry-surface:#f5f4f0','--entry-muted:#6e6c74','var(--accent,#c8f31d)']){
 assert.ok(css.includes(token),'Partner colors must follow established BIR QADAM tokens: '+token);
}
assert.ok(css.includes('background:var(--entry-ink)'),'Partner story must follow brand dark canvas');

assert.ok(!css.includes('.bq-flow-layout'),'Old administrator layout must not be reused');
console.log('PASS: independent partner entry, real brand, carousel, form, mobile styles and reduced motion.');
