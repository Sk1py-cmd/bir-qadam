import {NextRequest,NextResponse} from 'next/server';
import {isStoreCategory} from '../../../lib/store-categories';
import {placeFor,placeLabel,latinToCyrillic} from '../../../lib/uzbekistan-locations';
import {pool} from '../../../lib/admin-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){
 const url=request.nextUrl.searchParams;
 const q=(url.get('q')??'').trim(),city=(url.get('city')??'').trim(),category=(url.get('category')??'').trim(),kind=(url.get('kind')??'').trim();
 const region=(url.get('region')??'').trim();
 if(region&&!/^UZB(?:00[1-9]|01[0-4])$/.test(region))return fail(400,'Invalid region');
 const placeId=(url.get('place')??'').trim();
 const place=placeId?placeFor(placeId):null;
 if(placeId&&(!place||(region&&place.region!==region)))return fail(400,'Invalid place');
 const resolvedRegion=region||place?.region||'';
 // The existing partner schema stores a free-text city/address field, not a verified
 // district ID. Match known Uzbek/English/Russian spellings, without claiming geocoding precision.
 const searchNames=place?Array.from(new Set([
  place.uz,place.uz.replace(/\s+shahri$/i,''),place.en,place.en.replace(/\s+city$/i,''),
  placeLabel(place,'ru').replace(/\s+район$/i,''),latinToCyrillic(place.uz.replace(/\s+shahri$/i,''))
 ].filter(Boolean))):[];
 const placePatterns=searchNames.map(name=>'%'+name.replace(/[%_\\]/g,'\\ const region=(url.get('region')??'').trim();
 if(region&&!/^UZB(?:00[1-9]|01[0-4])$/.test(region))return fail(400,'Invalid region');')+'%');
 const department=url.get('store_category')??'';
 if(department&&(kind!=='store'||!isStoreCategory(department)))return fail(400,'Invalid store category');
 const rawOffset=url.get('offset')??'0';
 if(q.length>100||city.length>100||category.length>60||kind.length>30||!/^(0|[1-9][0-9]{0,4})$/.test(rawOffset)||Number(rawOffset)>10000)
  return fail(400,'Invalid filters');
 if(kind&&!['store','restaurant','hotel','service'].includes(kind))return fail(400,'Invalid kind');
 try{
  const result=await pool().query(`SELECT p.id,p.name,p.kind,p.store_categories,p.service_category AS category,p.city,p.address,p.region_code AS "regionCode",p.description,
    COALESCE((SELECT '/api/market/partners/'||p.id::text||'/media/'||m.id::text
      FROM partner_media m WHERE m.partner_id=p.id AND m.role='cover' LIMIT 1),
      CASE WHEN ph.partner_id IS NOT NULL THEN '/api/market/partners/'||p.id::text||'/photo' ELSE p.photo_url END) AS "photoUrl",
    (SELECT '/api/market/partners/'||p.id::text||'/media/'||m.id::text
      FROM partner_media m WHERE m.partner_id=p.id AND m.role='logo' LIMIT 1) AS "logoUrl",p.public_phone AS "publicPhone"
    FROM partners p LEFT JOIN partner_profile_photos ph ON ph.partner_id=p.id WHERE p.is_active=true
    AND ($1::text='' OR p.kind=$1)
    AND ($2::text='' OR p.service_category=$2)
    AND ($3::text='' OR p.city ILIKE '%'||$3||'%')
    AND ($4::text='' OR p.name ILIKE '%'||$4||'%' OR p.description ILIKE '%'||$4||'%')
    AND ($5::text='' OR p.region_code=$5)
    AND ($7::text='' OR $7=ANY(p.store_categories))
    AND ($8::boolean=false OR p.city ILIKE ANY($9::text[]))
    ORDER BY p.created_at DESC,p.id DESC LIMIT 25 OFFSET $6::int`,
    [kind,category,city,q,resolvedRegion,Number(rawOffset),department,Boolean(place),placePatterns]);
  return NextResponse.json({data:result.rows.slice(0,24),has_more:result.rows.length>24},
   {headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503,'Catalog temporarily unavailable');}
}
