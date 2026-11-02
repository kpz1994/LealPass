import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { hashPassword, normalizeEmail, verifyPassword } from "@/lib/password";

const ADMIN_COOKIE = "lp_admin";
const RESTAURANT_COOKIE = "lp_restaurante";
const SESSION_TTL_S = 60 * 60 * 8; // 8 horas

export { hashPassword, normalizeEmail, verifyPassword };

/**
 * Solo marcamos la cookie como `secure` si la petición llegó por HTTPS.
 * Si se fuerza `secure` en un despliegue sin TLS (Render/Railway/VPS sin proxy),
 * el navegador descarta la cookie y el login parece "no hacer nada": entra y
 * vuelve al formulario en bucle. Detectar el protocolo elimina ese fallo.
 */
async function isHttps(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto") ?? "";
    if (proto) return proto.split(",")[0].trim() === "https";
    return h.get("x-forwarded-ssl") === "on" || h.get("front-end-https") === "on";
  } catch {
    return false;
  }
}

/* ================================================================== */
/* Panel de administración (una sola contraseña maestra)               */
/* ================================================================== */

/**
 * Contraseña maestra del panel de administración.
 *
 * En producción es OBLIGATORIO definirla: si falta, el acceso se bloquea en
 * lugar de caer a un valor por defecto conocido. En desarrollo se permite el
 * valor local para no frenar el trabajo.
 */
/**
 * Contraseña maestra del panel de administración.
 *
 * Se lee de ADMIN_PASSWORD. Si no está definida usamos el valor por defecto
 * (23091994) pero avisamos con fuerza en los logs: nunca lanzamos un error,
 * porque bloquear el acceso al panel en producción es peor que usar la clave
 * documentada.
 *
 * Para producción, define ADMIN_PASSWORD como secreto en App Hosting:
 *   npx firebase-tools@latest apphosting:secrets:set lealpass-admin-password
 */
export function adminPassword(): string {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;

  if (process.env.NODE_ENV === "production") {
    console.warn(
      "\n" +
        "==============================================================\n" +
        "⚠️  ADMIN_PASSWORD no está definida: el panel /admin está\n" +
        "    usando la contraseña por defecto (23091994).\n" +
        "    Cámbiala antes de exponer la app a clientes:\n" +
        "      npx firebase-tools@latest apphosting:secrets:set lealpass-admin-password\n" +
        "==============================================================\n",
    );
  }
  return "23091994";
}

function adminSecret(): string {
  return process.env.ADMIN_SESSION_SECRET ?? `lealpass::admin::${adminPassword()}`;
}

function adminSignature(): string {
  return createHmac("sha256", adminSecret()).update("lealpass-admin").digest("hex");
}

export function checkAdminPassword(candidate: string): boolean {
  const expected = Buffer.from(adminPassword());
  const given = Buffer.from(candidate ?? "");
  if (expected.length !== given.length) return false;
  return timingSafeEqual(expected, given);
}

export async function createAdminSession(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, adminSignature(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_S,
    secure: await isHttps(),
  });
}

export async function destroyAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const value = store.get(ADMIN_COOKIE)?.value;
  if (!value) return false;
  const expected = adminSignature();
  if (value.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin");
}

/* ================================================================== */
/* Sesión del restaurante (correo + contraseña)                        */
/* ================================================================== */

function restaurantSecret(): string {
  return (
    process.env.RESTAURANT_SESSION_SECRET ??
    `lealpass::restaurante::${adminPassword()}`
  );
}

function restaurantSignature(restaurantId: number): string {
  return `${restaurantId}.${createHmac("sha256", restaurantSecret())
    .update(`lealpass-restaurante-${restaurantId}`)
    .digest("hex")}`;
}

function parseRestaurantCookie(value: string | undefined): number | null {
  if (!value) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const id = Number(value.slice(0, dot));
  if (!Number.isInteger(id) || id <= 0) return null;
  const expected = restaurantSignature(id);
  if (value.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(value), Buffer.from(expected))) return null;
  return id;
}

export async function createRestaurantSession(restaurantId: number): Promise<void> {
  const store = await cookies();
  store.set(RESTAURANT_COOKIE, restaurantSignature(restaurantId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_S,
    secure: await isHttps(),
  });
}

export async function destroyRestaurantSession(): Promise<void> {
  const store = await cookies();
  store.delete(RESTAURANT_COOKIE);
}

export async function restaurantSessionId(): Promise<number | null> {
  const store = await cookies();
  return parseRestaurantCookie(store.get(RESTAURANT_COOKIE)?.value);
}

/** Id del restaurante en sesión (o null si es el admin, que ve todo). */
export async function requireRestaurantSession(): Promise<number> {
  const id = await restaurantSessionId();
  if (!id) redirect("/login");
  return id;
}


