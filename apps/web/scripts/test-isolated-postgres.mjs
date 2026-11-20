// In-memory PostgreSQL (WASM) integration smoke: a separate database created
// for this process. It never connects to the Vercel project's DATABASE_URL.
// PGlite is a compatibility check, not a replacement for PostgreSQL 16 CI.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import pg from 'pg';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const web=join(root,'apps/web');
const sqlDir=join(root,'services/api/sql');
const base='http://localhost:3076';
const url='postgres://postgres:postgres@127.0.0.1:55499/postgres';
let database,server,site;
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
try {
 database=await PGlite.create();
 const manifest=await readFile(join(root,'services/api/src/migration-list.ts'),'utf8');
 const canonical=manifest.split('export const legacyDraftMigrations=')[0];
 const names=[...canonical.matchAll(/'(\d{3}_[^']+\.sql)'/g)].map(match=>match[1]);
 assert.ok(names.length>=28,'Canonical migration list is incomplete');
 const known=new Set(await readdir(sqlDir));
 for(const name of names)assert.ok(known.has(name),'Missing migration file '+name);
 for(const name of names){
  try{
   // The built-in gen_random_uuid() works in PostgreSQL 18/PGlite without
   // the optional pgcrypto extension, which PGlite intentionally omits.
   const source=await readFile(join(sqlDir,name),'utf8');
   await database.exec(source.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  }
  catch(error){throw new Error('Migration '+name+' failed: '+String(error?.message??error))}
 }
 console.log('Isolated DB: applied '+names.length+' migrations to in-memory PostgreSQL.');
 server=new PGLiteSocketServer({db:database,host:'127.0.0.1',port:55499});
 await server.start();
 // Confirm that the same node-postgres protocol used by Next.js can query
 // the disposable database over TCP before launching the app.
 const probe=new pg.Client({connectionString:url,connectionTimeoutMillis:5000});
 try{
  await probe.connect();
  const count=await probe.query("SELECT count(*)::int AS n FROM super_admin_login_failures WHERE username=$1 AND attempted_at>now()-interval '15 minutes'",['qa_namangan']);
  assert.equal(count.rows[0].n,0);
  console.log('PASS: loopback SQL driver can query the isolated staff authentication table.');
 }finally{await probe.end().catch(()=>{})}
 // The parent process may have a real DATABASE_URL. Always overwrite it in
 // child environments and assert the strict loopback destination in the test.
 const env={...process.env,DATABASE_URL:url,BQ_DATABASE_NAME:'postgres',
  BQ_TEST_BASE_URL:base,BQ_ISOLATED_E2E:'1',NODE_ENV:'development'};
 site=spawn(process.execPath,[createRequire(import.meta.url).resolve('next/dist/bin/next'),'dev','--hostname','localhost','--port','3076'],
  {cwd:web,env,stdio:['ignore','pipe','pipe']});
 let recent='';
 for(const stream of [site.stdout,site.stderr])stream.on('data',chunk=>{
  recent=(recent+chunk.toString()).slice(-3600);
 });
 let ready=false;
 for(let attempt=0;attempt<75;attempt++){
  if(site.exitCode!==null)throw Error('Next dev exited early: '+recent);
  try{
   const r=await fetch(base+'/apply',{signal:AbortSignal.timeout(1500)});
   if(r.ok){ready=true;break}
  }catch{}
  await sleep(1000);
 }
 if(!ready)throw Error('Next dev failed to start: '+recent);
 const test=spawn(process.execPath,['scripts/test-regional-onboarding.mjs'],
  {cwd:web,env,stdio:'inherit'});
 const exit=await new Promise((done,reject)=>{
  test.once('error',reject);
  test.once('exit',(code,signal)=>done(code??(signal?1:0)));
 });
 if(exit!==0)console.log('NEXT DEV DIAGNOSTIC:',recent);
 assert.equal(exit,0,'Regional administrator integration suite failed');
 console.log('PASS: isolated DB regional administrator HTTP workflow.');
}finally{
 if(site){site.kill('SIGTERM');await sleep(250)}
 if(server)await server.stop().catch(()=>{});
 if(database)await database.close().catch(()=>{});
}
