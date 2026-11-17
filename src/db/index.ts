import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Conexión a PostgreSQL.
 *
 * En runtime (producción y local con .env) creamos el pool y el cliente
 * Drizzle REALES al importar el módulo. Usar un Proxy aquí rompía las Server
 * Actions con "Error: Connection closed." (HTTP 500): Drizzle depende de la
 * identidad de `this` en sus query builders y un Proxy se la cambia.
 *
 * Si DATABASE_URL no existe (fase de build en Cloud Build/Vercel, donde la
 * variable es un secreto solo de RUNTIME) caemos a un Proxy perezoso que solo
 * se activa si alguien consulta la base. Así el build nunca falla.
 */

const globalForDb = globalThis as typeof globalThis & {
  __lealpassPool?: Pool;
  __lealpassDb?: NodePgDatabase;
};

function needsSsl(url: string): boolean {
  try {
    const { hostname, searchParams } = new URL(url);
    const local = ["localhost", "127.0.0.1", "::1", "postgres", "db"];
    if (local.includes(hostname)) return false;
    if (searchParams.get("sslmode") === "disable") return false;
    return true;
  } catch {
    return false;
  }
}

function buildPool(databaseUrl: string): Pool {
  const pool = new Pool({
    connectionString: databaseUrl,
    // Proveedores gestionados (Supabase, Cloud SQL): canal cifrado obligatorio.
    ssl: needsSsl(databaseUrl) ? { rejectUnauthorized: false } : undefined,
    // Evita "too many connections" con poolers como el de Supabase (PgBouncer).
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
  });

  pool.on("error", (error) => {
    console.error("[db] error del pool de conexiones:", error.message);
  });

  return pool;
}

const databaseUrl = process.env.DATABASE_URL;

/** Pool real, o undefined durante el build sin variables. */
const pool: Pool | undefined = databaseUrl
  ? (globalForDb.__lealpassPool ??= buildPool(databaseUrl))
  : undefined;

/** Cliente Drizzle real, o undefined durante el build sin variables. */
const realDb: NodePgDatabase | undefined = pool
  ? (globalForDb.__lealpassDb ??= drizzle(pool))
  : undefined;

function lazyDb(): NodePgDatabase {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL no está definida. Configúrala en .env o como secreto de App Hosting.",
    );
  }
  if (!globalForDb.__lealpassPool) globalForDb.__lealpassPool = buildPool(url);
  if (!globalForDb.__lealpassDb) {
    globalForDb.__lealpassDb = drizzle(globalForDb.__lealpassPool);
  }
  return globalForDb.__lealpassDb;
}

/**
 * Exporta la instancia que usan toda la app. En runtime es el objeto real de
 * Drizzle (sin Proxy); solo en un build sin variables se envuelve perezoso.
 */
export const db: NodePgDatabase =
  realDb ??
  (new Proxy({} as NodePgDatabase, {
    get(_target, property) {
      const instance = lazyDb();
      const value = (instance as unknown as Record<string | symbol, unknown>)[property];
      return typeof value === "function" ? value.bind(instance) : value;
    },
  }) as NodePgDatabase);

/** Utilidades expuestas para diagnósticos y healthcheck. */
export { pool, needsSsl };
