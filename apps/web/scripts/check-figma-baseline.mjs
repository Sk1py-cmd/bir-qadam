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


const directServices=readFileSync(fileURLToPath(new URL('../app/components/ServiceGroupNavigator.tsx',import.meta.url)),'utf8');
const servicePage=readFileSync(fileURLToPath(new URL('../app/services/page.tsx',import.meta.url)),'utf8');
const servicesCSS=readFileSync(fileURLToPath(new URL('../app/components/service-catalog-directory.css',import.meta.url)),'utf8');
const chrome=readFileSync(fileURLToPath(new URL('../app/components/MarketplaceChrome.tsx',import.meta.url)),'utf8');
if(directServices.includes('ChevronDown')||directServices.includes('aria-expanded'))
 throw Error('All-services directory must not add duplicate accordion navigation');
for(const required of ['food','shops','taxi','delivery','transport','barbers','beauty-salons','clinics','dentistry','pharmacies','auto-services','builders','daily-workers','hotels','education']){
 if(!directServices.includes("'"+required+"'"))throw Error('Missing direct category: '+required);
}
if(directServices.includes("'classifieds'")||servicePage.includes('MarketplaceDiscoveryLinks'))
 throw Error('Classifieds and partner applications must stay outside the customer service directory');
if(!servicesCSS.includes('grid-template-columns:repeat(2,minmax(0,1fr))'))
 throw Error('Direct service list must fit mobile phones');
if(!chrome.includes("active!=='services'&&<Link"))
 throw Error('All services header must not link back to itself');
console.log('PASS: all services are directly accessible without accordion or duplicated partner/classifieds menu.');
