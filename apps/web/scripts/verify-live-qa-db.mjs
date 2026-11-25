// Read-only launch gate for the dedicated QA preview. Never migrates any database.
// Runs only when BQ_LAUNCH_QA_ASSERT_DB=1. Production is explicitly forbidden.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import pg from 'pg';

if(process.env.BQ_LAUNCH_QA_ASSERT_DB!=='1'){
 console.log('SKIP: real Neon QA database gate is not enabled.');
}else{
 if(process.env.VERCEL_ENV!=='preview')throw Error('Live Neon QA gate must run in Vercel preview only.');
 const raw=process.env.DATABASE_URL;
 if(!raw)throw Error('QA DATABASE_URL is missing.');
 const parsed=new URL(raw);
 if(!parsed.hostname.endsWith('.neon.tech'))throw Error('QA must use a Neon PostgreSQL host.');
 const root=fileURLToPath(new URL('../../..',import.meta.url));
 const source=await readFile(root+'/services/api/src/migration-list.ts','utf8');
 const canonicalSource=source.split('export const legacyDraftMigrations')[0];
 const canonical=[...canonicalSource.matchAll(/'(\d{3}_[^']+\.sql)'/g)].map(m=>m[1]);
 if(canonical.length!==30||new Set(canonical).size!==30)throw Error('Unexpected canonical migration manifest.');
 const schemaSource=await readFile(root+'/services/api/src/check-schema.ts','utf8');
 const part=schemaSource.slice(schemaSource.indexOf('const required:'),schemaSource.indexOf('};',schemaSource.indexOf('const required:'))+2);
 const expected=[];
 for(const match of part.matchAll(/(\w+):\s*\[([^\]]+)\]/g)){
  for(const col of match[2].matchAll(/'([^']+)'/g))expected.push(match[1]+'.'+col[1]);
 }
 if(expected.length!==98||new Set(expected.map(x=>x.split('.')[0])).size!==21)
  throw Error('Schema contract has changed: update the QA gate before releasing.');
 const client=new pg.Client({connectionString:raw,connectionTimeoutMillis:15000,query_timeout:15000});
 let active=false;
 try{
  await client.connect();
  await client.query('BEGIN READ ONLY');
  active=true;
  const db=await client.query('SELECT current_database() AS name');
  if(db.rows[0]?.name!=='neondb')throw Error('Unexpected QA database name.');
  const migrated=await client.query('SELECT name FROM schema_migrations');
  const names=new Set(migrated.rows.map(row=>row.name));
  const missingMigrations=canonical.filter(name=>!names.has(name));
  const unexpected=migrated.rows.filter(row=>!canonical.includes(row.name));
  if(missingMigrations.length||unexpected.length||migrated.rowCount!==canonical.length)
   throw Error('Canonical migration mismatch: '+missingMigrations.length+' missing and '+unexpected.length+' extra.');
  const columns=await client.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public'");
  const present=new Set(columns.rows.map(row=>row.table_name+'.'+row.column_name));
  const missing=expected.filter(column=>!present.has(column));
  if(missing.length)throw Error('Required schema columns missing: '+missing.length);
  console.log('PASS: read-only Neon QA gate; exactly 30 canonical migrations and all 98 required columns in 21 tables.');
 }finally{
  if(active)await client.query('ROLLBACK').catch(()=>{});
  await client.end().catch(()=>{});
 }
}
