import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../lib/admin-server';
import {isStoreCategory} from '../../lib/store-categories';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const p=request.nextUrl.searchParams;
 const kind=p.get('kind')||'',category=p.get('store_category')||'';
 const city=(p.get('city')||'').trim(),q=(p.get('q')||'').trim(),rawOffset=p.get('offset')||'0';
 if(kind&&!['store','restaurant'].includes(kind))return fail(400,'bad_kind');
 if(category&&(!isStoreCategory(category)||kind!=='store'))return fail(400,'bad_store_category');
 if(city.length>100||q.length>100||!/^(0|[1-9][0-9]{0,4})$/.test(rawOffset)||Number(rawOffset)>10000)return fail(400,'bad_filters');
 try{
  const result=await pool().query(`SELECT id,name,kind,city,address,store_categories
   FROM partners WHERE is_active=true AND kind IN ('store','restaurant')
    AND ($1::text='' OR kind=$1)
    AND ($2::text='' OR city ILIKE '%'||$2||'%')
    AND ($3::text='' OR name ILIKE '%'||$3||'%')
    AND ($4::text='' OR store_categories @> ARRAY[$4::text])
   ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET $5::int`,
   [kind,city,q,category,Number(rawOffset)]);
  return NextResponse.json({data:result.rows.slice(0,24),has_more:result.rows.length>24,source:'live'},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable')}
}
