// Applies schema.sql to the database. Safe to re-run.   npm run migrate
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pool } from './db.js';

const sql = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql'), 'utf8');
await pool.query(sql);
console.log('✅ Schema applied.');
await pool.end();
