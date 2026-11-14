import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const url=request.nextUrl.searchParams;
 const q=(url.get('q')??'').trim(),city=(url.get('city')??'').trim(),category=(url.get('category')??'').trim();
 const offset=url.get('offset')??'0';
 if(q.length>100||city.length>100||category.length>40||!/^(0|[1-9][0-9]{0,4})$/.test(offset)||Number(offset)>10000)
  return fail(400,'Invalid filters');
 if(category&&!['items','services','jobs','property','vehicles','other'].includes(category))return fail(400,'Invalid category');
 try{
  const rows=await pool().query(`SELECT id,title,description,category,city,contact_phone AS phone,
    price_uzs::text AS price,created_at AS "createdAt"
    FROM classified_ads WHERE status='approved'
    AND ($1::text='' OR category=$1)
    AND ($2::text='' OR city ILIKE '%'||$2||'%')
    AND ($3::text='' OR title ILIKE '%'||$3||'%' OR description ILIKE '%'||$3||'%')
    ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET $4::int`,[category,city,q,Number(offset)]);
  return NextResponse.json({data:rows.rows.slice(0,24),has_more:rows.rows.length>24},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
