import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=path=>readFileSync(fileURLToPath(new URL(path,import.meta.url)),'utf8');
const migration=read('../../../services/api/sql/023_customer_classifieds_foundation.sql');
const migrator=read('../../../services/api/src/migrate.ts');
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
 ['list/create',owner,["BQ_CUSTOMER_CLASSIFIEDS_ENABLED","customerCredential(request)","customerFromToken(db,credential.token)","customerFromToken(client,credential.token)","WHERE created_by=$1","created_by,status","'pending'","INSERT INTO classified_admin_events","classifiedData.safeParse","credential.transport==='cookie'","request.headers.get('origin')!==request.nextUrl.origin"]],
 ['owner patch',update,["BQ_CUSTOMER_CLASSIFIEDS_ENABLED","customerFromToken(client,credential.token)","created_by=$2 FOR UPDATE","expectedUpdatedAt","classified_changed_reload","classified_closed","status='pending'","action:z.literal('edit')","action:z.literal('close')","'returned_to_review'","'closed'","moderated_at=NULL"]],
 ['public listing',publicApi,["WHERE status='approved'"]],
 ['manual moderator',admin,["admin.role!=='super_admin'","locked.rows[0].status==='closed'","FOR UPDATE"]],
 ['customer UI',page,["/api/my-classifieds","state==='gate'||state==='login'","expectedUpdatedAt","confirmClose","t.review","t.photos","credentials:'same-origin'","aria-hidden"]],
 ['profile shortcut',profile,['href="/my-classifieds"','<details className="bq-account-future"']],
 ['mobile CSS',styles,['@media(max-width:660px)']]
])for(const term of terms)assert.ok(src.includes(term),label+' missing '+term);

assert.ok(!owner.includes('adminFromToken('),'Owner endpoint must never reuse staff session');
assert.ok(!update.includes('SET status=$'),'Owner cannot submit a desired public status');
assert.ok(!page.includes('type="file"'),'Photo files must not be accepted without storage/moderation');
assert.ok(!owner.includes('photo_urls'),'Unmoderated photo URLs should not be public');
console.log('PASS: staged classifieds keep owner isolation, manual moderation, revision checks and closed rollout.');
