// One-time Super Admin provisioning. Run only in a trusted terminal with DATABASE_URL set.
// Passwords are never sent in chat or logged. Credentials are stored using a salted scrypt hash.
import {randomBytes,scryptSync} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import pg from 'pg';

const databaseUrl=process.env.DATABASE_URL;
const validName=/^[a-z][a-z0-9_.-]{3,31}$/;
if(!databaseUrl){
 console.error('DATABASE_URL is missing. Set the private Neon connection string in your local terminal; never share it in chat.');
 process.exit(1);
}

async function hiddenPassword(prompt){
 if(!process.stdin.isTTY||!process.stdin.setRawMode)throw new Error('Run this command in an interactive terminal');
 return new Promise((resolve,reject)=>{
  let value='';
  process.stdout.write(prompt);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  const done=(error)=>{
   process.stdin.removeListener('data',onKey);
   process.stdin.setRawMode(false);
   process.stdin.pause();
   process.stdout.write('\n');
   if(error)reject(error);else resolve(value);
  };
  const onKey=chunk=>{
   const input=chunk.toString('utf8');
   if(input==='\u0003')return done(new Error('Cancelled'));
   if(input==='\r'||input==='\n')return done();
   if(input==='\u007f'||input==='\b'){value=value.slice(0,-1);return}
   // No echo, including when a password manager pastes a value.
   value+=input.replace(/[\x00-\x1f\x7f]/g,'');
   if(value.length>256)value=value.slice(0,256);
  };
  process.stdin.on('data',onKey);
 });
}

let username=process.env.SUPER_ADMIN_LOGIN?.trim().toLowerCase();
if(!username){
 if(!process.stdin.isTTY)throw new Error('Set SUPER_ADMIN_LOGIN or use an interactive terminal');
 const ui=createInterface({input:process.stdin,output:process.stdout});
 try{username=(await ui.question('Choose Super Admin login (4–32 lowercase letters/numbers): ')).trim().toLowerCase()}
 finally{ui.close()}
}
if(!username||!validName.test(username)){
 console.error('Invalid login: 4–32 characters, start with a letter; lowercase letters, digits, _ . - only.');
 process.exit(1);
}

let password=process.env.SUPER_ADMIN_PASSWORD;
delete process.env.SUPER_ADMIN_PASSWORD;
if(!password){
 password=await hiddenPassword('Choose a unique password (16–256 characters, hidden): ');
 const confirm=await hiddenPassword('Repeat password (hidden): ');
 if(password!==confirm){
  console.error('Passwords do not match. No account was created.');
  process.exit(1);
 }
}
if(password.length<16||password.length>256||password.toLowerCase()===username){
 console.error('Choose a different password with 16–256 characters. No account was created.');
 process.exit(1);
}
const salt=randomBytes(16);
const hash='scrypt-v1:'+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex');
password=''; // Clear the reference as soon as the derived hash is available.

const pool=new pg.Pool({connectionString:databaseUrl,max:1});
try{
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  const existing=await client.query("SELECT id FROM users WHERE role='super_admin' FOR UPDATE");
  if(existing.rowCount)throw new Error('Super Admin already exists. No credentials were changed.');
  const created=await client.query(
   "INSERT INTO users(phone,username,display_name,role) VALUES(NULL,$1,'Super Admin','super_admin') RETURNING id",
   [username]
  );
  await client.query('INSERT INTO admin_credentials(user_id,password_hash) VALUES($1,$2)',[created.rows[0].id,hash]);
  await client.query('COMMIT');
  console.log('Super Admin created. Open /admin/login and sign in with your login and password.');
 }catch(error){await client.query('ROLLBACK');throw error}
 finally{client.release()}
}catch(error){
 console.error('Provisioning failed:',error instanceof Error?error.message:'Unknown error');
 process.exitCode=1;
}finally{await pool.end()}
