// Read-only release gate for PR #18. Never creates or alters schema/data.
// Run against the intended app database BEFORE any migration or main deployment.
import {getPool} from './db.js';
import {migrations} from './migration-list.js';

const pool=getPool();
try {
 const result=await pool.query<{database:string;schema:string;hasHistory:boolean;hasDrivers:boolean;hasPhoto:boolean}>(`
  SELECT current_database() AS database,current_schema() AS schema,
   (to_regclass('public.schema_migrations') IS NOT NULL) AS "hasHistory",
   (to_regclass('public.drivers') IS NOT NULL) AS "hasDrivers",
   (to_regclass('public.driver_vehicle_media') IS NOT NULL) AS "hasPhoto"`);
 const current=result.rows[0];
 if(!current)throw new Error('Cannot identify the target database');
 const expected=process.env.BQ_EXPECT_DATABASE;
 if(expected&&expected!==current.database)throw new Error('Database name does not match BQ_EXPECT_DATABASE');
 console.log('Release target database: '+current.database+' / schema: '+current.schema);
 if(!current.hasHistory)throw new Error('Migration history missing: do not run automatic migrations');
 const applied=await pool.query<{name:string}>('SELECT name FROM schema_migrations');
 const known=new Set(applied.rows.map(x=>x.name));
 const previous=migrations.filter(x=>x!=='030_driver_vehicle_media.sql');
 const missing=previous.filter(x=>!known.has(x));
 if(missing.length)throw new Error('Missing '+missing.length+' prerequisite migrations: '+missing.join(', '));
 if(!current.hasDrivers)throw new Error('Driver table missing');
 const photoApplied=known.has('030_driver_vehicle_media.sql');
 if(photoApplied!==current.hasPhoto)
  throw new Error('Driver photo table and migration history disagree');
 console.log('PASS: '+previous.length+' prerequisite migrations are applied; photo migration '+
  (photoApplied?'already applied':'not yet applied')+'; target confirmed.');
 console.log('No changes were made.');
}catch(error){
 console.error('BLOCKED: '+(error instanceof Error?error.message:'Unknown database error'));
 process.exitCode=1;
}finally{await pool.end();}
