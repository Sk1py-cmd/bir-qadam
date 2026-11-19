import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {pool} from '../../../../../lib/admin-server';
import {partnerFromToken, PARTNER_COOKIE} from '../../../../../lib/partner-auth';
import {recordId} from '../../../../../lib/marketplace-validation';
import {validateImage} from '../../../../../lib/market-media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = {params: Promise<{id: string}>};
const headers = {'Cache-Control': 'private, no-store'};
const reply = (data: unknown, status=200) => NextResponse.json(data,{status,headers});
const price = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const edit = z.discriminatedUnion('action', [
  z.object({action:z.literal('price'), id:recordId, price}).strict(),
  z.object({action:z.literal('withdraw'), id:recordId}).strict(),
]);

async function handle(request: NextRequest, context: Context) {
  if (process.env.BQ_PARTNER_PORTAL_ENABLED !== 'true') return reply({error:'disabled'},503);
  const write = request.method !== 'GET';
  if (write && (request.headers.get('origin') !== request.nextUrl.origin || request.headers.get('x-bq-partner') !== '1')) return reply({error:'origin'},403);
  const {id} = await context.params;
  if (!recordId.safeParse(id).success) return reply({error:'invalid_store'},400);
  const token = request.cookies.get(PARTNER_COOKIE)?.value;
  if (!token) return reply({error:'verification_required'},401);
  const client = await pool().connect();
  try {
    const owner = await partnerFromToken(client,token);
    if (!owner) return reply({error:'verification_required'},401);
    await client.query('BEGIN');
    const store = await client.query("SELECT id FROM partners WHERE id=$1 AND owner_id=$2 AND kind IN ('store','restaurant') AND is_active=true FOR SHARE",[id,owner.id]);
    if (!store.rowCount) return reply({error:'store_unavailable'},404);
    if (!write) {
      const items = await client.query('SELECT id,title,price_uzs::text AS price,is_active AS active FROM partner_offers WHERE partner_id=$1 ORDER BY created_at DESC,id DESC',[id]);
      return reply({offers:items.rows});
    }
    let offerId: string, event: string;
    if (request.method === 'POST') {
      if (Number(request.headers.get('content-length')) > 1100000) return reply({error:'image_size'},413);
      const form = await request.formData().catch(()=>null);
      const title = z.string().trim().min(2).max(120).safeParse(form?.get('title'));
      const raw = form?.get('price');
      const amount = price.safeParse(typeof raw==='string' && /^\d+$/.test(raw) ? Number(raw) : null);
      const photo = form?.get('photo');
      if (!title.success || !amount.success || !(photo instanceof File)) return reply({error:'invalid_product'},400);
      const image = await validateImage(photo).catch(()=>null);
      if (!image) return reply({error:'invalid_image'},400);
      const result = await client.query('INSERT INTO partner_offers(partner_id,title,price_uzs,is_active) VALUES($1,$2,$3,false) RETURNING id',[id,title.data,amount.data]);
      offerId = result.rows[0].id;
      await client.query('INSERT INTO partner_offer_media(offer_id,position,content_type,body) VALUES($1,0,$2,$3)',[offerId,image.mime,image.body]);
      event = 'created';
    } else {
      const parsed=edit.safeParse(await request.json().catch(()=>null));
      if (!parsed.success) return reply({error:'invalid_action'},400);
      const x=parsed.data;
      const result = x.action==='price'
        ? await client.query('UPDATE partner_offers SET price_uzs=$3,is_active=false,updated_at=now() WHERE id=$1 AND partner_id=$2',[x.id,id,x.price])
        : await client.query('UPDATE partner_offers SET is_active=false,updated_at=now() WHERE id=$1 AND partner_id=$2',[x.id,id]);
      if (!result.rowCount) return reply({error:'product_unavailable'},404);
      offerId=x.id;
      event=x.action==='price'?'updated':'disabled';
    }
    await client.query('INSERT INTO partner_offer_admin_events(offer_id,actor_id,action) VALUES($1,$2,$3)',[offerId,owner.id,event]);
    await client.query('COMMIT');
    return reply({id:offerId},request.method==='POST'?201:200);
  } finally {
    await client.query('ROLLBACK').finally(()=>client.release());
  }
}

async function route(request: NextRequest, context: Context) {
  try {return await handle(request, context);}
  catch {return reply({error:'catalog_unavailable'},503);}
}
export {route as GET, route as POST, route as PATCH};
