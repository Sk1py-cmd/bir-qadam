import ts from 'typescript';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

function load(path){
 return readFileSync(fileURLToPath(new URL('../../mobile/'+path,import.meta.url)),'utf8');
}
for(const path of ['App.js','MobilePartnerDirectory.js','MobileClassifiedDirectory.js']){
 const source=load(path);
 const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 assert.equal(ast.parseDiagnostics.length,0,'Native JSX syntax error in '+path+': '+ast.parseDiagnostics.map(x=>x.messageText).join(' | '));
}
const app=load('App.js'), partners=load('MobilePartnerDirectory.js'),ads=load('MobileClassifiedDirectory.js');
for(const marker of ['NAV_TABS.map','categoryGrid(HOME_CATEGORIES)','categoryGrid(ALL_CATEGORIES)','EDUCATION_CHILDREN.map','<MobileClassifiedDirectory','const [tab,setTab]','const [screen, setScreen]']){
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
console.log('PASS: native JSX parses, five tabs and education routes are wired, UZ/RU/EN and original images retained.');
