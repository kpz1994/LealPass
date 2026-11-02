import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Conexión a PostgreSQL con inicialización PEREZOSA (lazy).
 *
 * ¿Por qué? Durante el build (Cloud Build de Firebase, Vercel, etc.) Next.js
 * importa los módulos para recolectar los datos de las páginas, pero no
 * ejecuta consultas. Si creábamos el Pool al cargar el módulo, el build
 * fallaba con "DATABASE_URL is required" aunque la variable estuviera
 * correctamente configurada como secreto solo de RUNTIME.
 *
 * Con este enfoque la cadena de conexión solo se lee la primera vez que se
 * hace una consulta real.
 */

const globalForDb = globalThis as typeof globalThis & {
  __lealpassPool?: Pool;
  __lealpassDb?: NodePgDatabase;
};

/**
 * Detecta si la conexión necesita SSL.
 * - Local (localhost / 127.0.0.1 / socket interno) nunca usa SSL.
 * - Proveedores gestionados (Supabase, Neon, Cloud SQL, Railway) sí lo requieren.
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
    // Cadena sin formato URL (por ejemplo un socket de Unix): sin SSL.
    return false;
  }
}

export function getPool(): Pool {
  if (globalForDb.__lealpassPool) return globalForDb.__lealpassPool;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL no está definida. Configúrala en tu .env local o como " +
        "secreto de App Hosting (lealpass-database-url).",
    );
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    // En proveedores gestionados el certificado es público pero el canal debe ir cifrado.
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

  globalForDb.__lealpassPool = pool;
  return pool;
}

/**
 * Cliente Drizzle. Es un Proxy que crea la conexión real solo cuando se usa
 * por primera vez, de modo que importarlo nunca lanza error.
 */
export const db: NodePgDatabase = new Proxy({} as NodePgDatabase, {
  get(_target, property, receiver) {
    if (!globalForDb.__lealpassDb) {
      globalForDb.__lealpassDb = drizzle(getPool());
    }
    const instance = globalForDb.__lealpassDb;
    const value = Reflect.get(instance as object, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
