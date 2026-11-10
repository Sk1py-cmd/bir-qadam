import {NextResponse} from 'next/server';
import {catalogApiConfigured,catalogFetch,validId} from '../../../../lib/catalog-api';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!validId(id))return NextResponse.json({error:'bad_id'},{status:400});
 if(!catalogApiConfigured())return NextResponse.json({data:[],source:'unconfigured'});
 return catalogFetch('v1/partners/'+encodeURIComponent(id)+'/products');
}
