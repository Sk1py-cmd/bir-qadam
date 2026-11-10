import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getPool } from './db.js';
const sql = await readFile(fileURLToPath(new URL('../sql/001_initial.sql', import.meta.url)), 'utf8');
const pool = getPool();
try { await pool.query(sql); console.log('Database schema applied'); }
finally { await pool.end(); }
