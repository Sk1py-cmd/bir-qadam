import Fastify from 'fastify';
import cors from '@fastify/cors';
import { z } from 'zod';
import { getPool } from './db.js';
const app = Fastify({ logger: true });
const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000').split(',').map(s=>s.trim()).filter(Boolean);
await app.register(cors, { origin: origins });
app.get('/health', async () => ({ status: 'ok', service: 'bir-qadam-api' }));
app.get('/ready', async (_req, reply) => {
 try { await getPool().query('SELECT 1'); return { status: 'ready' }; }
 catch { return reply.code(503).send({ status: 'unavailable' }); }
});
const filterSchema = z.object({
 city: z.string().trim().min(1).max(100).optional(),
 kind: z.enum(['restaurant','store','hotel','service']).optional(),
 store_category: z.enum(['clothing','electronics','furniture','home','groceries','beauty','kids','auto','flowers','other']).optional(),
 q: z.string().trim().max(100).optional(),
 scope: z.enum(['commerce']).optional(),
 limit: z.coerce.number().int().min(1).max(50).default(24),
 offset: z.coerce.number().int().min(0).max(10000).default(0)
});
app.get('/v1/partners', async (request, reply) => {
 const parsed = filterSchema.safeParse(request.query);
 if (!parsed.success) return reply.code(400).send({ error: 'Invalid query parameters' });
 const {city,kind,q,scope,limit,offset,store_category} = parsed.data;
 if(store_category&&kind!=='store')return reply.code(400).send({error:'store_category requires kind=store'});
 try {
  const result = await getPool().query(
   `SELECT id,name,kind,city,address,store_categories FROM partners
    WHERE is_active=true
    AND ($1::text IS NULL OR city ILIKE $1)
    AND ($2::text IS NULL OR kind=$2)
    AND ($3::text IS NULL OR POSITION(LOWER($3) IN LOWER(name))>0)
    AND ($4::text IS NULL OR kind IN ('store','restaurant'))
    AND ($5::text IS NULL OR (kind='store' AND store_categories @> ARRAY[$5::text]))
    ORDER BY name,id LIMIT $6 OFFSET $7`,
   [city ?? null,kind ?? null,q || null,scope ?? null,store_category ?? null,limit+1,offset]
  );
  return {data:result.rows.slice(0,limit),has_more:result.rows.length>limit};
 } catch(error) { request.log.error(error); return reply.code(503).send({error:'Service unavailable'}); }
});
app.get('/v1/partners/:id', async (request, reply) => {
 const id=z.string().uuid().safeParse((request.params as {id:string}).id);
 if(!id.success)return reply.code(400).send({error:'Invalid partner id'});
 try{
  const result=await getPool().query('SELECT id,name,kind,city,address,store_categories FROM partners WHERE id=$1 AND is_active=true LIMIT 1',[id.data]);
  if(!result.rowCount)return reply.code(404).send({error:'Partner not found'});
  return {data:result.rows[0]};
 }catch(error){request.log.error(error);return reply.code(503).send({error:'Service unavailable'});}
});
app.get('/v1/partners/:id/products', async (request,reply) => {
 const id = z.string().uuid().safeParse((request.params as {id:string}).id);
 if (!id.success) return reply.code(400).send({error:'Invalid partner id'});
 try {
  const result = await getPool().query('SELECT p.id,p.name,p.description,p.price_uzs::text AS price_uzs FROM products p JOIN partners x ON x.id=p.partner_id WHERE p.partner_id=$1 AND p.is_available=true AND x.is_active=true ORDER BY p.name LIMIT 100',[id.data]);
  return {data:result.rows};
 } catch(error) { request.log.error(error); return reply.code(503).send({error:'Service unavailable'}); }
});
// No public writes until authentication, role authorization and validation are implemented.
await app.listen({port:Number(process.env.PORT ?? 4000),host:process.env.HOST ?? '127.0.0.1'});
