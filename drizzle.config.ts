import { defineConfig } from 'drizzle-kit';
import './scripts/env';
export default defineConfig({ dialect: 'postgresql', schema: './db/schema.ts', out: './drizzle', dbCredentials: { url: process.env.DATABASE_URL! } });
