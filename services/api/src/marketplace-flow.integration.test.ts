import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {getPool} from './db.js';

/**
 * SQL contract smoke test. Uses only a disposable PostgreSQL database in CI.
 * Every fixture is created inside a transaction and rolled back.
 * It does NOT replace HTTP authorization tests or live payment verification.
 */
test('regional ownership and draft -> approval -> edit flow',async()=>{
 if(process.env.BQ_TEST_ISOLATED_DB!=='yes'){
  throw new Error('Refusing fixture test outside BQ_TEST_ISOLATED_DB=yes');
 }
 const pool=getPool();
 const db=await pool.connect();
 const suffix=randomBytes(5).toString('hex');
 const phone=n=>'+998'+String(n)+suffix.slice(0,6); // nine digits required below
 const number=(n:number)=>'+998'+n.toString().padStart(3,'0')+(Math.floor(Math.random()*1000000)).toString().padStart(6,'0');
 const phones=[number(100),number(101),number(102),number(103)];
 try{
  await db.query('BEGIN');
  const admins=[] as string[];
  const owners=[] as string[];
  for(let i=0;i<4;i++){
   const role=i<2?'admin':'partner';
   const inserted=await db.query('INSERT INTO users(phone,role,display_name) VALUES($1,$2,$3) RETURNING id',
    [phones[i],role,'Test '+suffix+' '+i]);
   (i<2?admins:owners).push(inserted.rows[0].id);
  }
  const [namangan,samarkand]=['UZB006','UZB007'];
  await db.query(`INSERT INTO admin_territory_assignments
   (admin_id,region_code,assigned_by,can_manage_partners,can_review_applications)
   VALUES($1,$2,$1,true,true),($3,$4,$3,true,true)`,
   [admins[0],namangan,admins[1],samarkand]);
  const partnerA=await db.query(`INSERT INTO partners
   (owner_id,name,kind,city,region_code,service_category,is_active)
   VALUES($1,$2,'store','Namangan',$3,'other',true) RETURNING id`,
   [owners[0],'Fixture shop '+suffix,namangan]);
  const partnerB=await db.query(`INSERT INTO partners
   (owner_id,name,kind,city,region_code,service_category,is_active)
   VALUES($1,$2,'restaurant','Samarkand',$3,'cafe',true) RETURNING id`,
   [owners[1],'Fixture cafe '+suffix,samarkand]);
  const a=partnerA.rows[0].id,b=partnerB.rows[0].id;
  const accessible=async(adminId:string,partnerId:string)=>{
   const r=await db.query(`SELECT 1 FROM partners p WHERE p.id=$1
    AND EXISTS(SELECT 1 FROM admin_territory_assignments t
     WHERE t.admin_id=$2 AND t.region_code=p.region_code
     AND t.revoked_at IS NULL AND t.can_manage_partners=true
     AND (t.district_code IS NULL OR t.district_code=p.district_code))`,[partnerId,adminId]);
   return Boolean(r.rowCount);
  };
  assert.equal(await accessible(admins[0],a),true);
  assert.equal(await accessible(admins[0],b),false);
  assert.equal(await accessible(admins[1],a),false);
  assert.equal(await accessible(admins[1],b),true);

  const owned=await db.query('SELECT id FROM partners WHERE id=$1 AND owner_id=$2',[b,owners[0]]);
  assert.equal(owned.rowCount,0,'Partner A must not own Partner B');

  const created=await db.query(`INSERT INTO partner_offers
   (partner_id,title,description,price_uzs,is_active)
   VALUES($1,'Example offer','Fixture description',15000,false) RETURNING id`,[a]);
  const offerId=created.rows[0].id;
  const visible=async()=>{
   const result=await db.query(`SELECT o.id FROM partner_offers o
     JOIN partners p ON p.id=o.partner_id WHERE o.id=$1 AND o.is_active=true AND p.is_active=true`,[offerId]);
   return Boolean(result.rowCount);
  };
  assert.equal(await visible(),false,'Draft must not be public');
  await db.query('UPDATE partner_offers SET is_active=true WHERE id=$1',[offerId]);
  assert.equal(await visible(),true,'Admin-approved offer is public');
  await db.query('UPDATE partner_offers SET price_uzs=17000,is_active=false WHERE id=$1',[offerId]);
  assert.equal(await visible(),false,'Edited offer must return to review');
  await db.query('UPDATE admin_territory_assignments SET revoked_at=now() WHERE admin_id=$1',[admins[0]]);
  assert.equal(await accessible(admins[0],a),false,'Revoked regional grant must stop access');
 }finally{
  await db.query('ROLLBACK');
  db.release();
  await pool.end();
 }
});
