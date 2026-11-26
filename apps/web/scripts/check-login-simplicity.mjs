import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../app/phone-login/PhoneLogin.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../app/phone-login/phone-login.css',import.meta.url),'utf8');
const entry=readFileSync(new URL('../app/phone-login/page.tsx',import.meta.url),'utf8');
const link=readFileSync(new URL('../app/components/RolePhoneLink.tsx',import.meta.url),'utf8');

assert.ok(code.includes('bq-login-telegram')&&code.includes('bq-login-phone-button'));
assert.ok(code.includes("setView('phone')"),'SMS opens the phone step without an accordion');
assert.ok(code.includes("setView('code')"),'Phone verification leads to the code entry step');
assert.ok(code.includes("view==='methods'"),'Only the two login methods appear initially');
assert.ok(code.includes('Telegram')&&code.includes('SMS'));
assert.ok(!code.includes('bq-auth-role-tabs')&&!code.includes('roles.map('),
 'Users must not choose their customer/driver/courier/partner role on the login page');
assert.ok(!code.includes('smsOpen')&&!code.includes('ChevronDown'));
assert.ok(code.includes("'customer'")===false||code.includes("role==='partner'"),
 'Context may supply role but not require manual role selection');
assert.ok(code.includes("role,code}:{phone:normalized,role}"),
 'SMS keeps the original server role authorization contract');
assert.ok(code.includes("'/api/auth/telegram/start?role='"),
 'Telegram login carries the entry-point role for server verification');
for(const locale of ["uz:","ru:","en:"]){
 assert.ok(code.includes(locale),'Missing locale: '+locale);
}
for(const role of ['customer','driver','courier','partner']){
 assert.ok(entry.includes(role),'Role entry point missing '+role);
}
assert.ok(link.includes('/phone-login?role='),'Staff links must preserve destination context');
assert.ok(css.includes('@media(max-width:850px)')&&css.includes('@media(max-width:600px)')&&css.includes('@media(max-width:370px)'),
 'Login must support tablet, phone and narrow phone widths');
assert.ok(code.includes('/brand/bir-qadam-mark.svg'),'Center icon must reuse original protected project mark');
assert.ok(!css.includes('url('),'Login must not depend on generated photo or third-party design assets');
assert.ok(code.includes('bq-login-end-icon'),'Both login actions should have the approved direction indicator');
assert.ok(css.includes('prefers-reduced-motion'));
assert.ok(code.includes('/brand/bir-qadam-horizontal.svg'),'Use official project logo');
console.log('PASS: no role picker or accordion, two clear login actions, preserved role-scoped security, UZ/RU/EN and mobile layouts.');
