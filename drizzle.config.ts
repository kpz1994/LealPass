import "dotenv/config";
import type { Config } from "drizzle-kit";

/**
 * Configuración de Drizzle Kit para migraciones (`npx drizzle-kit push`).
 *
 * Lee DATABASE_URL del entorno (.env local). Si no existe, usa la conexión
 * local de desarrollo para que el proyecto arranque sin configuración extra.
 *
 * Para apuntar a Supabase durante una migración:
 *   DATABASE_URL="postgresql://...:5432/postgres" npx drizzle-kit push
 */
const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@127.0.0.1:5432/app_db";

export default {
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: connectionString },
} satisfies Config;
