import {NextRequest,NextResponse} from 'next/server';
import {pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const url=request.nextUrl.searchParams;
 const q=(url.get('q')??'').trim(),city=(url.get('city')??'').trim(),category=(url.get('category')??'').trim(),kind=(url.get('kind')??'').trim();
 const rawOffset=url.get('offset')??'0';
 if(q.length>100||city.length>100||category.length>60||kind.length>30||!/^(0|[1-9][0-9]{0,4})$/.test(rawOffset)||Number(rawOffset)>10000)
  return fail(400,'Invalid filters');
 if(kind&&!['store','restaurant','hotel','service'].includes(kind))return fail(400,'Invalid kind');
 try{
  const result=await pool().query(`SELECT id,name,kind,service_category AS category,city,address,description,
    photo_url AS "photoUrl",public_phone AS "publicPhone"
    FROM partners WHERE is_active=true
    AND ($1::text='' OR kind=$1)
    AND ($2::text='' OR service_category=$2)
    AND ($3::text='' OR city ILIKE '%'||$3||'%')
    AND ($4::text='' OR name ILIKE '%'||$4||'%' OR description ILIKE '%'||$4||'%')
    ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET $5::int`,
    [kind,category,city,q,Number(rawOffset)]);
  return NextResponse.json({data:result.rows.slice(0,24),has_more:result.rows.length>24},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
