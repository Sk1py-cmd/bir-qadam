import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=(process.env.BQ_TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const page=await fetch(base+'/partner/login',{redirect:'manual'});
assert.equal(page.status,200,'Partner login page must respond 200');
const html=await page.text();
for(const expected of ['bq-flow-login','bq-partner-classic','bq-flow-story','bq-flow-track','bq-flow-portal','bq-partner-switch','bq-flow-submit']){
 assert.ok(html.includes(expected),'Partner login missing approved layout element: '+expected);
}
assert.ok(html.includes('BIR QADAM'),'Partner brand missing');
assert.ok(html.includes('bq-partner-phone')&&html.includes('bq-partner-password'),'Login inputs missing');

const source=await readFile(new URL('../app/partner/login/page.tsx',import.meta.url),'utf8');
assert.ok(source.includes("import '../../components/admin-login.css'"),'Shared reference admin login stylesheet must be imported');
assert.ok(source.includes("import './partner-classic.css'"),'Partner-specific stylesheet must be imported');
assert.ok(source.includes('window.setTimeout'),'Auto-sliding text presentation missing');
assert.ok(source.includes('prefers-reduced-motion'),'Reduced-motion support missing');
assert.ok(!source.includes('bq-showcase-arrows'),'Removed carousel arrows must not return');
assert.ok(source.includes("'/api/partner/'"),'Partner authentication API must be retained');

const shared=await readFile(new URL('../app/components/admin-login.css',import.meta.url),'utf8');
for(const selector of ['.bq-flow-layout','.bq-flow-left','.bq-flow-portal','.bq-flow-slide','.bq-flow-track']){
 assert.ok(shared.includes(selector),'Reference layout CSS missing selector: '+selector);
}
const css=await readFile(new URL('../app/partner/login/partner-classic.css',import.meta.url),'utf8');
for(const selector of ['.bq-partner-classic','.bq-partner-switch','.bq-flow-submit']){
 assert.ok(css.includes(selector),'Partner login CSS missing selector: '+selector);
}
assert.ok(css.includes('@media(max-width:700px)'),'Mobile layout rules missing');
assert.ok(css.includes('prefers-reduced-motion'),'Reduced-motion CSS rules missing');
console.log('Partner login renders 200 using reference admin styling, motion, mobile layout and original auth API.');
