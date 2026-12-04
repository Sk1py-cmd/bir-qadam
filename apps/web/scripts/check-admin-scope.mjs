// Fail the web build if a known administrative route loses its server-side
// role/territory authorization guard. This is a structural regression check,
// not a substitute for HTTP integration tests with real staged sessions.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const cases={
 'api/admin/partners/route.ts':["allowedAdminTerritories(admin,'partners')","territoryAllows(grants,x.regionCode","t.district_code=p.district_code","holdAdminTerritoryPermission(db,admin,'partners'"],
 'api/admin/partners/[id]/route.ts':['canManagePartner(admin,id)',"allowedAdminTerritories(admin,'partners')","territoryAllows(grants,nextRegion","holdAdminTerritoryPermission(db,admin,'partners'"],
 'api/admin/partners/[id]/media/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/media/[mediaId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/media/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/media/[mediaId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/applications/route.ts':["t.district_code=a.district_code","t.can_review_applications=true"],
 'api/admin/applications/[id]/route.ts':["holdAdminTerritoryPermission(db,admin,'applications'","FOR UPDATE"],
 'api/admin/applications/[id]/photo/route.ts':['canReviewApplication(admin,id)'],
 'api/admin/applications/[id]/media/[mediaId]/route.ts':['canReviewApplication(admin,id)'],
 'api/admin/drivers/route.ts':["admin.role!=='super_admin'"],
 'api/admin/drivers/[id]/route.ts':["admin.role!=='super_admin'"],
 'api/admin/classifieds/route.ts':["admin.role!=='super_admin'"],
 'api/admin/classifieds/[id]/route.ts':["admin.role!=='super_admin'"],
 'api/admin/access/route.ts':["session?.role==='super_admin'","csrfSafe(request)"],
 'api/admin/capabilities/route.ts':["adminFromToken(request.cookies.get(ADMIN_COOKIE)?.value)","allowedAdminTerritories(admin,'partners')","allowedAdminTerritories(admin,'applications')"],
};
let checked=0;
for(const [path,required] of Object.entries(cases)){
 const source=readFileSync(fileURLToPath(new URL('../app/'+path,import.meta.url)),'utf8');
 for(const token of required){
  if(!source.includes(token))throw Error('Missing auth guard in '+path+': '+token);
 }
 checked++;
}
const regionScope=readFileSync(fileURLToPath(new URL('../app/lib/admin-access.ts',import.meta.url)),'utf8');
for(const token of ['revoked_at IS NULL','district_code IS NULL','t.district_code=p.district_code','t.district_code=a.district_code','can_manage_partners=true','can_review_applications=true']){
 if(!regionScope.includes(token))throw Error('Missing permission predicate: '+token);
}
const heldScope=readFileSync(fileURLToPath(new URL('../app/lib/admin-access.ts',import.meta.url)),'utf8');
for(const token of ['export async function holdAdminTerritoryPermission(', 'FOR SHARE','revoked_at IS NULL']){
 if(!heldScope.includes(token))throw Error('Missing transactional grant protection: '+token);
}
const applicationList=readFileSync(fileURLToPath(new URL('../app/api/admin/applications/route.ts',import.meta.url)),'utf8');
if(!applicationList.includes('AS "canPublish"')||!applicationList.includes('publication.can_manage_partners=true'))
 throw Error('Review-only admins must not be offered publication permissions');
console.log('PASS: '+checked+' admin routes have explicit role/territory guards (structural check).');

const adminLayout=readFileSync(fileURLToPath(new URL('../app/admin/layout.tsx',import.meta.url)),'utf8');
if(!adminLayout.includes("manifest:'/admin/manifest.webmanifest'")||!adminLayout.includes('AdminMobileFrame'))throw Error('Mobile admin layout is not connected');
const adminMobile=readFileSync(fileURLToPath(new URL('../app/admin/AdminMobileFrame.tsx',import.meta.url)),'utf8');
for(const text of ['canManageAccess','canManagePartners','canReviewApplications',"'/api/admin/capabilities'","'/api/admin/session'",'aria-current']){
 if(!adminMobile.includes(text))throw Error('Missing mobile admin UI access/UX check: '+text);
}
const manifest=JSON.parse(readFileSync(fileURLToPath(new URL('../public/admin/manifest.webmanifest',import.meta.url)),'utf8'));
if(manifest.start_url!=='/admin'||manifest.scope!=='/admin'||manifest.display!=='standalone')throw Error('Invalid admin installable app scope');
const clientApp=readFileSync(fileURLToPath(new URL('../../mobile/App.js',import.meta.url)),'utf8');
for(const text of ['Linking.openURL(staffPortalUrl)',"configuredWebBase + '/admin/login'",'shield-checkmark-outline']){
 if(!clientApp.includes(text))throw Error('Secure administrator browser bridge missing: '+text);
}
console.log('PASS: admin mobile app manifest, role-aware navigation and Expo secure-browser bridge present.');

// All authenticated staff must be able to rotate their own password, but never another user's.
const passwordRoute=readFileSync(fileURLToPath(new URL('../app/api/admin/password/route.ts',import.meta.url)),'utf8');
for(const token of ["csrfSafe(request)","adminFromToken(token)","admin.role!=='super_admin'&&admin.role!=='admin'","verifyPassword(","UPDATE admin_credentials SET password_hash", "UPDATE admin_sessions SET revoked_at=now()"]){
 if(!passwordRoute.includes(token))throw Error('Admin password security guard missing: '+token);
}
const securityPage=readFileSync(fileURLToPath(new URL('../app/admin/security/page.tsx',import.meta.url)),'utf8');
if(!securityPage.includes("admin.role!=='super_admin'&&admin.role!=='admin'")||!securityPage.includes('role={admin.role}'))throw Error('Region admin blocked from own account security');
const securityComponent=readFileSync(fileURLToPath(new URL('../app/admin/AdminSecurity.tsx',import.meta.url)),'utf8');
for(const token of ["role:'super_admin'|'admin'","Kamida 12 belgi", "role==='super_admin'?'superRole':'regionalRole'"]){
 if(!securityComponent.includes(token))throw Error('Account security role/locale mismatch: '+token);
}
const dashboard=readFileSync(fileURLToPath(new URL('../app/admin/AdminDashboard.tsx',import.meta.url)),'utf8');
const settings=readFileSync(fileURLToPath(new URL('../app/admin/settings/AdminSettings.tsx',import.meta.url)),'utf8');
// Security lives inside Settings. Keep it accessible to both roles without
// duplicating status, help and password actions in every sidebar.
if(!dashboard.includes("href:'/admin/settings'")||!adminMobile.includes("href:'/admin/settings'"))throw Error('Settings must be accessible in both desktop and mobile staff navigation');
if(!settings.includes('href="/admin/security"')||!settings.includes('href="/admin?guide=1"'))throw Error('Security and dashboard guide must be reachable from Settings');
if(dashboard.includes('bq-console-quick-settings')||dashboard.includes('bq-console-sidebar-security'))throw Error('Redundant security/status links remain in dashboard sidebar');
console.log('PASS: regional and central administrators access own-password security through Settings.');

const adminStats=readFileSync(fileURLToPath(new URL('../app/admin/page.tsx',import.meta.url)),'utf8');
for(const source of [adminStats,readFileSync(fileURLToPath(new URL('../app/api/admin/partners/route.ts',import.meta.url)),'utf8')]){
 if(!source.includes('t.district_code=p.district_code'))throw Error('District admin can see region-wide partner details');
}
if(adminStats.includes('region_code=ANY($1::text[])'))throw Error('Admin dashboard must not use region-only statistics for district grants');
const appList=readFileSync(fileURLToPath(new URL('../app/api/admin/applications/route.ts',import.meta.url)),'utf8');
if(!appList.includes('t.district_code=a.district_code'))throw Error('Region grants missing exact district application access');
console.log('PASS: region/district-scoped administrative reads, writes and dashboard counters.');

const readSafe=(path)=>readFileSync(fileURLToPath(new URL('../app/'+path,import.meta.url)),'utf8');
for(const page of ['admin/partners/page.tsx','admin/applications/page.tsx','admin/orders/page.tsx']){
 const content=readSafe(page);
 if(!content.includes('allowedAdminTerritories'))throw Error('District-only staff cannot open '+page);
 if(content.includes('allowedAdminRegions'))throw Error('Region-only guard remains in '+page);
}
const journal=readSafe('admin/orders/page.tsx');
if(!journal.includes('t.district_code=p.district_code'))throw Error('Staff orders must filter exact district');
const publicForm=readSafe('apply/PartnerApplication.tsx');
const applicationInput=readSafe('lib/application-validation.ts');
const applicationWrite=readSafe('api/partner-applications/route.ts');
const applicationBoard=readSafe('admin/ApplicationsBoard.tsx');
for(const [label,src,marker] of [
 ['public form',publicForm,'districtCode'],
 ['validation',applicationInput,'districtCode'],
 ['server persistence',applicationWrite,'region_code,district_code'],
 ['review board',applicationBoard,'districtCode']
]){
 if(!src.includes(marker))throw Error('Missing district routing in '+label);
}
if(!applicationWrite.includes('validTerritory(x.regionCode,x.districtCode)'))
 throw Error('Public application district must be checked against authoritative region list');
console.log('PASS: district staff can enter their workspaces and public applications reach their assigned district.');
