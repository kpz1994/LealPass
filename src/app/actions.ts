"use server";

import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  geofenceEvents,
  leads,
  members,
  promotions,
  restaurants,
  visits,
  walletEvents,
} from "@/db/schema";
import {
  checkAdminPassword,
  createAdminSession,
  createRestaurantSession,
  destroyAdminSession,
  destroyRestaurantSession,
  hashPassword,
  isAdmin,
  normalizeEmail,
  requireAdmin,
  restaurantSessionId,
  verifyPassword,
} from "@/lib/auth";
import { getPlan, maxRadiusFor } from "@/lib/plans";
import { clampRadius, distanceMeters, formatDistance, isValidLatLng } from "@/lib/geo";
import { generateCode, generateToken, normalizeCode, slugify } from "@/lib/utils";

export type FormState = {
  ok: boolean;
  error?: string;
  message?: string;
  redirectTo?: string;
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/* ------------------------------------------------------------------ */
/* Clientes finales: unirse a un programa                              */
/* ------------------------------------------------------------------ */

export async function joinProgram(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const slug = text(formData, "slug");
  const name = text(formData, "name");
  const phone = text(formData, "phone");
  const email = text(formData, "email");

  if (!slug) return { ok: false, error: "Restaurante no válido." };
  if (name.length < 3) return { ok: false, error: "Escribe tu nombre completo." };
  if (!phone && !email) {
    return { ok: false, error: "Deja un celular o un correo para identificarte." };
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant) return { ok: false, error: "Ese restaurante no está registrado aún." };

  /**
   * Detectamos el sistema operativo del celular para crear y dejar listo el
   * pase en la Wallet correspondiente sin que el cliente tenga que elegir.
   */
  const h = await headers();
  const ua = (h.get("user-agent") ?? "").toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const platform: "apple" | "google" | null = isIos ? "apple" : isAndroid ? "google" : null;

  const [member] = await db
    .insert(members)
    .values({
      restaurantId: restaurant.id,
      name,
      phone: phone || null,
      email: email || null,
      code: generateCode(),
      passToken: generateToken(),
      stamps: 1,
      totalStamps: 1,
      proximityOptIn: text(formData, "proximityOptIn") === "on",
      appleInstalled: platform === "apple",
      googleInstalled: platform === "google",
      lastVisitAt: new Date(),
    })
    .returning();

  await db.insert(visits).values({
    restaurantId: restaurant.id,
    memberId: member.id,
    kind: "sello",
    stamps: 1,
    note: "Alta del miembro + sello de bienvenida",
  });

  if (platform) {
    await db.insert(walletEvents).values({
      restaurantId: restaurant.id,
      memberId: member.id,
      platform,
      action: "install",
    });
  }

  // Con el pase ya creado, enviamos al cliente directo a su tarjeta y, si
  // detectamos iOS o Android, pedimos guardarla en esa Wallet automáticamente.
  redirect(`/pase/${member.passToken}${platform ? `?add=${platform}` : ""}`);
}

/* ------------------------------------------------------------------ */
/* Registro de restaurantes (activar plan)                             */
/* ------------------------------------------------------------------ */

export async function activatePlan(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const restaurantName = text(formData, "restaurantName");
  const contactName = text(formData, "contactName");
  const email = text(formData, "email");
  const phone = text(formData, "phone");
  const city = text(formData, "city");
  const region = text(formData, "region");
  const address = text(formData, "address");
  const planId = text(formData, "plan") || "unico";
  const rewardName = text(formData, "rewardName") || "Postre o bebida gratis";
  const stampsGoalRaw = Number(text(formData, "stampsGoal") || "8");
  const stampsGoal = Number.isFinite(stampsGoalRaw)
    ? Math.min(30, Math.max(3, Math.round(stampsGoalRaw)))
    : 8;

  const lat = Number(text(formData, "latitude").replace(",", "."));
  const lng = Number(text(formData, "longitude").replace(",", "."));
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0;
  const radius = clampRadius(
    text(formData, "geofenceRadius") || "300",
    maxRadiusFor(planId),
  );

  const promoTitle = text(formData, "promoTitle");
  const promoMessage = text(formData, "promoMessage");
  const promoActive = text(formData, "promoActive") === "on" && promoTitle.length > 2;
  const password = text(formData, "password");
  const passwordConfirm = text(formData, "passwordConfirm");

  const normalizedEmail = normalizeEmail(email);

  if (restaurantName.length < 3) return { ok: false, error: "Escribe el nombre del restaurante." };
  if (contactName.length < 3) return { ok: false, error: "Escribe el nombre del responsable." };
  if (!normalizedEmail.includes("@") || normalizedEmail.length < 5) {
    return { ok: false, error: "Necesitamos un correo válido para tu cuenta." };
  }
  if (password.length < 8) {
    return { ok: false, error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password !== passwordConfirm) {
    return { ok: false, error: "Las contraseñas no coinciden." };
  }

  const plan = getPlan(planId);
  let slug = slugify(restaurantName) || `restaurante-${Date.now()}`;

  const existing = await db
    .select({ id: restaurants.id })
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);
  if (existing.length > 0) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;

  const [emailTaken] = await db
    .select({ id: restaurants.id })
    .from(restaurants)
    .where(eq(restaurants.email, normalizedEmail))
    .limit(1);
  if (emailTaken) {
    return {
      ok: false,
      error: "Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.",
    };
  }

  const [restaurant] = await db
    .insert(restaurants)
    .values({
      name: restaurantName,
      slug,
      contactName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      phone: phone || null,
      city: city || null,
      region: region || null,
      address: address || null,
      latitude: hasLocation ? lat : null,
      longitude: hasLocation ? lng : null,
      geofenceRadius: hasLocation ? radius : 300,
      notifyProximity: hasLocation,
      promoTitle: promoTitle || null,
      promoMessage: promoMessage || null,
      promoActive: promoActive && hasLocation,
      plan: "unico",
      // Guardamos el TOTAL que el cliente paga (neto + IVA 19%), porque es el
      // ingreso real por restaurante y de ahí se calculan los reportes de MRR.
      pricePerMonth: plan.totalPrice,
      status: "prueba",
      stampsGoal,
      rewardName,
    })
    .returning();

  if (restaurant.promoActive) {
    await db.insert(promotions).values({
      restaurantId: restaurant.id,
      title: restaurant.promoTitle ?? "Promoción de cercanía",
      message: restaurant.promoMessage ?? "Te esperamos cerca.",
      radiusMeters: restaurant.geofenceRadius,
      active: true,
    });
  }

  await db.insert(leads).values({
    name: contactName,
    restaurantName,
    email: normalizedEmail,
    phone: phone || null,
    city: city || null,
    plan: "unico",
    message: `Alta self-service desde la web. Meta: ${stampsGoal} sellos. Geocerca: ${
      hasLocation ? `${radius} m` : "sin ubicación"
    }.`,
    status: "contactado",
  });

  await createRestaurantSession(restaurant.id);
  redirect("/panel");
}

/* ------------------------------------------------------------------ */
/* Formulario de contacto / leads                                      */
/* ------------------------------------------------------------------ */

export async function sendLead(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = text(formData, "name");
  const restaurantName = text(formData, "restaurantName");
  const email = text(formData, "email");
  const phone = text(formData, "phone");
  const city = text(formData, "city");
  const plan = text(formData, "plan") || "unico";
  const message = text(formData, "message");

  if (name.length < 3) return { ok: false, error: "Escribe tu nombre." };
  if (restaurantName.length < 2) return { ok: false, error: "Escribe el nombre del restaurante." };
  if (!email.includes("@")) return { ok: false, error: "Necesitamos un correo válido." };

  await db.insert(leads).values({
    name,
    restaurantName,
    email,
    phone: phone || null,
    city: city || null,
    plan: "unico",
    message: message || null,
  });

  return {
    ok: true,
    message: "¡Listo! Un especialista te escribe en menos de 2 horas hábiles.",
  };
}

/* ------------------------------------------------------------------ */
/* Validación en caja (staff)                                          */
/* ------------------------------------------------------------------ */

export async function validateCode(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = normalizeCode(text(formData, "code"));
  const action = text(formData, "action") === "canje" ? "canje" : "sello";

  if (code.length < 4) return { ok: false, error: "Ingresa el código del pase." };

  const [row] = await db
    .select({ member: members, restaurant: restaurants })
    .from(members)
    .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
    .where(eq(members.code, code))
    .limit(1);

  if (!row) return { ok: false, error: `No encontramos el código ${code}.` };
  if (row.restaurant.status === "pausado") {
    return { ok: false, error: "El programa de este restaurante está pausado." };
  }

  const goal = row.restaurant.stampsGoal;
  let message = "";
  let rewardUnlocked = false;

  if (action === "canje") {
    if (row.member.stamps < goal) {
      return {
        ok: false,
        error: `A ${row.member.name} le faltan ${goal - row.member.stamps} sellos para canjear.`,
        message: `${row.member.name} · ${row.member.stamps}/${goal} sellos`,
      };
    }
    await db
      .update(members)
      .set({
        stamps: 0,
        rewardsClaimed: row.member.rewardsClaimed + 1,
        lastVisitAt: new Date(),
      })
      .where(eq(members.id, row.member.id));
    await db.insert(visits).values({
      restaurantId: row.restaurant.id,
      memberId: row.member.id,
      kind: "canje",
      stamps: 0,
      note: row.restaurant.rewardName,
    });
    message = `Premio canjeado: ${row.restaurant.rewardName} · ${row.member.name}`;
  } else {
    const nextStamps = row.member.stamps + 1;
    rewardUnlocked = nextStamps >= goal;
    await db
      .update(members)
      .set({
        stamps: rewardUnlocked ? goal : nextStamps,
        totalStamps: row.member.totalStamps + 1,
        lastVisitAt: new Date(),
      })
      .where(eq(members.id, row.member.id));
    await db.insert(visits).values({
      restaurantId: row.restaurant.id,
      memberId: row.member.id,
      kind: "sello",
      stamps: 1,
    });
    message = rewardUnlocked
      ? `🎉 ${row.member.name} completó ${goal} sellos. Regala: ${row.restaurant.rewardName}`
      : `${row.member.name} · ${nextStamps}/${goal} sellos`;
  }

  revalidatePath("/validar");
  return { ok: true, message };
}

/* ------------------------------------------------------------------ */
/* Wallet                                                              */
/* ------------------------------------------------------------------ */

export async function registerWalletEvent(
  token: string,
  platform: "apple" | "google",
): Promise<{ ok: boolean; configured: boolean; message: string }> {
  const [member] = await db
    .select()
    .from(members)
    .where(eq(members.passToken, token))
    .limit(1);

  if (!member) return { ok: false, configured: false, message: "Pase no encontrado." };

  const configured =
    platform === "apple"
      ? Boolean(process.env.APPLE_WALLET_CERT && process.env.APPLE_WALLET_KEY)
      : Boolean(process.env.GOOGLE_WALLET_ISSUER_ID);

  await db
    .update(members)
    .set(
      platform === "apple" ? { appleInstalled: true } : { googleInstalled: true },
    )
    .where(eq(members.id, member.id));

  await db.insert(walletEvents).values({
    restaurantId: member.restaurantId,
    memberId: member.id,
    platform,
    action: configured ? "install" : "view",
  });

  return {
    ok: true,
    configured,
    message: configured
      ? `Pase firmado listo para ${platform === "apple" ? "Apple Wallet" : "Google Wallet"}.`
      : `Pase generado. Carga tus certificados de ${
          platform === "apple" ? "Apple Wallet" : "Google Wallet"
        } para entregar el pase firmado al dispositivo.`,
  };
}

/* ------------------------------------------------------------------ */
/* Panel de administración                                             */
/* ------------------------------------------------------------------ */

export async function adminLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = text(formData, "password");
  if (!checkAdminPassword(password)) {
    return { ok: false, error: "Contraseña incorrecta." };
  }
  await createAdminSession();
  redirect("/admin/panel");
}

export async function adminLogout(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin");
}

export async function setRestaurantStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const status = text(formData, "status");
  if (!id || !["prueba", "activo", "pausado"].includes(status)) return;
  await db.update(restaurants).set({ status }).where(eq(restaurants.id, id));
  revalidatePath("/admin/panel");
}

/**
 * Unifica cualquier cuenta en el plan único con todo incluido.
 * Conserva la firma original para no romper los llamadores.
 */
export async function setRestaurantPlan(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const plan = getPlan(text(formData, "plan"));
  if (!id) return;
  await db
    .update(restaurants)
    .set({ plan: "unico", pricePerMonth: plan.totalPrice })
    .where(eq(restaurants.id, id));
  revalidatePath("/admin/panel");
}

export async function deleteRestaurant(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  if (!id) return;
  await db.delete(restaurants).where(eq(restaurants.id, id));
  revalidatePath("/admin/panel");
}

export async function createRestaurant(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const name = text(formData, "name");
  if (name.length < 3) return { ok: false, error: "Nombre demasiado corto." };

  const email = normalizeEmail(text(formData, "email"));
  const password = text(formData, "password") || "";
  if (email && !email.includes("@")) return { ok: false, error: "Correo no válido." };
  if (email) {
    const [taken] = await db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.email, email))
      .limit(1);
    if (taken) return { ok: false, error: "Ya existe una cuenta con ese correo." };
  }

  const plan = getPlan(text(formData, "plan"));
  let slug = slugify(name) || `restaurante-${Date.now()}`;
  const existing = await db
    .select({ id: restaurants.id })
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);
  if (existing.length > 0) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;

  await db.insert(restaurants).values({
    name,
    slug,
    contactName: text(formData, "contactName") || null,
    email: email || null,
    passwordHash: password.length >= 8 ? hashPassword(password) : null,
    phone: text(formData, "phone") || null,
    city: text(formData, "city") || null,
    plan: "unico",
    pricePerMonth: plan.totalPrice,
    status: text(formData, "status") || "prueba",
    rewardName: text(formData, "rewardName") || "Postre o bebida gratis",
  });
  revalidatePath("/admin/panel");
  return {
    ok: true,
    message: email
      ? `Restaurante creado. Ya puede ingresar con ${email}.`
      : "Restaurante creado sin acceso (agrega un correo).",
  };
}

/** El admin define o restablece la contraseña de acceso de un restaurante. */
export async function adminSetRestaurantPassword(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const password = text(formData, "password");
  if (!id || password.length < 8) return;
  await db
    .update(restaurants)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(restaurants.id, id));
  revalidatePath("/admin/panel");
}

export async function setLeadStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const status = text(formData, "status");
  if (!id || !["nuevo", "contactado", "ganado", "perdido"].includes(status)) return;
  await db.update(leads).set({ status }).where(eq(leads.id, id));
  revalidatePath("/admin/panel");
}

export async function deleteLead(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  if (!id) return;
  await db.delete(leads).where(eq(leads.id, id));
  revalidatePath("/admin/panel");
}

export async function adminAdjustStamps(formData: FormData): Promise<void> {
  await requireAdmin();
  const memberId = Number(text(formData, "memberId"));
  const delta = Number(text(formData, "delta"));
  if (!memberId || !Number.isFinite(delta) || delta === 0) return;

  const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!member) return;

  const nextStamps = Math.max(0, member.stamps + delta);
  await db
    .update(members)
    .set({ stamps: nextStamps, totalStamps: Math.max(0, member.totalStamps + Math.max(0, delta)) })
    .where(eq(members.id, memberId));
  await db.insert(visits).values({
    restaurantId: member.restaurantId,
    memberId: member.id,
    kind: delta > 0 ? "sello" : "canje",
    stamps: Math.max(0, delta),
    note: "Ajuste manual desde el panel admin",
  });
  revalidatePath("/admin/panel");
}

export async function adminStatsSummary() {
  const [row] = await db
    .select({
      restaurants: sql<number>`cast(count(*) as int)`,
      mrr: sql<number>`cast(coalesce(sum(${restaurants.pricePerMonth}), 0) as int)`,
    })
    .from(restaurants)
    .where(ne(restaurants.status, "pausado"));
  return row ?? { restaurants: 0, mrr: 0 };
}

/* ------------------------------------------------------------------ */
/* Cuenta del restaurante: acceso con correo y contraseña              */
/* ------------------------------------------------------------------ */

export async function loginRestaurant(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = normalizeEmail(text(formData, "email"));
  const password = text(formData, "password");

  if (!email.includes("@")) return { ok: false, error: "Ingresa el correo de tu cuenta." };
  if (!password) return { ok: false, error: "Ingresa tu contraseña." };

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.email, email))
    .limit(1);

  if (!restaurant || !verifyPassword(password, restaurant.passwordHash)) {
    return { ok: false, error: "Correo o contraseña incorrectos." };
  }
  if (restaurant.status === "pausado") {
    return { ok: false, error: "Tu cuenta está pausada. Escríbenos para reactivarla." };
  }

  await createRestaurantSession(restaurant.id);
  redirect("/panel");
}

export async function logoutRestaurant(): Promise<void> {
  await destroyRestaurantSession();
  redirect("/login");
}

export async function changeRestaurantPassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = await restaurantSessionId();
  if (!id) return { ok: false, error: "Tu sesión expiró, entra de nuevo." };

  const current = text(formData, "currentPassword");
  const next = text(formData, "newPassword");
  const confirm = text(formData, "confirmPassword");

  const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, id)).limit(1);
  if (!restaurant) return { ok: false, error: "Cuenta no encontrada." };

  if (!verifyPassword(current, restaurant.passwordHash)) {
    return { ok: false, error: "La contraseña actual no es correcta." };
  }
  if (next.length < 8) return { ok: false, error: "La nueva contraseña debe tener 8 caracteres o más." };
  if (next !== confirm) return { ok: false, error: "Las contraseñas nuevas no coinciden." };

  await db
    .update(restaurants)
    .set({ passwordHash: hashPassword(next) })
    .where(eq(restaurants.id, id));

  return { ok: true, message: "Contraseña actualizada correctamente." };
}

/* ------------------------------------------------------------------ */
/* Geocercas: configuración del local                                  */
/* ------------------------------------------------------------------ */

export async function saveGeofence(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // El admin puede editar cualquier local; el restaurante solo el suyo.
  const ownId = await restaurantSessionId();
  const admin = !ownId && (await isAdmin());
  if (!ownId && !admin) redirect("/login");

  const id = ownId ?? Number(text(formData, "id"));
  if (!id) return { ok: false, error: "Restaurante no válido." };

  const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, id)).limit(1);
  if (!restaurant) return { ok: false, error: "Restaurante no encontrado." };

  const lat = Number(text(formData, "latitude").replace(",", "."));
  const lng = Number(text(formData, "longitude").replace(",", "."));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0) {
    return { ok: false, error: "Ingresa latitud y longitud válidas (formato -33.42700)." };
  }

  const radius = clampRadius(
    text(formData, "geofenceRadius") || "300",
    maxRadiusFor(restaurant.plan),
  );
  const promoTitle = text(formData, "promoTitle");
  const promoMessage = text(formData, "promoMessage");
  const notify = text(formData, "notifyProximity") === "on";
  const promoActive = notify && promoTitle.length > 2;

  await db
    .update(restaurants)
    .set({
      address: text(formData, "address") || restaurant.address,
      city: text(formData, "city") || restaurant.city,
      region: text(formData, "region") || restaurant.region,
      latitude: lat,
      longitude: lng,
      geofenceRadius: radius,
      notifyProximity: notify,
      promoTitle: promoTitle || null,
      promoMessage: promoMessage || null,
      promoActive,
    })
    .where(eq(restaurants.id, id));

  revalidatePath("/admin/panel");
  revalidatePath("/panel");
  return {
    ok: true,
    message: `Geocerca de ${radius} m guardada para ${restaurant.name}.`,
  };
}

export async function createPromotion(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const ownId = await restaurantSessionId();
  const admin = !ownId && (await isAdmin());
  if (!ownId && !admin) redirect("/login");

  const restaurantId = ownId ?? Number(text(formData, "restaurantId"));
  const title = text(formData, "title");
  const message = text(formData, "message");
  const radiusRaw = Number(text(formData, "radiusMeters"));

  if (!restaurantId) return { ok: false, error: "Selecciona un restaurante." };
  if (title.length < 3) return { ok: false, error: "Escribe un título para la promoción." };
  if (message.length < 8) return { ok: false, error: "El mensaje es demasiado corto." };

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId))
    .limit(1);
  if (!restaurant) return { ok: false, error: "Restaurante no encontrado." };

  await db.insert(promotions).values({
    restaurantId,
    title,
    message,
    radiusMeters: Number.isFinite(radiusRaw) && radiusRaw > 0 ? clampRadius(radiusRaw) : null,
    active: true,
  });

  await db
    .update(restaurants)
    .set({
      promoTitle: title,
      promoMessage: message,
      promoActive: restaurant.notifyProximity,
      notifyProximity: true,
    })
    .where(eq(restaurants.id, restaurantId));

  revalidatePath("/admin/panel");
  return { ok: true, message: `Promoción “${title}” activada por cercanía.` };
}

export async function togglePromotion(formData: FormData): Promise<void> {
  const ownId = await restaurantSessionId();
  if (!ownId) await requireAdmin();
  const id = Number(text(formData, "id"));
  if (!id) return;
  const [promo] = await db.select().from(promotions).where(eq(promotions.id, id)).limit(1);
  if (!promo || (ownId && promo.restaurantId !== ownId)) return;
  await db.update(promotions).set({ active: !promo.active }).where(eq(promotions.id, id));
  revalidatePath("/admin/panel");
  revalidatePath("/panel");
}

export async function deletePromotion(formData: FormData): Promise<void> {
  const ownId = await restaurantSessionId();
  if (!ownId) await requireAdmin();
  const id = Number(text(formData, "id"));
  if (!id) return;
  const [promo] = await db.select().from(promotions).where(eq(promotions.id, id)).limit(1);
  if (!promo || (ownId && promo.restaurantId !== ownId)) return;
  await db.delete(promotions).where(eq(promotions.id, id));
  revalidatePath("/admin/panel");
  revalidatePath("/panel");
}

/* ------------------------------------------------------------------ */
/* Detección de cercanía (geocerca del cliente)                        */
/* ------------------------------------------------------------------ */

export type ProximityNotification = {
  restaurantId: number;
  restaurantName: string;
  slug: string;
  brandColor: string;
  promoTitle: string;
  promoMessage: string;
  rewardName: string;
  distanceMeters: number;
  radiusMeters: number;
  stamps: number;
  goal: number;
};

export type ProximityResult = {
  ok: boolean;
  error?: string;
  optIn?: boolean;
  notifications: ProximityNotification[];
};

export async function checkProximity(
  token: string,
  latitude: number,
  longitude: number,
  platform: "web" | "apple" | "google" = "web",
): Promise<ProximityResult> {
  const origin = { latitude, longitude };

  if (!isValidLatLng(origin)) {
    return { ok: false, error: "Coordenadas inválidas.", notifications: [] };
  }

  const [member] = await db
    .select()
    .from(members)
    .where(eq(members.passToken, token))
    .limit(1);

  if (!member) {
    return { ok: false, error: "Pase no encontrado.", notifications: [] };
  }

  if (!member.proximityOptIn) {
    await db.update(members).set({ proximityOptIn: true }).where(eq(members.id, member.id));
  }

  // Todos los programas donde esta persona está registrada (mismo teléfono o correo).
  const identityFilters = [eq(members.id, member.id)];
  if (member.phone) identityFilters.push(eq(members.phone, member.phone));
  if (member.email) identityFilters.push(eq(members.email, member.email));

  const related = await db
    .select({ member: members, restaurant: restaurants })
    .from(members)
    .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
    .where(or(...identityFilters));

  const notifications: ProximityNotification[] = [];
  const hits: { memberId: number; restaurantId: number; promoId: number | null; distance: number }[] = [];

  for (const row of related) {
    const { restaurant } = row;
    if (restaurant.status === "pausado") continue;
    if (!restaurant.notifyProximity) continue;
    if (restaurant.latitude === null || restaurant.longitude === null) continue;

    const distance = distanceMeters(origin, {
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
    });

    if (distance > restaurant.geofenceRadius) continue;

    const candidates = restaurant.promoActive
      ? await db
          .select()
          .from(promotions)
          .where(and(eq(promotions.restaurantId, restaurant.id), eq(promotions.active, true)))
          .orderBy(asc(promotions.id))
      : [];

    // Gana la primera campaña vigente cuyo radio (si define uno propio) contenga la distancia.
    const promo = candidates.find(
      (item) => item.radiusMeters === null || distance <= item.radiusMeters,
    );

    notifications.push({
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      slug: restaurant.slug,
      brandColor: restaurant.brandColor,
      promoTitle: promo?.title ?? restaurant.promoTitle ?? `Bienvenido a ${restaurant.name}`,
      promoMessage:
        promo?.message ??
        restaurant.promoMessage ??
        "Muestra tu pase en caja y acumula tu sello de hoy.",
      rewardName: restaurant.rewardName,
      distanceMeters: distance,
      radiusMeters: restaurant.geofenceRadius,
      stamps: row.member.stamps,
      goal: restaurant.stampsGoal,
    });

    hits.push({
      memberId: row.member.id,
      restaurantId: restaurant.id,
      promoId: promo?.id ?? null,
      distance,
    });
  }

  notifications.sort((a, b) => a.distanceMeters - b.distanceMeters);

  // Evita spam: solo registramos si no hay un aviso igual en la última hora.
  const hitMemberIds = Array.from(new Set(hits.map((hit) => hit.memberId)));
  const recent =
    hitMemberIds.length > 0
      ? await db
          .select({
            restaurantId: geofenceEvents.restaurantId,
            memberId: geofenceEvents.memberId,
          })
          .from(geofenceEvents)
          .where(
            and(
              inArray(geofenceEvents.memberId, hitMemberIds),
              sql`${geofenceEvents.createdAt} > now() - interval '60 minutes'`,
            ),
          )
      : [];

  const fresh = new Set(
    recent.map((item) => `${item.memberId}-${item.restaurantId}`),
  );

  for (const hit of hits) {
    if (fresh.has(`${hit.memberId}-${hit.restaurantId}`)) continue;
    await db.insert(geofenceEvents).values({
      restaurantId: hit.restaurantId,
      memberId: hit.memberId,
      promotionId: hit.promoId,
      distanceMeters: hit.distance,
      platform,
      notified: true,
    });
    if (hit.promoId) {
      await db
        .update(promotions)
        .set({ sentCount: sql`${promotions.sentCount} + 1` })
        .where(eq(promotions.id, hit.promoId));
    }
  }

  return { ok: true, optIn: true, notifications };
}
