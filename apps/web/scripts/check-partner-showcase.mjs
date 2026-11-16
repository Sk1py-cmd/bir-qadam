import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=(process.env.BQ_TEST_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
const page=await fetch(base+'/partner/login',{redirect:'manual'});
assert.equal(page.status,200,'Partner login page must respond 200');
const html=await page.text();
for(const expected of ['bq-showcase','bq-showcase-stage','bq-showcase-auth','bq-showcase-dots','bq-showcase-tabs','bq-showcase-form']){
 assert.ok(html.includes(expected),'Login is missing showcase element: '+expected);
}
assert.ok(html.includes('BIR QADAM'),'Partner brand missing');
assert.ok(html.includes('Kirish'),'Uzbek partner login content missing');
const source=await readFile(new URL('../app/partner/login/page.tsx',import.meta.url),'utf8');
assert.ok(source.includes("import './showcase.css'"),'Showcase stylesheet must be imported by the route');
assert.ok(source.includes('window.setInterval'),'Auto-playing slide behavior missing');
assert.ok(source.includes("prefers-reduced-motion"),'Reduced-motion support missing');
const css=await readFile(new URL('../app/partner/login/showcase.css',import.meta.url),'utf8');
for(const selector of ['.bq-showcase-grid','.bq-showcase-stage','.bq-showcase-auth','.bq-showcase-form','.bq-showcase-slide','.bq-showcase-tabs']){
 assert.ok(css.includes(selector),'Showcase CSS missing selector: '+selector);
}
assert.ok(css.includes('@media(max-width:760px)'),'Mobile layout rules missing');
assert.ok(css.includes('prefers-reduced-motion'),'Reduced-motion CSS rules missing');
console.log('Partner login renders 200 with slider, form, stylesheet source, mobile and motion rules.');
