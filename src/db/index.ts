import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

/**
 * Detecta si la conexión necesita SSL.
 * - Local (localhost / 127.0.0.1) nunca usa SSL.
 * - Proveedores gestionados (Supabase, Neon, Railway) sí lo requieren.
 */
function needsSsl(url: string): boolean {
  try {
    const { hostname, searchParams } = new URL(url);
    const local = ["localhost", "127.0.0.1", "::1", "postgres", "db"];
    if (local.includes(hostname)) return false;
    const mode = searchParams.get("sslmode");
    if (mode === "disable") return false;
    return true;
  } catch {
    return false;
  }
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    // En proveedores gestionados el certificado es público pero el canal debe ser cifrado.
    ssl: needsSsl(databaseUrl) ? { rejectUnauthorized: false } : undefined,
    // Evita "too many connections" en poolers como el de Supabase (PgBouncer).
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
    allowExitOnIdle: false,
  });

pool.on("error", (error) => {
  console.error("[db] error inesperado en el pool de conexiones:", error.message);
});

export const db = drizzle(pool);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}
