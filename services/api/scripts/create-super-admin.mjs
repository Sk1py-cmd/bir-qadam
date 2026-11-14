// Provision the first Super Admin directly from a trusted terminal.
 // Uses a username instead of a telephone number. Do not paste passwords in chat.
import {randomBytes,scryptSync} from 'node:crypto';
import pg from 'pg';

const username=process.env.SUPER_ADMIN_LOGIN?.trim().toLowerCase();
const password=process.env.SUPER_ADMIN_PASSWORD;
const databaseUrl=process.env.DATABASE_URL;
const validName=/^[a-z][a-z0-9_.-]{3,31}$/;
if(!databaseUrl||!username||!validName.test(username)||!password||password.length<16||password.length>256||password.toLowerCase()===username){
 console.error('Set DATABASE_URL, SUPER_ADMIN_LOGIN (4-32 lowercase characters), and SUPER_ADMIN_PASSWORD (16-256 characters).');
 process.exit(1);
}
const salt=randomBytes(16);
const passwordHash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
const pool=new pg.Pool({connectionString:databaseUrl,max:1});
try{
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  // Prevent accidental overwrites. Password reset requires a separate audited procedure.
  const existing=await client.query("SELECT id FROM users WHERE role='super_admin' FOR UPDATE");
  if(existing.rowCount)throw new Error('Super Admin already exists. Credentials were not changed.');
  const created=await client.query(
    "INSERT INTO users(phone,username,display_name,role) VALUES(NULL,$1,'Super Admin','super_admin') RETURNING id",
    [username]
  );
  await client.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[created.rows[0].id,passwordHash]);
  await client.query('COMMIT');
  console.log('Super Admin created successfully. Sign in with the username (not a telephone).');
 }catch(error){await client.query('ROLLBACK');throw error;}
 finally{client.release();}
}catch(error){
 console.error('Provisioning failed:',error instanceof Error?error.message:'Unknown error');
 process.exitCode=1;
}finally{await pool.end();}
