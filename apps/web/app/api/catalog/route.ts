import {NextRequest,NextResponse} from 'next/server';
import {catalogFetch} from '../../lib/catalog-api';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const params=request.nextUrl.searchParams;
 const kind=params.get('kind')??'';
 if(kind&&!['store','restaurant'].includes(kind))return NextResponse.json({error:'bad_kind'},{status:400});
 const city=(params.get('city')??'').trim();
 const q=(params.get('q')??'').trim();
 const rawOffset=params.get('offset')??'0';
 if(city.length>100||q.length>100||!/^(0|[1-9][0-9]{0,4})$/.test(rawOffset)||Number(rawOffset)>10000)
  return NextResponse.json({error:'bad_filters'},{status:400});
 const p=new URLSearchParams({limit:'24',offset:rawOffset,scope:'commerce'});
 if(kind)p.set('kind',kind);
 if(city)p.set('city',city);
 if(q)p.set('q',q);
 return catalogFetch('v1/partners?'+p);
}
