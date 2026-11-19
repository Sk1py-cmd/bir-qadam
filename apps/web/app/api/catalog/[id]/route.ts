import {NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
import {validId} from '../../../lib/catalog-api';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!validId(id))return NextResponse.json({error:'bad_id'},{status:400});
 try{
  const result=await pool().query(`SELECT id,name,kind,city,address,store_categories
   FROM partners WHERE id=$1 AND is_active=true AND kind IN ('store','restaurant') LIMIT 1`,[id]);
  if(!result.rowCount)return NextResponse.json({error:'not_found'},{status:404});
  return NextResponse.json({data:result.rows[0],source:'live'},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'catalog_unavailable'},{status:503})}
}
