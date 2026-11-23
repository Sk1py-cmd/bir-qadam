import {NextRequest,NextResponse} from 'next/server';
import {ADMIN_COOKIE,adminFromToken,csrfSafe,pool} from '../../../../../lib/admin-server';
import {canManagePartner,holdAdminTerritoryPermission} from '../../../../../lib/admin-access';
import {MAX_UPLOAD_BYTES,readMedia} from '../../../../../lib/market-media';
import {recordId} from '../../../../../lib/marketplace-validation';
export const runtime='nodejs';export const dynamic='force-dynamic';
type C={params:Promise<{id:string}>};
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:NextRequest,ctx:C){
 const {id}=await ctx.params;
 if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return fail(401,'unauthorized');
  if(!await canManagePartner(admin,id))return fail(403,'Region not assigned');
  const result=await pool().query(`SELECT id,role,position,
   '/api/admin/partners/'||partner_id::text||'/media/'||id::text AS url FROM partner_media
   WHERE partner_id=$1 ORDER BY role,position`,[id]);
  return NextResponse.json({data:result.rows},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'unavailable')}
}
export async function PUT(req:NextRequest,ctx:C){
 if(!csrfSafe(req))return fail(403,'origin');
 const {id}=await ctx.params;if(!recordId.safeParse(id).success)return fail(400,'invalid_id');
 if(Number(req.headers.get('content-length')||0)>MAX_UPLOAD_BYTES)return fail(413,'too_large');
 const form=await req.formData().catch(()=>null);if(!form)return fail(400,'invalid_form');
 let newItems:Awaited<ReturnType<typeof readMedia>>;
 try{newItems=await readMedia(form)}catch{return fail(400,'invalid_photos')}
 let order:Record<string,string[]>;
 try{
  const raw=form.get('order');const parsed=typeof raw==='string'?JSON.parse(raw):null;
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('invalid');
  const keys=['logo','cover','gallery'];if(Object.keys(parsed).some(k=>!keys.includes(k)))throw Error('invalid');
  order={logo:parsed.logo||[],cover:parsed.cover||[],gallery:parsed.gallery||[]};
  if(Object.values(order).some(a=>!Array.isArray(a)||a.some(x=>typeof x!=='string'||x.length>80)||new Set(a).size!==a.length))throw Error('invalid');
  if(order.logo.length>1||order.cover.length>1||order.gallery.length>6)throw Error('invalid');
  const tokens=Object.values(order).flat().filter(k=>k.startsWith('new:'));
  const expected=newItems.map(m=>'new:'+m.role+':'+m.position);
  if(tokens.length!==newItems.length||new Set(tokens).size!==newItems.length||tokens.some(k=>!expected.includes(k)))throw Error('invalid');
 }catch{return fail(400,'invalid_order')}
 try{
  const admin=await adminFromToken(req.cookies.get(ADMIN_COOKIE)?.value);if(!admin)return fail(401,'unauthorized');
  if(!await canManagePartner(admin,id))return fail(403,'Region not assigned');
  const db=await pool().connect();
  try{
   await db.query('BEGIN');
   const partner=await db.query('SELECT id,region_code,district_code FROM partners WHERE id=$1 FOR UPDATE',[id]);
   if(!partner.rowCount){await db.query('ROLLBACK');return fail(404,'not_found')}
   if(!await holdAdminTerritoryPermission(db,admin,'partners',partner.rows[0].region_code,partner.rows[0].district_code)){
    await db.query('ROLLBACK');return fail(403,'Region not assigned');
   }
   const old=await db.query('SELECT id,role,content_type,body FROM partner_media WHERE partner_id=$1',[id]);
   const previous=new Map<string,{role:string;mime:string;body:Buffer}>(old.rows.map(row=>[row.id,{role:row.role,mime:row.content_type,body:row.body}]));
   const next:{role:string;position:number;mime:string;body:Buffer}[]=[];
   for(const role of ['logo','cover','gallery']){
    for(const [position,key] of order[role].entries()){
     if(key.startsWith('new:')){
      const entry=newItems.find(m=>'new:'+m.role+':'+m.position===key);
      if(!entry||entry.role!==role){await db.query('ROLLBACK');return fail(400,'invalid_new_reference')}
      next.push({role,position,mime:entry.image.mime,body:entry.image.body});
     }else{
      const prior=previous.get(key);
      if(!prior||prior.role!==role){await db.query('ROLLBACK');return fail(400,'invalid_old_reference')}
      next.push({role,position,mime:prior.mime,body:prior.body});
     }
    }
   }
   await db.query('DELETE FROM partner_media WHERE partner_id=$1',[id]);
   for(const image of next)await db.query('INSERT INTO partner_media(partner_id,role,position,content_type,body) VALUES($1,$2,$3,$4,$5)',[id,image.role,image.position,image.mime,image.body]);
   await db.query('UPDATE partners SET is_active=false WHERE id=$1',[id]);
   await db.query("INSERT INTO partner_admin_events(partner_id,actor_id,action) VALUES($1,$2,'updated')",[id,admin.id]);
   await db.query('COMMIT');return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{await db.query('ROLLBACK').catch(()=>{});return fail(503,'unavailable')}finally{db.release()}
 }catch{return fail(503,'unavailable')}
}
