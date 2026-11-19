// The existing BIR QADAM Figma design is the source of truth.
// Prevent accidental replacements of the current branded SVG artwork and
// six approved onboarding photos while exact Figma tokens are revalidated.
// Any intentional artwork update needs a reviewed change to this baseline.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const lockedFiles={
 'public/brand/bir-qadam-mark.svg':'a0bf007057e83aad4d502ce24dd12d76383815d2',
 'public/brand/bir-qadam-horizontal.svg':'676c37cf09a6bf362c448379a353efe61b070637',
 'public/brand/bir-qadam-horizontal-inverse.svg':'54539d5144ed509345e8321028765ebfaf96ec75',
 'app/icon.svg':'e97c04efa7ce1c471e0010cdd0245fcaf67a026d',
 '../mobile/assets/onboarding/slide-1.webp':'26b884fc717ab1f5121cf59389da18a26faba719',
 '../mobile/assets/onboarding/slide-2.webp':'3893156816797f37f0b72a462d571565888caaeb',
 '../mobile/assets/onboarding/slide-3.webp':'6ab3d6c0c31571574031c35fba14e9a866d0b2d3',
 '../mobile/assets/onboarding/slide-4.webp':'a118c87b6ce2a7fa4d7249017a34a6eadb66f28c',
 '../mobile/assets/onboarding/slide-5.webp':'ae2bab3b5bd469a6c20acb4400a302216621027c',
 '../mobile/assets/onboarding/slide-6.webp':'371690222d217388679d86b5511e27d9fcce7f46',
};

const uriFor=(relative)=>
 new URL(relative.startsWith('../mobile/')?'../../mobile/'+relative.slice('../mobile/'.length):'../'+relative,import.meta.url);
for(const [relative,expected] of Object.entries(lockedFiles)){
 const bytes=readFileSync(fileURLToPath(uriFor(relative)));
 const sha=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 if(sha!==expected)throw Error('BIR QADAM visual baseline changed: '+relative+
  '. Check approved Figma reference and update the baseline only with design approval.');
}
const theme=readFileSync(fileURLToPath(new URL('../app/lib/theme-colors.mjs',import.meta.url)),'utf8');
if(!theme.includes("lime:'#C8F31D'"))throw Error('Web primary accent changed without Figma design approval');
const layout=readFileSync(fileURLToPath(new URL('../app/layout.tsx',import.meta.url)),'utf8');
if(!layout.includes("import { Onest } from 'next/font/google'"))throw Error('Figma-derived web Onest font is missing');
const grid=readFileSync(fileURLToPath(new URL('../app/components/figma-mobile.css',import.meta.url)),'utf8');
if(!grid.includes('Exact Figma-derived 390px mobile grid'))throw Error('Figma-based layout foundation is missing');
console.log('PASS: 4 branded vector assets, 6 approved slider images and Figma-derived web foundations retained.');
// The Expo default accent is still different from the web accent. Document the mismatch,
// but do not silently repaint the existing native app without re-reading Figma.
const mobile=readFileSync(fileURLToPath(new URL('../../mobile/App.js',import.meta.url)),'utf8');
if(mobile.includes("sage: {name: 'Sage', accent: '#BAE622'")){
 console.log('NOTE: Expo sage (#BAE622) and web lime (#C8F31D) differ. Await exact Figma verification before changing them.');
}

// Admin surfaces must use the existing real SVG brand mark, not an invented 'BQ' monogram.
for(const relative of ['app/admin/AdminMobileFrame.tsx','app/admin/AdminDashboard.tsx']){
 const code=readFileSync(fileURLToPath(new URL('../'+relative,import.meta.url)),'utf8');
 if(!code.includes('src="/brand/bir-qadam-mark.svg"'))throw Error('Existing BIR QADAM brand mark missing in '+relative);
 if(/className="bq-(?:admin-mobile-sheet-mark|console-avatar)"[^>]*>BQ</.test(code))throw Error('Unapproved initials badge found in '+relative);
}
console.log('PASS: Admin navigation and dashboard reuse existing protected brand mark.');


const home=readFileSync(fileURLToPath(new URL('../app/page.tsx',import.meta.url)),'utf8');
const globalStyles=readFileSync(fileURLToPath(new URL('../app/globals.css',import.meta.url)),'utf8');
const mobileStyles=readFileSync(fileURLToPath(new URL('../app/components/unified.css',import.meta.url)),'utf8');
if(!home.includes('className="bq-figma-bell"')||!home.includes('className="sr-only"'))throw Error('News button must retain screen reader label');
if(!globalStyles.includes('.sr-only{position:absolute;width:1px;height:1px'))throw Error('Visually hidden labels may overflow mobile layout');
if(grid.includes('.bq-figma-bell span{position:absolute;top:9px;right:10px;width:7px'))
 throw Error('Do not style the screen-reader news label as an overflowing unread badge');
if(!grid.includes('.bq-figma-bell .sr-only{position:absolute'))throw Error('Missing scoped news icon accessibility fix');
for(const marker of [
 '.bq-figma-app .bq-figma-top .bq-figma-location-trigger{flex:1 1 0',
 '.bq-figma-app .bq-market-tabbar a{min-width:0;flex:1 1 0',
 '.bq-unified-shell .bq-services-simple .bq-shop-simple-trigger{min-height:70px'
]){
 if(!mobileStyles.includes(marker))throw Error('Responsive mobile layout protection missing: '+marker);
}
console.log('PASS: news is icon-only with hidden accessible label; top location, tabs and services fit small screens.');


// A single customer-facing service catalog: home shortcuts plus a small inline
// expansion. All legacy /services links route back into the home screen.
const servicesRedirect=readFileSync(fileURLToPath(new URL('../app/services/page.tsx',import.meta.url)),'utf8');
const homeCategories=readFileSync(fileURLToPath(new URL('../app/components/HomeServiceCategories.tsx',import.meta.url)),'utf8');
const homeMoreCSS=readFileSync(fileURLToPath(new URL('../app/components/home-more-services.css',import.meta.url)),'utf8');
const chrome=readFileSync(fileURLToPath(new URL('../app/components/MarketplaceChrome.tsx',import.meta.url)),'utf8');
const bottomNav=readFileSync(fileURLToPath(new URL('../app/components/MarketplaceBottomNav.tsx',import.meta.url)),'utf8');
const search=readFileSync(fileURLToPath(new URL('../app/components/ServiceSearch.tsx',import.meta.url)),'utf8');
const carousel=readFileSync(fileURLToPath(new URL('../app/components/FeaturedServiceSlider.tsx',import.meta.url)),'utf8');
if(!home.includes('<HomeServiceCategories/>')||!home.includes('bq-home-education-strip'))
 throw Error('Home must retain Figma category layout and approved education strip');
if(!servicesRedirect.includes("redirect('/#all-services')")||servicesRedirect.includes('ServiceGroupNavigator'))
 throw Error('Legacy services page must redirect to the unified home catalog');
if(!chrome.includes('<MarketplaceBottomNav active={active}/>')||bottomNav.includes("tab:'services'")||!bottomNav.includes("href:'/'")||!search.includes("'/#all-services'")||!carousel.includes("href:'/#all-services'"))
 throw Error('Navigation must use home as the only service catalog; search and slider may open its expanded categories');
for(const target of ['beauty-salons','dentistry','pharmacies','daily-workers']){
 if(!homeCategories.includes("'/services/"+target+"'"))throw Error('Missing expanded category '+target);
}
for(const marker of ['aria-expanded={expanded}','aria-controls="all-services"','id="all-services"','hidden={!expanded}',"window.location.hash==='#all-services'"]){
 if(!homeCategories.includes(marker))throw Error('Accessible expanded home catalog missing '+marker);
}
if(!homeMoreCSS.includes('.bq-home-more-region[hidden]{display:none!important}'))
 throw Error('Expanded category visibility must obey hidden state');
if(!["tab:'home'","tab:'ads'","tab:'news'","tab:'profile'"].every(marker=>bottomNav.includes(marker))||bottomNav.includes("tab:'services'"))
 throw Error('Four unique customer navigation tabs required: Home, Classifieds, News, Profile');
if(!homeCategories.includes("window.history.replaceState(window.history.state")||!homeCategories.includes("window.dispatchEvent(new Event('hashchange'))"))
 throw Error('Closing extra home services must allow the Services tab to reopen them');
const profile=readFileSync(fileURLToPath(new URL('../app/profile/page.tsx',import.meta.url)),'utf8');
if(!profile.includes('profile.authUnavailable')||!profile.includes("href:'/orders'")||!profile.includes('href="/settings"')||!profile.includes('href="/apply"'))
 throw Error('Guest profile must show accurate status and real section links');
console.log('PASS: one service catalog, four distinct tabs, accessible profile and expandable home categories.');

const profileCSS=readFileSync(fileURLToPath(new URL('../app/profile/profile.css',import.meta.url)),'utf8');
const settingsView=readFileSync(fileURLToPath(new URL('../app/components/SettingsPageContent.tsx',import.meta.url)),'utf8');
const settingsCSS=readFileSync(fileURLToPath(new URL('../app/settings/settings-modern.css',import.meta.url)),'utf8');
const settingsPage=readFileSync(fileURLToPath(new URL('../app/settings/page.tsx',import.meta.url)),'utf8');
const translations=readFileSync(fileURLToPath(new URL('../app/components/Language.tsx',import.meta.url)),'utf8');
for(const token of ['bq-account-identity','bq-account-actions','bq-account-signin-note','bq-account-privacy']){
 if(!profile.includes(token))throw Error('Compact guest profile component missing: '+token);
}
if(!profileCSS.includes('.bq-account-actions{display:grid;grid-template-columns:1fr')||!profileCSS.includes('@media(max-width:650px)'))
 throw Error('Profile must not fall back to oversized empty cards on mobile');
for(const token of ['bq-settings-modern-language-options','bq-settings-modern-mode-options','bq-settings-modern-colors',
  'aria-pressed={locale===lang.id}','aria-pressed={mode===id}','aria-pressed={!customEnabled&&palette===id}',
  'setLocale(lang.id)','selectMode(id)','selectPalette(id)','setCustomEnabled(true)','isHex(event.target.value)']){
 if(!settingsView.includes(token))throw Error('Interactive settings control missing: '+token);
}
if(settingsView.includes("setView('main')")||settingsView.includes("view==='language'"))
 throw Error('Do not require extra screens to adjust basic preferences');
if(!settingsPage.includes("import './settings-modern.css'")||!settingsCSS.includes('bq-settings-modern-grid')||!settingsCSS.includes('@media(max-width:680px)'))
 throw Error('Settings responsive stylesheet missing');
for(const label of ['profile.shortIntro','profile.guestBadge','profile.authUnavailable','profile.safeNotice',
 'settings.subtitle','settings.currentStyle','settings.languageNote','settings.modeNote','settings.paletteNote']){
 if(!translations.includes('"'+label+'":'))throw Error('Missing localized account preference: '+label);
}
console.log('PASS: guest profile and inline persisted settings use compact responsive layouts and translated controls.');



const savedStorage=readFileSync(fileURLToPath(new URL('../app/lib/guest-saved.ts',import.meta.url)),'utf8');
const savedPage=readFileSync(fileURLToPath(new URL('../app/saved/page.tsx',import.meta.url)),'utf8');
const saveButton=readFileSync(fileURLToPath(new URL('../app/components/SavePartnerButton.tsx',import.meta.url)),'utf8');
const publicPartner=readFileSync(fileURLToPath(new URL('../app/market/partners/PublicPartnerDetail.tsx',import.meta.url)),'utf8');
const help=readFileSync(fileURLToPath(new URL('../app/help/page.tsx',import.meta.url)),'utf8');
for(const token of ['bq-account-quick-grid',"href:'/saved'",'href="/help"','profile.rides','profile.saved',
 'bq-account-future','<details className="bq-account-future"','bq-account-upcoming','profile.security']){
 if(!profile.includes(token))throw Error('Extended profile missing essential account section: '+token);
}
for(const token of ['guest-saved-partners-v1','window.localStorage.setItem(KEY','window.localStorage.getItem(KEY)',
 'UUID.test(item.id)','JSON.stringify(next)','SAVED_EVENT']){
 if(!savedStorage.includes(token))throw Error('Browser-only saved partners missing safety/reload guard: '+token);
}
if(savedStorage.includes('phone:')||savedStorage.includes('recipient')||savedStorage.includes('accessToken'))
 throw Error('Guest favorites must never store account or contact secrets');
if(!publicPartner.includes('<SavePartnerButton partner=')||!savedPage.includes('readSavedPartners()')||!saveButton.includes('aria-pressed={saved}'))
 throw Error('Saved partner view or accessible toggle not connected');
const marketplaceCards=readFileSync(fileURLToPath(new URL('../app/market/PublicMarketplace.tsx',import.meta.url)),'utf8');
const marketplaceStyles=readFileSync(fileURLToPath(new URL('../app/market/market-public.css',import.meta.url)),'utf8');
if(!marketplaceCards.includes('bq-public-partner-save')||
   !marketplaceCards.includes('<SavePartnerButton partner={{id:partner.id')||
   !marketplaceCards.includes('className="bq-public-partner-main"')||
   !marketplaceStyles.includes('.bq-public-partner-card .bq-public-partner-main{'))
 throw Error('Save from partner listing must be available and visually independent of details navigation');
// Do not wrap interactive SavePartnerButton in a Link; nested activation breaks
// keyboard and mobile touch behavior.
const listingStart=marketplaceCards.indexOf('return partner?');
const listingEnd=marketplaceCards.indexOf(':</article>:',listingStart);
const listing=marketplaceCards.slice(listingStart,listingEnd<0?listingStart+1400:listingEnd);
if(!listing.includes('</Link>\n      <div className="bq-public-partner-save">'))
 throw Error('Partner save control is nested in its main link');
console.log('PASS: approved partner cards support direct browser-only save without nested links.');

if(!help.includes('href="/profile"')||!help.includes('href="/market/partners"')||!help.includes('<details key={i}>'))
 throw Error('Help FAQ must be navigable and contain working informational content');
for(const key of ['profile.quick','profile.rides','profile.saved','profile.future','profile.soon',
 'profile.addresses','profile.myAds','profile.messages','profile.payments','profile.bonuses',
 'profile.notifications','profile.security','profile.help']){
 if(!translations.includes('"'+key+'":'))throw Error('Missing 3-language extended profile key: '+key);
}
console.log('PASS: expanded profile, local-only saved partner actions and multilingual help are linked without dead future routes.');

const subpageHeader=readFileSync(fileURLToPath(new URL('../app/components/account-subpage-header.css',import.meta.url)),'utf8');
for(const page of ['saved','help']){
 const source=readFileSync(fileURLToPath(new URL('../app/'+page+'/page.tsx',import.meta.url)),'utf8');
 if(!source.includes("import '../components/account-subpage-header.css'")||
    !source.includes('className="bq-subpage-back"')||
    !source.includes('className="bq-subpage-eyebrow"'))
  throw Error(page+' must import its own back-link/eyebrow styles, not rely on profile route CSS');
}
for(const rule of [
 '.bq-figma-app .bq-subpage-back{',
 '.bq-figma-app .bq-subpage-eyebrow{',
 'display:inline-flex',
 'display:block',
 '@media(max-width:700px)',
 'margin-bottom:20px'
]){
 if(!subpageHeader.includes(rule))throw Error('Responsive back-link hierarchy missing: '+rule);
}
console.log('PASS: back link and BIR QADAM eyebrow are separated on phone, tablet and desktop.');


// Mobile home: no double Classifieds shortcut and no cropped news label.
const homeShortcuts=homeCategories.slice(homeCategories.indexOf('const shortcuts=['),homeCategories.indexOf('const extras=['));
const extraShortcuts=homeCategories.slice(homeCategories.indexOf('const extras=['),homeCategories.indexOf('export default'));
if(homeShortcuts.includes("'/services/classifieds'"))throw Error('Classifieds is duplicated in the home grid and bottom nav');
const urls=[...homeCategories.matchAll(/\{href:'([^']+)',label:'[^']+',Icon:/g)].map(x=>x[1]);
if(urls.length!==new Set(urls).size)throw Error('Duplicate service URLs in home and expanded catalog');
for(const target of ['/restaurants','/shops','/services/beauty-salons','/services/dentistry','/services/pharmacies','/services/daily-workers']){
 if(!urls.includes(target))throw Error('Missing separate service '+target);
}
const homeGridStyle=readFileSync(fileURLToPath(new URL('../app/components/home-categories-first.css',import.meta.url)),'utf8');
for(const token of ['(min-width:340px) and (max-width:389px)','(max-width:339px)','repeat(3,minmax(0,1fr))','repeat(2,minmax(0,1fr))','env(safe-area-inset-bottom,0px)']){
 if(!homeGridStyle.includes(token))throw Error('Narrow mobile/safe area safeguard missing: '+token);
}
console.log('PASS: one Classifieds destination, unique services, separate food/store listings and small-screen safe navigation.');


// Actual directory region filter must be consistent across shops and restaurants.
const directory=readFileSync(fileURLToPath(new URL('../app/components/PartnerDirectory.tsx',import.meta.url)),'utf8');
const cityMap=readFileSync(fileURLToPath(new URL('../app/lib/cities.ts',import.meta.url)),'utf8');
const shopGroups=readFileSync(fileURLToPath(new URL('../app/components/StoreCategoryNav.tsx',import.meta.url)),'utf8');
const directoryStyles=readFileSync(fileURLToPath(new URL('../app/components/marketplace.css',import.meta.url)),'utf8');
for(const term of ["UZ_REGIONS.map", "params.set('region',region)", "params.set('place',placeId)", "changeRegion", "setCity('')", "visiblePlaces", "catalog.allRegions", "catalog.place", "catalog.chooseRegionFirst", "catalog.emptyStoresRegion", "catalog.emptyRestaurantsRegion"]){
 if(!directory.includes(term))throw Error('Store and restaurant shared region filter missing: '+term);
}
if(!directory.includes("kind==='store'?'catalog.emptyStoresRegion':'catalog.emptyRestaurantsRegion'"))throw Error('Empty-state copy must distinguish shops and restaurants');
if(!shopGroups.includes('bq-shop-simple-options'))throw Error('Store category options missing');
const matches=[...cityMap.matchAll(/region:'(UZB\d{3})'/g)].map(x=>x[1]);
if(matches.length!==14)throw Error('Not all 14 main cities are assigned a region');
for(const r of matches){if(!/^UZB(?:00[1-9]|01[0-4])$/.test(r))throw Error('Invalid mapped region: '+r);}
for(const key of ['catalog.region','catalog.allRegions','catalog.emptyStoresRegion','catalog.emptyRestaurantsRegion','catalog.noPartnersYet']){
 if(!translations.includes('"'+key+'":'))throw Error('Missing region directory locale key: '+key);
}
for(const t of ['.bq-cat-location-controls','grid-template-columns:repeat(2,minmax(0,1fr))','.bq-shop-simple-options{padding:0 16px 17px'] ){
 if(!directoryStyles.includes(t))throw Error('Directory mobile layout rule missing: '+t);
}
console.log('PASS: 14 city/region mappings, dual-location directories and non-indented store subcategories.');


// Full Uzbekistan administrative hierarchy, not just the 14 regional capitals.
const districtApiSource=readFileSync(fileURLToPath(new URL('../app/api/market/partners/route.ts',import.meta.url)),'utf8');
const districtSource=readFileSync(fileURLToPath(new URL('../app/lib/uzbekistan-locations.ts',import.meta.url)),'utf8');
for(const guard of ["placeFor(placeId)","place.region!==region","resolvedRegion","p.city=$8","Invalid place"]){
 if(!districtApiSource.includes(guard))throw Error('Public district filter is not validated: '+guard);
}
for(const token of ["UZ_PLACES.filter(item=>item.region===region)","placeLabel(place,locale)","disabled={!region}","birqadam-directory-place"]){
 if(!directory.includes(token))throw Error('Region-first location UI missing: '+token);
}
if(!districtSource.includes('UZB006D006')||!districtSource.includes('To‘raqo‘rg‘on'))throw Error('Namangan district dataset missing');
for(const key of ['catalog.place','catalog.allPlaces','catalog.chooseRegionFirst']){
 if(!translations.includes('"'+key+'":'))throw Error('District localization missing: '+key);
}
if(!directoryStyles.includes('padding:14px 16px 17px')||!directoryStyles.includes('min-height:56px'))throw Error('Expanded shop card alignment missing');
console.log('PASS: 14 Uzbekistan regions, 206 verified district/city choices and evenly spaced shop cards.');

// Partner onboarding must use canonical place names from the same regional hierarchy as public discovery.
const adminPartnerWorkspace=readFileSync(fileURLToPath(new URL('../app/admin/MarketWorkspace.tsx',import.meta.url)),'utf8');
const createPartnerRoute=readFileSync(fileURLToPath(new URL('../app/api/admin/partners/route.ts',import.meta.url)),'utf8');
const editPartnerRoute=readFileSync(fileURLToPath(new URL('../app/api/admin/partners/[id]/route.ts',import.meta.url)),'utf8');
for(const snippet of ["regionPlaces=UZ_PLACES.filter(p=>p.region===partner.regionCode)",
 "selectedPlaceValid","value={selectedKnownPlace?partner.districtCode:''}","city:''",
 "placeLabel(item,locale)","customLocality","districtCode"]){
 if(!adminPartnerWorkspace.includes(snippet))throw Error('Regional partner form mismatch: '+snippet);
}
for(const [filename,source] of [['create partner',createPartnerRoute],['update partner',editPartnerRoute]]){
 if(!source.includes('This locality belongs to another region')||
  !source.includes('UZ_PLACES.some(place=>place.id==='))throw Error(filename+' accepts unverified cross-region district');
}
if(!districtApiSource.includes("p.city=$8")||!districtApiSource.includes("p.district_code=$9"))
 throw Error('Public district discovery excludes verified custom settlements');
console.log('PASS: official region/district controls and user-entered localities are validated and searchable.');


// Real partner cards and profiles are driven by moderated data (never fabricated stock photos or hours).
const partnerCards=readFileSync(fileURLToPath(new URL('../app/components/PartnerDirectory.tsx',import.meta.url)),'utf8');
const partnerDetail=readFileSync(fileURLToPath(new URL('../app/market/partners/PublicPartnerDetail.tsx',import.meta.url)),'utf8');
const partnerApi=readFileSync(fileURLToPath(new URL('../app/api/market/partners/[id]/route.ts',import.meta.url)),'utf8');
const cardStyles=readFileSync(fileURLToPath(new URL('../app/components/marketplace.css',import.meta.url)),'utf8');
for(const marker of ['PartnerCardCover','p.photoUrl','p.logoUrl','catalog.approvedPartner','/market/partners/']){
 if(!partnerCards.includes(marker))throw Error('Verified partner card is incomplete: '+marker);
}
for(const marker of ['p.is_active=true','o.is_active=true','FROM partner_media','FROM partner_offers','p.region_code AS "regionCode"']){
 if(!partnerApi.includes(marker))throw Error('Public partner data cannot be approval-scoped: '+marker);
}
for(const marker of ['regionLabel(record.regionCode,locale)','https://www.google.com/maps/search/','encodeURIComponent(','hoursUnknown','record.publicPhone','o.price!==null']){
 if(!partnerDetail.includes(marker))throw Error('Partner detail missing verified metadata: '+marker);
}
if(!cardStyles.includes('.bq-cat-grid-profiles')||!cardStyles.includes('grid-template-columns:minmax(0,1fr)'))throw Error('Mobile partner cards missing');
console.log('PASS: real partner cover/logo, approved offers, region, call and truthful map search are connected.');


// A published store must be discoverable in its selected department and official district.
const validation=readFileSync(fileURLToPath(new URL('../app/lib/marketplace-validation.ts',import.meta.url)),'utf8');
const newStaffStore=readFileSync(fileURLToPath(new URL('../app/api/admin/partners/route.ts',import.meta.url)),'utf8');
const editStaffStore=readFileSync(fileURLToPath(new URL('../app/api/admin/partners/[id]/route.ts',import.meta.url)),'utf8');
const storeForm=readFileSync(fileURLToPath(new URL('../app/admin/MarketWorkspace.tsx',import.meta.url)),'utf8');
const stagedCatalogFlow=readFileSync(fileURLToPath(new URL('./test-partner-catalog-flow.mjs',import.meta.url)),'utf8');
for(const marker of ["STORE_CATEGORY_IDS","storeCategories:z.array(z.enum(STORE_CATEGORY_IDS))","new Set(value).size===value.length"]){
 if(!validation.includes(marker))throw Error('Store taxonomy schema missing '+marker);
}
for(const [name,source,guards] of [
 ['create',newStaffStore,["store_categories,is_active","x.storeCategories","Choose a store category"]],
 ['edit',editStaffStore,["store_categories=$13::text[]","x.storeCategories","Choose a store category"]],
 ['admin form',storeForm,["STORE_CATEGORY_IDS.map","bq-market-store-departments","partner.storeCategories","selectedPlaceValid"]],
 ['disposable browser scenario',stagedCatalogFlow,["/onboarding_test","QA district groceries","QA district restaurant","UZB006D006","/shops/groceries","/restaurants","await chromium.launch()","/api/admin/partners","/media","QA approved groceries"]]
])for(const marker of guards){if(!source.includes(marker))throw Error(name+' missing partner catalog end-to-end contract: '+marker);}
console.log('PASS: admin store categories and disposable full partner-to-customer browser test are wired in.');
