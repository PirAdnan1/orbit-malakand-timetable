import { readFileSync, existsSync } from 'fs';
// Tiny .env loader. Handles Windows line endings (CRLF), quotes, spaces and comments.
if (existsSync('.env')) {
  for (const raw of readFileSync('.env', 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = raw.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || raw.trim().startsWith('#')) continue;
    let v = m[2];
    if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}
if (!process.env.DATABASE_URL) {
  console.error('\nDATABASE_URL is not set. Create a file named .env in this folder (not .env.txt) with a line like:\nDATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/orbit\n');
  process.exit(1);
}
