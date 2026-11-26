import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const [dash,nav,navCss,settings,settingsPage,market,marketCss,validator,create,edit,publicApi,locations,migration,manifest]=await Promise.all([
 ...[
 'app/admin/AdminDashboard.tsx','app/admin/AdminMobileFrame.tsx','app/admin/admin-mobile-frame.css',
 'app/admin/settings/AdminSettings.tsx','app/admin/settings/page.tsx',
 'app/admin/MarketWorkspace.tsx','app/admin/admin-market.css',
 'app/lib/marketplace-validation.ts','app/api/admin/partners/route.ts',
 'app/api/admin/partners/[id]/route.ts','app/api/market/partners/route.ts',
 'app/lib/uzbekistan-locations.ts'
 ].map(read),
 read('../../services/api/sql/029_partner_profile_details.sql'),
 read('../../services/api/src/migration-list.ts')
]);
const regions=locations.match(/UZ_REGIONS:Region\[\]=(\[[^;]+\]);/);
const places=locations.match(/UZ_PLACES:UzbekistanPlace\[\]=(\[[^;]+\]);/);
assert.ok(regions&&places,'Location lists missing');
assert.equal(JSON.parse(regions[1]).length,14,'All 14 regions including Tashkent city and Karakalpakstan');
assert.ok(JSON.parse(places[1]).length>=199,'District/city source must not silently shrink');
assert.match(dash,/href:'\/admin\/settings'/,'Owner dashboard must link to real settings');
assert.ok(dash.includes("href:'/admin/access'"),'Unified administrator and district access must be visible');
const legacyRegionPage=await read('app/admin/territories/page.tsx');
assert.ok(legacyRegionPage.includes("redirect('/admin/access')"),'Legacy regions route must redirect to the unified manager');
assert.ok(!dash.includes("href:'/admin/territories'"),'Dashboard must not duplicate regional access');
assert.match(nav,/has-section-sidebar/,'All authenticated subpages must retain navigation');
assert.match(nav,/href:'\/admin\/settings'/,'Subpage menu exposes settings');
assert.match(navCss,/bq-admin-desktop-sidebar/);
assert.match(settings,/useAppearance/);
assert.match(settings,/useLanguage/);
assert.match(settings,/setLocale/);
assert.match(settings,/setMode/);
assert.match(settings,/setPalette/);
assert.match(settingsPage,/adminFromCookies/,'Settings must require login');
for(const marker of ['bq-market-form-section','customLocality','workingHours','contactName',
 'websiteUrl','telegramUrl','landmark','districtCode','photoHelp']){
 assert.ok(market.includes(marker),'Missing partner form field: '+marker);
}
assert.match(marketCss,/width:min\(820px,100%\)/,'Modal must be appropriately wide');
assert.match(marketCss,/position:sticky;bottom:0/,'Save buttons must remain visible');
for(const field of ['contactName','workingHours','landmark','websiteUrl','telegramUrl','districtCode']){
 assert.ok(validator.includes(field),'API validation missing '+field);
}
assert.match(create,/This locality belongs to another region/);
assert.match(edit,/This locality belongs to another region/);
assert.match(create,/region===x.regionCode/);
assert.match(edit,/region===nextRegion/);
assert.ok(create.includes('$12::text[],false,$13'),'New partners must start inactive');
assert.match(publicApi,/p\.district_code=\$9/,'Public district filter must include custom settlements');
assert.match(migration,/partners_contact_details_valid/);
assert.ok(manifest.includes('029_partner_profile_details.sql'));
console.log('PASS: stable admin navigation, settings, 14 regions and custom localities, wide partner dossier, guarded region and moderation contracts.');

// Protected directory cards and the media editor share one six-photo contract.
const [partnerMediaUi,partnerMediaApi,privateImageApi]=await Promise.all([
 read('app/admin/PartnerMedia.tsx'),
 read('app/api/admin/partners/[id]/media/route.ts'),
 read('app/api/admin/partners/[id]/media/[mediaId]/route.ts')
]);
for(const token of ['logoUrl','coverUrl','galleryCount']){
 assert.ok(create.includes('AS "'+token+'"'),'Partner listing is missing '+token);
 assert.ok(market.includes(token),'Admin partner cards are missing '+token);
}
assert.match(market,/bq-market-location-filters/);
assert.match(market,/regionFilter/);
assert.match(market,/districtFilter/);
assert.ok(market.includes("t('galleryCount')"));
assert.match(marketCss,/bq-market-partner-visual/);
assert.match(partnerMediaUi,/gallery:.*до 6/,'Editor must show 6-photo limit');
assert.ok(partnerMediaUi.includes('ordered.gallery.length>6'),'Editor must prevent seventh photo');
assert.match(partnerMediaUi,/!changed/,'No-op Save must not suspend active partners');
assert.ok(partnerMediaApi.includes('order.gallery.length>6'),'API must reject seventh photo');
assert.match(partnerMediaApi,/holdAdminTerritoryPermission/,'Media writes must respect concurrent revocation');
assert.ok(privateImageApi.includes('canManagePartner(admin,id)'),'Partner media must not leak to other districts');
for(const [name,source] of [['MarketWorkspace.tsx',market],['PartnerMedia.tsx',partnerMediaUi]]){
 const file=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.equal(file.parseDiagnostics.length,0,name+' contains invalid JSX/TSX: '+file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
}
console.log('PASS: real logo/cover previews, 14-region district filters, six-photo media contract and no-op editor safety.');

// No static preview may claim an editable ad when the server lacks the write path.
const [classifiedEditor,classifiedAdmin,classifiedMedia]=await Promise.all([
 read('app/api/admin/classifieds/[id]/route.ts'),
 read('app/api/admin/classifieds/route.ts'),
 read('app/admin/AdminAdMedia.tsx')
]);
for(const term of ["export async function PUT","classifiedData.safeParse","admin.role!=='super_admin'","FOR UPDATE","status='pending'","'edited'","edited.rowCount"]){
 assert.ok(classifiedEditor.includes(term),'Missing secure classified editing behavior: '+term);
}
for(const term of ['startAdEdit','adCategoryFilter','bq-market-ad-visual','editedAdReview','editingPhotosHint',"method:'PUT'"]){
 assert.ok(market.includes(term)||term==="method:'PUT'"&&market.includes("editing?'PUT':'POST'"),'Missing classified UI feature: '+term);
}
assert.ok(classifiedAdmin.includes('classified_ad_media'),'Classified list must include private images');
assert.ok(classifiedMedia.includes("files.length+existing.length>6"),'Classified photo UI must enforce six images');
assert.match(marketCss,/bq-market-ad-visual/);
const classifiedAST=ts.createSourceFile('classified-edits.ts',classifiedEditor,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
assert.equal(classifiedAST.parseDiagnostics.length,0,'Classified edit API syntax invalid');
console.log('PASS: editable classified dossiers, six-photo moderation and protected staff-only audit.');

// Real photo selection is available on phones and desktop, without URL fields.
const [driverUi,driverPhotoRoute,driverListRoute,driverMigration,driverManifest]=await Promise.all([
 read('app/admin/drivers/AdminDrivers.tsx'),
 read('app/api/admin/drivers/[id]/photo/route.ts'),
 read('app/api/admin/drivers/route.ts'),
 read('../../services/api/sql/030_driver_vehicle_media.sql'),
 read('../../services/api/src/migration-list.ts')
]);
assert.ok(!market.includes("type=\"url\" placeholder=\"https://…\""),'Partner editor must not require pasted image URLs');
assert.ok(market.includes('MediaPicker title={t(\'partnerPhotoLogo\')}'),'Partner form needs direct device logo picker');
assert.ok(!market.includes("{!editing&&<div className=\"bq-market-full bq-market-staged-photos\""),'Editing partners must also allow local photo selection');
assert.ok(driverManifest.includes('030_driver_vehicle_media.sql'),'Car photo migration not registered');
assert.ok(driverMigration.includes('driver_vehicle_media')&&driverMigration.includes('REFERENCES drivers(id)'),'Vehicle photo storage missing');
for(const token of ['MediaPicker','vehicleFiles','existingVehiclePhotoUrl','carPhoto','removeVehiclePhoto','vehiclePhotoUrl']){
 assert.ok(driverUi.includes(token),'Driver device photo UI missing '+token);
}
for(const token of ['adminFromToken(','admin.role!==\'super_admin\'','csrfSafe','validateImage','FOR UPDATE','driver_audit_events','export async function GET','export async function PUT','export async function DELETE']){
 assert.ok(driverPhotoRoute.includes(token),'Private vehicle photo endpoint missing '+token);
}
assert.ok(driverListRoute.includes("to_regclass('public.driver_vehicle_media')"),'Driver listing must remain readable until media migration');
for(const [name,source] of [['AdminDrivers.tsx',driverUi],['vehicle-photo-route.ts',driverPhotoRoute]]){
 const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(ast.parseDiagnostics.length,0,name+' syntax errors');
}
console.log('PASS: direct partner device upload, driver photo form, secure private storage and migration compatibility.');

// Mobile admin must prioritize real numbers and working actions; complex controls
// remain accessible without showing an unbounded system picker or fake metrics.
assert.ok(dash.includes('bq-console-mobile-workspace'),'Mobile operational dashboard missing');
assert.ok(dash.includes('stats.pendingClassifieds??null'),'Pending listing counter must use server data');
assert.ok(dash.includes('/admin/partners?create=1'),'Add-partner action must deep-link into the form');
assert.ok(dash.includes('/admin/drivers?create=1'),'Add-driver action must deep-link into the form');
assert.ok(dash.includes('/admin/classifieds?create=1'),'New listing action must deep-link into the form');
assert.ok(dash.includes('bq-console-mobile-services-toggle'),'Long service directory needs a compact mobile toggle');
assert.ok(nav.includes('bq-admin-mobile-profile-card'),'More menu should show a separate admin profile');
assert.ok(nav.includes('bq-admin-mobile-management'),'More menu should prioritize management links');
assert.ok(nav.includes('<details className="bq-admin-mobile-preferences">'),'Appearance should expand on demand');
assert.ok(market.includes('name="ad-category"'),'Classified creation should use touch-friendly radio buttons');
assert.ok(market.includes('role="radiogroup"'),'Classified radio group must be accessible');
assert.ok(!market.includes("<label>{t('category')}<select value={ad.category}"),'The oversized native classified category selector returned');
assert.ok(market.includes("editing?'editedAdReview':'newAdReview'"),'Create and edit moderation notices must differ');
for(const [name,source] of [['AdminDashboard.tsx',dash],['AdminMobileFrame.tsx',nav],['MarketWorkspace.tsx',market]]){
 const syntax=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.equal(syntax.parseDiagnostics.length,0,name+' invalid JSX syntax');
}
console.log('PASS: mobile admin live work queue, compact preference menu and accessible classified category tiles.');
const dashboardCss=await read('app/admin/admin-dashboard.css');
const territoryFrameCss=await read('app/admin/admin-mobile-frame.css');
// Responsive desktop/tablet layouts must show the operational dashboard, not
// old marketing hero/roadmap, and preserve the phone version untouched.
const [settingsCss,driverCss]=await Promise.all([
 read('app/admin/settings/admin-settings.css'),
 read('app/components/admin-drivers.css')
]);
assert.match(dashboardCss,/Tablet and desktop workbench/);
assert.match(dashboardCss,/\.bq-console-mobile-workspace\{display:block/);
assert.match(dashboardCss,/\.bq-console-hero,\.bq-console-stats,\.bq-console-roadmap\{display:none\}/);
assert.match(dashboardCss,/max-width:1199px/);
assert.match(dashboardCss,/\.bq-console-mobile-metrics\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.ok(dashboardCss.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),'Desktop/tablet actions need three columns');
assert.match(territoryFrameCss,/Unified tablet\/desktop administration navigation/);
assert.match(territoryFrameCss,/flex:0 0 202px/);
assert.match(marketCss,/Desktop and tablet partner\/announcement directories/);
assert.match(marketCss,/grid-template-columns:116px minmax\(0,1fr\)/);
assert.match(marketCss,/grid-template-columns:132px minmax\(0,1fr\) minmax\(195px,238px\)/);
assert.match(settingsCss,/Administration settings remain readable/);
assert.match(driverCss,/Driver workspace on tablets and desktop/);
console.log('PASS: desktop 4-column workbench, tablet 2-column metrics, shared sidebars and responsive admin forms.');

assert.ok(!dash.includes('bq-console-quick-settings'),'Do not duplicate Settings at the top of dashboard sidebar');
assert.match(dash,/href:'\/admin\/settings'/,'Settings must remain accessible through the sidebar');
assert.match(settings,/href="\/admin\/security"/,'Account security must be available under Settings');
assert.match(dashboardCss,/scrollbar-gutter:stable/,'Sidebar scroll must be stable');
assert.match(territoryFrameCss,/flex-basis:253px/,'Subpages use the same desktop sidebar width');
assert.ok(!dash.includes('const closeOnEscape='),'No duplicate Escape handler may cause drawer flicker');
assert.match(market,/noMatchingPlace/);
assert.match(market,/typedPlace=noMatchingPlace/,'Missing settlement search text is preserved when switching to custom locality');
assert.match(market,/bq-market-location-status/,'The directory must explain its coverage');
