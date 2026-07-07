import {defineConfig} from 'drizzle-kit';

export default defineConfig({
    out: './drizzle/migrations',
    schema: './drizzle/schema.ts',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL!,
    },
});