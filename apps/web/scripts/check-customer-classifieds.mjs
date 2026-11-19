import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=path=>readFileSync(fileURLToPath(new URL(path,import.meta.url)),'utf8');
const migration=read('../../../services/api/sql/023_customer_classifieds_foundation.sql');
const migrator=read('../../../services/api/src/migration-list.ts');
const owner=read('../app/api/my-classifieds/route.ts');
const update=read('../app/api/my-classifieds/[id]/route.ts');
const admin=read('../app/api/admin/classifieds/[id]/route.ts');
const publicApi=read('../app/api/market/classifieds/route.ts');
const page=read('../app/my-classifieds/page.tsx');
const profile=read('../app/profile/page.tsx');
const styles=read('../app/my-classifieds/my-classifieds.css');

for(const term of ['023_customer_classifieds_foundation.sql','classified_ads_owner_date']){
 const src=term.endsWith('.sql')?migrator:migration;
 assert.ok(src.includes(term),'Missing schema migration hook: '+term);
}
for(const term of ["'pending','approved','rejected','closed'","'edited','closed'"]){
 assert.ok(migration.includes(term),'Missing staged closing and review audit: '+term);
}
for(const [label,src,terms] of [
 ['list/create',owner,["BQ_CUSTOMER_CLASSIFIEDS_ENABLED","customerCredential(request)","customerFromToken(db,credential.token)","customerFromToken(client,credential.token)","a.created_by=$1","created_by,status","'pending'","INSERT INTO classified_admin_events","classifiedData.safeParse","credential.transport==='cookie'","request.headers.get('origin')!==request.nextUrl.origin"]],
 ['owner patch',update,["BQ_CUSTOMER_CLASSIFIEDS_ENABLED","customerFromToken(client,credential.token)","created_by=$2 FOR UPDATE","expectedUpdatedAt","classified_changed_reload","classified_closed","status='pending'","action:z.literal('edit')","action:z.literal('close')","'returned_to_review'","'closed'","moderated_at=NULL"]],
 ['public listing',publicApi,["a.status='approved'"]],
 ['manual moderator',admin,["admin.role!=='super_admin'","locked.rows[0].status==='closed'","FOR UPDATE"]],
 ['customer UI',page,["/api/my-classifieds","state==='gate'||state==='login'","expectedUpdatedAt","confirmClose","t.review","t.photoHint","credentials:'same-origin'","aria-hidden"]],
 ['profile shortcut',profile,['href="/my-classifieds"','<details className="bq-account-future"']],
 ['mobile CSS',styles,['@media(max-width:660px)']]
])for(const term of terms)assert.ok(src.includes(term),label+' missing '+term);

assert.ok(!owner.includes('adminFromToken('),'Owner endpoint must never reuse staff session');
assert.ok(!update.includes('SET status=$'),'Owner cannot submit a desired public status');
const photoMigration=read('../../../services/api/sql/024_classified_ad_photos.sql');
const expansion=read('../../../services/api/sql/025_classified_ten_photos.sql');
const upload=read('../app/api/my-classifieds/[id]/photos/route.ts');
const ownerPhoto=read('../app/api/my-classifieds/[id]/media/[mediaId]/route.ts');
const reviewerPhoto=read('../app/api/admin/classifieds/[id]/media/[mediaId]/route.ts');
const publicPhoto=read('../app/api/market/classifieds/[id]/media/[mediaId]/route.ts');
const reviewList=read('../app/api/admin/classifieds/route.ts');
const catalogue=read('../app/market/PublicMarketplace.tsx');
const reviewUI=read('../app/admin/MarketWorkspace.tsx');
assert.ok(migrator.includes('024_classified_ad_photos.sql')&&migrator.includes('025_classified_ten_photos.sql'),'Gallery migrations must be registered without rewriting migration 024');
assert.ok(expansion.includes('position BETWEEN 0 AND 9'),'DB gallery must allow ten ordered images');
for(const rule of ['classified_ad_media','BETWEEN 0 AND 2','octet_length(body) BETWEEN 32 AND 1048576','UNIQUE(ad_id,position)']){
 assert.ok(photoMigration.includes(rule),'Photo DB constraint missing: '+rule);
}
for(const guard of [
 "BQ_CUSTOMER_CLASSIFIEDS_ENABLED","customerCredential(request)","customerFromToken(client,credential.token)",
 "created_by=$2 FOR UPDATE","request.headers.get('origin')!==request.nextUrl.origin",
 "validateImage","MAX_PHOTOS=10","MAX_UPLOAD_BYTES=1_200_000","form.getAll('photo').length!==1","position!==existing||existing>=MAX_PHOTOS","DELETE FROM classified_ad_media",
 "status='pending'","classified_changed_reload","classified_admin_events"
])assert.ok(upload.includes(guard),'Photo upload guard missing: '+guard);
for(const guard of ["customerFromToken(db,credential.token)","a.created_by=$3","Cache-Control':'private, no-store"]){
 assert.ok(ownerPhoto.includes(guard),'Private owner image missing: '+guard);
}
for(const guard of ["adminFromToken(","admin.role!=='super_admin'","Cache-Control':'private, no-store"]){
 assert.ok(reviewerPhoto.includes(guard),'Admin image auth missing: '+guard);
}
assert.ok(publicPhoto.includes("a.status='approved'"),'Unapproved images must never be public');
assert.ok(publicPhoto.includes("Cache-Control':'private, no-store"),'Do not cache photos after approval has been revoked');
assert.ok(reviewList.includes('classified_ad_media')&&reviewUI.includes('bq-admin-ad-photos'),'Reviewers must see photos before deciding');
assert.ok(reviewList.includes("to_regclass('public.classified_ad_media')")&&
 publicApi.includes("BQ_CUSTOMER_CLASSIFIEDS_ENABLED==='true'"),
 'Admin photo review must use a schema guard; public photos stay feature-gated');

assert.ok(catalogue.includes('ad!.photos?.[0]?.url'),'Public catalogue should show approved photo');
assert.ok(page.includes('type="file"')&&page.includes('setSelectedPhotos')&&page.includes('photoUploadError'),'Customer photo editor missing');
assert.ok(page.includes("count+files.length>10")&&
 page.includes('for(const [index,photo] of selectedPhotos.entries())')&&
 page.includes("upload.append('position',String(priorCount+index))")&&
 page.includes("upload.append('replace',String(clearExisting&&index===0))")&&
 page.includes('setSelectedPhotos(previous=>[...previous,...files])')&&
 page.includes('/10</small>'),'Customer should add up to ten photos across selections and upload singly');
assert.ok(upload.includes('export async function DELETE')&&upload.includes('expectedUpdatedAt')&&
 upload.includes("position!==existing||existing>=MAX_PHOTOS")&&
 upload.includes("clock_timestamp()"),'Private image replacements must be revision-locked and retain manual review');
assert.ok(!page.includes('selectedPhotos.length<3')&&!page.includes('files.length>3'),'Old three-image UI limit must be removed');
assert.ok(!page.includes('src="data:image/svg+xml"'),'Never expose injected SVG images');
assert.ok(page.includes("get('demo')==='1'")&&page.includes('disabled={busy||demo}')&&
 page.includes("if(demo){setError(t.demoNotice);return}")&&page.includes('href="/my-classifieds?demo=1"'),
 'Guest photo-form preview must never send a submission or create a session');

console.log('PASS: ten-photo gallery requires verified owner, manual moderation and isolated admin/public/owner access.');
assert.ok(!owner.includes('photo_urls'),'Unmoderated photo URLs should not be public');
console.log('PASS: staged classifieds keep owner isolation, manual moderation, revision checks and closed rollout.');
