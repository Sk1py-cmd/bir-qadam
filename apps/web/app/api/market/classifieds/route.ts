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
  const photoSelect=process.env.BQ_CUSTOMER_CLASSIFIEDS_ENABLED==='true' ? `COALESCE((SELECT json_agg(json_build_object('id',m.id::text,'url',
     '/api/market/classifieds/'||a.id::text||'/media/'||m.id::text) ORDER BY m.position)
      FROM classified_ad_media m WHERE m.ad_id=a.id),'[]'::json)` : "'[]'::json";
  const rows=await pool().query(`SELECT a.id,a.title,a.description,a.category,a.city,a.contact_phone AS phone,
    a.price_uzs::text AS price,a.created_at AS "createdAt",
    ${photoSelect} AS photos
    FROM classified_ads a WHERE a.status='approved'
    AND ($1::text='' OR a.category=$1)
    AND ($2::text='' OR a.city ILIKE '%'||$2||'%')
    AND ($3::text='' OR a.title ILIKE '%'||$3||'%' OR a.description ILIKE '%'||$3||'%')
    ORDER BY a.created_at DESC,a.id DESC LIMIT 25 OFFSET $4::int`,[category,city,q,Number(offset)]);
  return NextResponse.json({data:rows.rows.slice(0,24),has_more:rows.rows.length>24},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
