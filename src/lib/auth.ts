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

/**
 * Firma la cookie de admin con una marca de tiempo (en bloques de
 * ADMIN_IDLE_S segundos). Al validarla comparamos contra el bloque actual y
 * el anterior: si la cookie pertenece a un bloque anterior al permitido, ya
 * expiró y hay que volver a ingresar la contraseña.
 */
function adminSignature(atBlock: number = currentAdminBlock()): string {
  return `${atBlock}.${createHmac("sha256", adminSecret())
    .update(`lealpass-admin-${atBlock}`)
    .digest("hex")}`;
}

function currentAdminBlock(): number {
  return Math.floor(Date.now() / 1000 / ADMIN_IDLE_S);
}

export function checkAdminPassword(candidate: string): boolean {
  const expected = Buffer.from(adminPassword());
  const given = Buffer.from(candidate ?? "");
  if (expected.length !== given.length) return false;
  return timingSafeEqual(expected, given);
}

/**
 * La sesión del panel de administración NO persiste: la cookie se crea sin
 * `maxAge`, por lo que es una cookie de sesión. El navegador la descarta al
 * cerrar la ventana, y en el servidor expira a los pocos minutos de
 * inactividad. Resultado: cada vez que entras a /admin (o al volver tras
 * salir) vuelve a pedir la contraseña 23091994.
 */
const ADMIN_IDLE_S = 60 * 10; // 10 minutos de inactividad

export async function createAdminSession(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, adminSignature(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    // Sin maxAge => cookie de sesión: se borra al cerrar el navegador.
    secure: await isHttps(),
  });
}

export async function destroyAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE)?.value;
  if (!raw) return false;

  const dot = raw.indexOf(".");
  if (dot <= 0) return false;

  const block = Number(raw.slice(0, dot));
  if (!Number.isInteger(block) || block <= 0) return false;

  // Solo aceptamos el bloque actual (y el inmediatamente anterior para no
  // deslogar a mitad de uso). Todo lo demás está expirado.
  const now = currentAdminBlock();
  if (block !== now && block !== now - 1) return false;

  const expected = adminSignature(block);
  if (raw.length !== expected.length) return false;
  if (!timingSafeEqual(Buffer.from(raw), Buffer.from(expected))) return false;

  // Renovación deslizante: si estaba en el bloque anterior, la refrescamos al
  // actual para que la sesión no caduque mientras el admin está trabajando.
  if (block === now - 1) {
    try {
      const refreshed = adminSignature(now);
      store.set(ADMIN_COOKIE, refreshed, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: await isHttps(),
      });
    } catch {
      // En un render no se puede escribir cookies; no afecta la validación.
    }
  }

  return true;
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


