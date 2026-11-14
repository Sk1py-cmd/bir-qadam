// Secure one-time administrator provisioning from a trusted machine.
// Environment: DATABASE_URL, ADMIN_PHONE and ADMIN_PASSWORD (never commit credentials).
import {randomBytes,scryptSync} from 'node:crypto';
import pg from 'pg';
const {Pool}=pg;
const phone=process.env.ADMIN_PHONE?.trim();
const password=process.env.ADMIN_PASSWORD;
const dbUrl=process.env.DATABASE_URL;
if(!dbUrl||!/^\+998\d{9}$/.test(phone??'')||!password||password.length<14){
 console.error('Set DATABASE_URL, ADMIN_PHONE (+998XXXXXXXXX), ADMIN_PASSWORD (14+ characters).');
 process.exit(1);
}
const salt=randomBytes(16);
const hash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
const client=new Pool({connectionString:dbUrl,max:1});
try{
 const conn=await client.connect();
 try {
  await conn.query('BEGIN');
  const current=await conn.query('SELECT id,role FROM users WHERE phone=$1 FOR UPDATE',[phone]);
  if(current.rowCount&&current.rows[0].role!=='admin')throw new Error('Phone already belongs to a non-admin user; do not promote automatically.');
  const user=current.rowCount?current.rows[0]:(await conn.query("INSERT INTO users(phone,display_name,role) VALUES($1,'Administrator','admin') RETURNING id",[phone])).rows[0];
  await conn.query(`INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)
     ON CONFLICT(user_id) DO UPDATE SET password_hash=excluded.password_hash,password_changed_at=now()`,[user.id,hash]);
  await conn.query('DELETE FROM admin_sessions WHERE admin_id=$1',[user.id]);
  await conn.query('COMMIT');
  console.log('Admin credentials configured. Existing sessions revoked.');
 }catch(error){await conn.query('ROLLBACK');throw error;}finally{conn.release();}
}catch(error){console.error('Admin setup failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;}
finally{await client.end();}
