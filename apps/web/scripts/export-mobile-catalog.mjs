// Export only public catalog handlers for the standalone Android staging API.
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('../', import.meta.url));
const out = await mkdtemp(join(tmpdir(), 'bir-qadam-catalog-'));
const source = JSON.parse(await readFile(join(web, 'package.json'), 'utf8'));
const handlers = [
  "app/api/market/partners/route.ts",
  "app/api/market/partners/[id]/route.ts",
  "app/api/market/partners/[id]/media/[mediaId]/route.ts",
  "app/api/market/partners/[id]/photo/route.ts",
  "app/api/market/offers/[offerId]/media/[mediaId]/route.ts",
  "app/api/market/classifieds/route.ts",
  "app/api/checkout/offer-quote/route.ts",
  "app/lib/offer-quote.mjs",
  "app/lib/offer-quote.d.mts",
  "app/lib/store-categories.ts",
  "app/lib/marketplace-validation.ts"
];
for (const file of handlers) {
  await mkdir(dirname(join(out, file)), { recursive: true });
  await copyFile(join(web, file), join(out, file));
}
const deps = ['next','react','react-dom','pg','zod'];
await writeFile(join(out, 'package.json'), JSON.stringify({
  name: 'bir-qadam-catalog-staging', private: true, scripts: {build: 'next build'},
  dependencies: Object.fromEntries(deps.map(name => [name, source.dependencies[name]])),
  devDependencies: source.devDependencies
}, null, 2));
await writeFile(join(out, 'app/lib/admin-server.ts'), "import {Pool} from 'pg';\nlet reader: Pool | undefined;\nexport function pool() {\n  if (reader) return reader;\n  const connectionString = process.env.DATABASE_URL;\n  if (!connectionString) throw new Error('Catalog connection missing');\n  const url = new URL(connectionString);\n  if (url.username !== 'bq_mobile_catalog_ro' || url.pathname !== '/birqadam_preview') throw new Error('Unexpected catalog database');\n  reader = new Pool({connectionString, max: 2, connectionTimeoutMillis: 8000});\n  return reader;\n}\n");
console.log(out);
