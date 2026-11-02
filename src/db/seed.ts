import { sql } from "drizzle-orm";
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
import { hashPassword } from "@/lib/password";
import { generateCode, generateToken } from "@/lib/utils";

/** Contraseña de las cuentas demo (se muestra en el login como ayuda). */
export const DEMO_PASSWORD = "lealpass123";

let seedPromise: Promise<void> | null = null;

const DEMO_RESTAURANTS = [
  {
    name: "Casa Fuego · Cocina de brasa",
    slug: "casa-fuego",
    contactName: "Mariana Duarte",
    email: "hola@casafuego.cl",
    passwordHash: hashPassword(DEMO_PASSWORD),
    phone: "+56 9 4458 8890",
    city: "Providencia",
    region: "Región Metropolitana",
    address: "Av. Providencia 1234, Providencia",
    latitude: -33.427,
    longitude: -70.613,
    geofenceRadius: 400,
    promoTitle: "Pisco sour de cortesía",
    promoMessage: "¡Estás a metros de Casa Fuego! Pasa ahora y te invitamos un pisco sour por persona.",
    promoActive: true,
    plan: "pro",
    pricePerMonth: 60000,
    status: "activo",
    stampsGoal: 8,
    rewardName: "Postre de la casa gratis",
    brandColor: "#f97316",
  },
  {
    name: "Ramen Ichiban",
    slug: "ramen-ichiban",
    contactName: "Kenji Sato",
    email: "kenji@ichiban.cl",
    passwordHash: hashPassword(DEMO_PASSWORD),
    phone: "+56 9 1123 3344",
    city: "Santiago",
    region: "Región Metropolitana",
    address: "José Victorino Lastarria 70, Santiago Centro",
    latitude: -33.4412,
    longitude: -70.6505,
    geofenceRadius: 250,
    promoTitle: "Gyoza gratis al mediodía",
    promoMessage: "Estás a 2 cuadras de Ichiban. Muestra tu pase y te regalamos 4 gyoza de 12:00 a 15:00.",
    promoActive: true,
    plan: "esencial",
    pricePerMonth: 30000,
    status: "activo",
    stampsGoal: 6,
    rewardName: "Ramen clásico gratis",
    brandColor: "#ef4444",
  },
  {
    name: "Verde Cruz · Healthy bowls",
    slug: "verde-cruz",
    contactName: "Laura Pardo",
    email: "laura@verdecruz.cl",
    passwordHash: hashPassword(DEMO_PASSWORD),
    phone: "+56 9 5778 9012",
    city: "Las Condes",
    region: "Región Metropolitana",
    address: "Isidora Goyenechea 2800, Las Condes",
    latitude: -33.4145,
    longitude: -70.579,
    geofenceRadius: 350,
    promoTitle: "2x1 en bowls antes de las 13:00",
    promoMessage: "¡Almuerzo sano en 5 minutos! Estás en nuestra zona 2x1 en bowls seleccionados.",
    promoActive: true,
    plan: "esencial",
    pricePerMonth: 30000,
    status: "activo",
    stampsGoal: 10,
    rewardName: "Bowl mediano gratis",
    brandColor: "#22c55e",
  },
  {
    name: "La Molienda Café",
    slug: "la-molienda",
    contactName: "Ricardo Bermúdez",
    email: "ricardo@lamolienda.cl",
    passwordHash: hashPassword(DEMO_PASSWORD),
    phone: "+56 9 6651 1223",
    city: "Viña del Mar",
    region: "Región de Valparaíso",
    address: "Av. Valparaíso 562, Viña del Mar",
    latitude: -33.0243,
    longitude: -71.5511,
    geofenceRadius: 300,
    promoTitle: "Café doble por el precio de uno",
    promoMessage: "Bienvenido a Viña. Estás a pasos de La Molienda: café doble al precio de uno.",
    promoActive: true,
    plan: "esencial",
    pricePerMonth: 30000,
    status: "prueba",
    stampsGoal: 6,
    rewardName: "Cappuccino gratis",
    brandColor: "#a855f7",
  },
];

const MEMBER_NAMES = [
  "Camila Restrepo",
  "Andrés Gómez",
  "Valentina Ríos",
  "Matías Sepúlveda",
  "Juliana Cárdenas",
  "Mateo Salazar",
  "Daniela Ossa",
  "Nicolás Peña",
  "Sara Villalba",
  "Tomás Uribe",
  "Isabela Moreno",
  "Julián Betancur",
];

async function seed(): Promise<void> {
  const [{ count }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(restaurants);

  if (count > 0) return;

  const created = await db.insert(restaurants).values(DEMO_RESTAURANTS).returning();
  const bySlug = new Map(created.map((item) => [item.slug, item]));

  const promotionsRows = created.flatMap((restaurant) => [
    {
      restaurantId: restaurant.id,
      title: restaurant.promoTitle ?? "Promoción de cercanía",
      message: restaurant.promoMessage ?? "Te esperamos cerca.",
      radiusMeters: restaurant.geofenceRadius,
      active: true,
      sentCount: 40 + restaurant.id * 17,
    },
    {
      restaurantId: restaurant.id,
      title: "Feliz cumpleaños",
      message: "Esta semana es tu cumpleaños y celebramos con un postre sorpresa para ti.",
      radiusMeters: Math.round(restaurant.geofenceRadius * 1.5),
      active: restaurant.plan === "pro",
      sentCount: restaurant.plan === "pro" ? 128 : 0,
    },
  ]);

  const insertedPromotions = await db.insert(promotions).values(promotionsRows).returning();

  const memberRows = MEMBER_NAMES.map((name, index) => {
    const restaurant =
      index % 6 === 0
        ? bySlug.get("ramen-ichiban")!
        : index % 5 === 0
          ? bySlug.get("verde-cruz")!
          : index % 7 === 0
            ? bySlug.get("la-molienda")!
            : bySlug.get("casa-fuego")!;
    const goal = restaurant.stampsGoal;
    const stamps = index % goal;
    const daysAgo = 30 - index * 2;
    return {
      restaurantId: restaurant.id,
      name,
      phone: `+56 9 ${1000 + index} ${2000 + index * 7}`,
      email: `${name.split(" ")[0].toLowerCase()}${index}@correo.cl`,
      code: generateCode(),
      passToken: generateToken(),
      stamps,
      totalStamps: 10 + index * 3,
      rewardsClaimed: index % 3 === 0 ? 2 : index % 4 === 0 ? 1 : 0,
      proximityOptIn: index % 3 !== 0,
      appleInstalled: index % 2 === 0,
      googleInstalled: index % 3 === 0,
      createdAt: new Date(Date.now() - daysAgo * 86_400_000),
      lastVisitAt: new Date(Date.now() - (index % 7) * 86_400_000),
    };
  });

  const insertedMembers = await db.insert(members).values(memberRows).returning();

  const visitRows = insertedMembers.flatMap((member, index) => {
    const rows = [];
    const total = 2 + (index % 5);
    for (let i = 0; i < total; i += 1) {
      rows.push({
        restaurantId: member.restaurantId,
        memberId: member.id,
        kind: "sello",
        stamps: 1,
        note: i === 0 ? "Primera visita" : null,
        createdAt: new Date(Date.now() - (i * 4 + (index % 5)) * 86_400_000),
      });
    }
    if (member.rewardsClaimed > 0) {
      rows.push({
        restaurantId: member.restaurantId,
        memberId: member.id,
        kind: "canje",
        stamps: 0,
        note: "Canje de recompensa",
        createdAt: new Date(Date.now() - (index % 9) * 86_400_000),
      });
    }
    return rows;
  });

  await db.insert(visits).values(visitRows);

  await db.insert(walletEvents).values(
    insertedMembers.slice(0, 9).map((member, index) => ({
      restaurantId: member.restaurantId,
      memberId: member.id,
      platform: index % 2 === 0 ? "apple" : "google",
      action: index % 4 === 0 ? "view" : "install",
      createdAt: new Date(Date.now() - index * 86_400_000),
    })),
  );

  await db.insert(geofenceEvents).values(
    insertedMembers.slice(0, 10).map((member, index) => {
      const promo = insertedPromotions.find((item) => item.restaurantId === member.restaurantId);
      return {
        restaurantId: member.restaurantId,
        memberId: member.id,
        promotionId: promo?.id ?? null,
        distanceMeters: 40 + index * 23,
        platform: index % 2 === 0 ? "apple" : "google",
        notified: true,
        createdAt: new Date(Date.now() - index * 43_200_000),
      };
    }),
  );

  await db.insert(leads).values([
    {
      name: "Felipe Álvarez",
      restaurantName: "Bruma Pizza Napoletana",
      email: "felipe@bruma.cl",
      phone: "+56 9 8222 4455",
      city: "Ñuñoa",
      plan: "pro",
      message: "Tenemos 3 locales y queremos dejar las tarjetas de papel.",
      status: "nuevo",
    },
    {
      name: "Paula Nieto",
      restaurantName: "Sabor & Arte",
      email: "paula@saboryarte.cl",
      phone: "+56 9 7908 7766",
      city: "Valparaíso",
      plan: "esencial",
      message: "¿La notificación por cercanía funciona aunque el cliente no abra la app?",
      status: "contactado",
    },
    {
      name: "Ricardo Bermúdez",
      restaurantName: "La Molienda Café",
      email: "ricardo@lamolienda.cl",
      phone: "+56 9 6651 1223",
      city: "Viña del Mar",
      plan: "esencial",
      message: "Cafetería con 1 local, queremos premiar la 6ª visita.",
      status: "ganado",
    },
    {
      name: "Constanza Araya",
      restaurantName: "Cocina Mar",
      email: "constanza@cocinamar.cl",
      phone: "+56 9 4432 9911",
      city: "La Serena",
      plan: "pro",
      message: "Pescados y mariscos, 2 locales. Nos interesa la geocerca de 1 km.",
      status: "nuevo",
    },
  ]);
}

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      console.error("seed failed", error);
    });
  }
  return seedPromise;
}
