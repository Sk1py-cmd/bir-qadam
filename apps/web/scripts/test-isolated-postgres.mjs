// Disposable PostgreSQL-WASM SQL boundary test. No production connection.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import pg from 'pg';
import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const sqlDir=join(root,'services/api/sql');
const url='postgres://postgres:postgres@127.0.0.1:55499/postgres';
assert.equal(new URL(url).hostname,'127.0.0.1');
const database=await PGlite.create();
let server,client;
try{
 const manifest=await readFile(join(root,'services/api/src/migration-list.ts'),'utf8');
 const canonical=manifest.split('export const legacyDraftMigrations=')[0];
 const names=[...canonical.matchAll(/'(\d{3}_[^']+\.sql)'/g)].map(x=>x[1]);
 assert.ok(names.length>=28,'Migration manifest unexpectedly short');
 const available=new Set(await readdir(sqlDir));
 for(const name of names){
  assert.ok(available.has(name),'Missing canonical migration: '+name);
  const source=await readFile(join(sqlDir,name),'utf8');
  // PGlite 18 provides gen_random_uuid() as core but not the optional
  // pgcrypto extension. Production migrations remain byte-for-byte unchanged.
  try{await database.exec(source.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''))}
  catch(error){throw Error(name+': '+String(error?.message??error))}
 }
 console.log('PASS: '+names.length+' canonical migrations applied to disposable PostgreSQL; archived drafts excluded.');
 server=new PGLiteSocketServer({db:database,host:'127.0.0.1',port:55499});
 await server.start();
 client=new pg.Client({connectionString:url,connectionTimeoutMillis:5000});
 await client.connect();
 const query=(sql,values)=>client.query(sql,values);
 const user=async(phone,role,login)=>{
  const r=await query('INSERT INTO users(phone,username,role) VALUES($1,$2,$3) RETURNING id',
   [phone,login,role]);
  return r.rows[0].id;
 };
 const owner=await user('+998000000091','partner',null);
 const pop=await user(null,'admin','qa_pop_staff');
 const neighbor=await user(null,'admin','qa_other_staff');
 const whole=await user(null,'admin','qa_region_staff');
 for(const [adminId,district] of [[pop,'UZB006D001'],[neighbor,'UZB006D002'],[whole,null]]){
  await query(`INSERT INTO admin_territory_assignments
   (admin_id,region_code,district_code,can_manage_partners,can_review_applications,assigned_by)
   VALUES($1,'UZB006',$2,true,true,$1)`,[adminId,district]);
 }
 const application=async(name,phone,district)=>{
  const r=await query(`INSERT INTO partner_applications
   (name,contact_name,contact_phone,kind,service_category,city,address,description,region_code,district_code)
   VALUES($1,'Test owner',$2,'service','electrician','Namangan','','Test district','UZB006',$3) RETURNING id`,
   [name,phone,district]);
  return r.rows[0].id;
 };
 const p1=await application('QA Pop electrician','+998000000092','UZB006D001');
 const p2=await application('QA Next electrician','+998000000093','UZB006D002');
 const visibleApps=async(adminId)=>(await query(`SELECT a.id FROM partner_applications a
  WHERE EXISTS(SELECT 1 FROM admin_territory_assignments t
    WHERE t.admin_id=$1 AND t.revoked_at IS NULL AND t.can_review_applications=true
    AND t.region_code=a.region_code
    AND (t.district_code IS NULL OR t.district_code=a.district_code))
  ORDER BY a.id`,[adminId])).rows.map(x=>x.id);
 assert.deepEqual(await visibleApps(pop),[p1]);
 assert.deepEqual(await visibleApps(neighbor),[p2]);
 assert.equal((await visibleApps(whole)).length,2);
 const partner=async(name,district)=>{
  const r=await query(`INSERT INTO partners(owner_id,name,kind,city,region_code,district_code,is_active)
    VALUES($1,$2,'service','Namangan','UZB006',$3,false) RETURNING id`,
   [owner,name,district]);
  return r.rows[0].id;
 };
 const partner1=await partner('QA Pop partner','UZB006D001');
 const partner2=await partner('QA Next partner','UZB006D002');
 const canManage=async(adminId,partnerId)=>{
  const r=await query(`SELECT EXISTS(SELECT 1 FROM partners p
    JOIN admin_territory_assignments t
    ON t.region_code=p.region_code AND t.admin_id=$2
    WHERE p.id=$1 AND t.revoked_at IS NULL
      AND (t.district_code IS NULL OR t.district_code=p.district_code)
      AND t.can_manage_partners=true) AS allowed`,[partnerId,adminId]);
  return r.rows[0].allowed;
 };
 assert.equal(await canManage(pop,partner1),true);
 assert.equal(await canManage(pop,partner2),false);
 assert.equal(await canManage(neighbor,partner1),false);
 assert.equal(await canManage(whole,partner1),true);
 assert.equal(await canManage(whole,partner2),true);
 await query('UPDATE admin_territory_assignments SET revoked_at=now() WHERE admin_id=$1',[pop]);
 assert.deepEqual(await visibleApps(pop),[]);
 assert.equal(await canManage(pop,partner1),false);
 console.log('PASS: district-only staff isolated from adjacent district; regional grant works; revocation denies access.');
}finally{
 if(client)await client.end().catch(()=>{});
 if(server)await server.stop().catch(()=>{});
 await database.close().catch(()=>{});
}
