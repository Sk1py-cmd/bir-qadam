import {NextRequest,NextResponse} from 'next/server';
import {timingSafeEqual} from 'node:crypto';
import {checkPartnerTermDeadlines} from '../../../lib/partner-term-reminders';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 const configured=process.env.CRON_SECRET;
 if(process.env.BQ_TERM_REMINDERS_ENABLED!=='true'||!configured||configured.length<24)
  return NextResponse.json({error:'Scheduler not enabled'},{status:503});
 const token=req.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 const a=Buffer.from(configured),b=Buffer.from(token);
 if(a.length!==b.length||!timingSafeEqual(a,b))
  return NextResponse.json({error:'Unauthorized'},{status:401});
 try{return NextResponse.json({ok:true,inserted:await checkPartnerTermDeadlines()},{headers:{'Cache-Control':'no-store'}})}
 catch{return NextResponse.json({error:'Scheduler unavailable'},{status:503})}
}
