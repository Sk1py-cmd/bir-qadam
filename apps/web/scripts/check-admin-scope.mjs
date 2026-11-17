// Fail the web build if a known administrative route loses its server-side
// role/territory authorization guard. This is a structural regression check,
// not a substitute for HTTP integration tests with real staged sessions.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const cases={
 'api/admin/partners/route.ts':["allowedAdminRegions(admin,'partners')"],
 'api/admin/partners/[id]/route.ts':['canManagePartner(admin,id)','allowedAdminRegions(admin,\'partners\')'],
 'api/admin/partners/[id]/media/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/media/[mediaId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/media/route.ts':['canManagePartner(admin,id)'],
 'api/admin/partners/[id]/offers/[offerId]/media/[mediaId]/route.ts':['canManagePartner(admin,id)'],
 'api/admin/applications/route.ts':["allowedAdminRegions(admin,'applications')"],
 'api/admin/applications/[id]/route.ts':['canReviewApplication(admin,id)'],
 'api/admin/applications/[id]/photo/route.ts':['canReviewApplication(admin,id)'],
 'api/admin/applications/[id]/media/[mediaId]/route.ts':['canReviewApplication(admin,id)'],
 'api/admin/drivers/route.ts':["admin.role!=='super_admin'"],
 'api/admin/drivers/[id]/route.ts':["admin.role!=='super_admin'"],
 'api/admin/classifieds/route.ts':["admin.role!=='super_admin'"],
 'api/admin/classifieds/[id]/route.ts':["admin.role!=='super_admin'"],
 'api/admin/access/route.ts':["session?.role==='super_admin'","csrfSafe(request)"],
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
for(const token of ['revoked_at IS NULL','district_code IS NULL','can_manage_partners=true','can_review_applications=true']){
 if(!regionScope.includes(token))throw Error('Missing permission predicate: '+token);
}
console.log('PASS: '+checked+' admin routes have explicit role/territory guards (structural check).');
