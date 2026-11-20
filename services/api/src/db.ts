import pg from 'pg';
let pool: pg.Pool | undefined;

// Match the database selection used by the Next.js admin API. The managed
// connection may point to a default database while the admin runs in a named
// application database. Migrations MUST use that same application database.
export function resolvedDatabaseUrl(): string {
 const raw=process.env.DATABASE_URL;
 if(!raw)throw new Error('DATABASE_URL is not configured');
 const databaseName=process.env.BQ_DATABASE_NAME;
 if(!databaseName)return raw;
 if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName))
  throw new Error('Invalid BQ_DATABASE_NAME');
 const parsed=new URL(raw);
 if(parsed.protocol!=='postgres:'&&parsed.protocol!=='postgresql:')
  throw new Error('Invalid PostgreSQL URL');
 parsed.pathname='/'+databaseName;
 return parsed.toString();
}
export function getPool(): pg.Pool {
 if(!pool)pool=new pg.Pool({connectionString:resolvedDatabaseUrl(),max:10});
 return pool;
}
