import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { inboundParse } from "./schema";

const connectionString = process.env.DATABASE_URL!;
const isNeon = connectionString.includes("neon.tech");
const isPooler = connectionString.includes("-pooler.");

const queryClient = postgres(connectionString, {
  max: 20,
  ...(isNeon || connectionString.includes("sslmode=require") ? { ssl: "require" as const } : {}),
  ...(isPooler ? { prepare: false } : {}),
});
export const db = drizzle(queryClient, { schema });

export type Database = typeof db;
export { inboundParse };
export * from "./schema";
