import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Restaurantes (clientes del SaaS) */
export const restaurants = pgTable("restaurants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  contactName: text("contact_name"),
  email: text("email"),
  passwordHash: text("password_hash"),
  phone: text("phone"),
  city: text("city"),
  region: text("region"),
  address: text("address"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  geofenceRadius: integer("geofence_radius").notNull().default(300),
  notifyProximity: boolean("notify_proximity").notNull().default(true),
  promoTitle: text("promo_title"),
  promoMessage: text("promo_message"),
  promoActive: boolean("promo_active").notNull().default(false),
  plan: text("plan").notNull().default("unico"), // unico = todo incluido
  pricePerMonth: integer("price_per_month").notNull().default(30000),
  status: text("status").notNull().default("prueba"), // prueba | activo | pausado
  stampsGoal: integer("stamps_goal").notNull().default(8),
  rewardName: text("reward_name").notNull().default("Postre o bebida gratis"),
  brandColor: text("brand_color").notNull().default("#f59e0b"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  slugIdx: uniqueIndex("restaurants_slug_idx").on(table.slug),
  emailIdx: uniqueIndex("restaurants_email_idx").on(table.email),
}));

/** Miembros (clientes finales) de cada restaurante */
export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  code: text("code").notNull(),
  passToken: text("pass_token").notNull(),
  stamps: integer("stamps").notNull().default(0),
  totalStamps: integer("total_stamps").notNull().default(0),
  rewardsClaimed: integer("rewards_claimed").notNull().default(0),
  proximityOptIn: boolean("proximity_opt_in").notNull().default(false),
  appleInstalled: boolean("apple_installed").notNull().default(false),
  googleInstalled: boolean("google_installed").notNull().default(false),
  status: text("status").notNull().default("activo"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastVisitAt: timestamp("last_visit_at", { withTimezone: true }),
}, (table) => ({
  codeIdx: uniqueIndex("members_code_idx").on(table.code),
  tokenIdx: uniqueIndex("members_token_idx").on(table.passToken),
}));

/** Sellos y canjes */
export const visits = pgTable("visits", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => members.id, { onDelete: "cascade" }),
  kind: text("kind").notNull().default("sello"), // sello | canje
  stamps: integer("stamps").notNull().default(1),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Campañas / promociones que se envían al entrar en la geocerca */
export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  radiusMeters: integer("radius_meters"),
  active: boolean("active").notNull().default(true),
  sentCount: integer("sent_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Instalaciones / eventos de los pases en Wallet */
export const walletEvents = pgTable("wallet_events", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id").references(() => restaurants.id, {
    onDelete: "cascade",
  }),
  memberId: integer("member_id").references(() => members.id, { onDelete: "cascade" }),
  platform: text("platform").notNull().default("apple"), // apple | google
  action: text("action").notNull().default("install"), // install | view | error
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Activaciones de la geocerca (el cliente entró al radio del local) */
export const geofenceEvents = pgTable("geofence_events", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => members.id, { onDelete: "cascade" }),
  promotionId: integer("promotion_id").references(() => promotions.id, {
    onDelete: "set null",
  }),
  distanceMeters: integer("distance_meters").notNull().default(0),
  platform: text("platform").notNull().default("web"), // web | apple | google
  notified: boolean("notified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Leads del sitio web */
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  restaurantName: text("restaurant_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  city: text("city"),
  plan: text("plan").notNull().default("unico"),
  message: text("message"),
  status: text("status").notNull().default("nuevo"), // nuevo | contactado | ganado | perdido
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Restaurant = typeof restaurants.$inferSelect;
export type Member = typeof members.$inferSelect;
export type Visit = typeof visits.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type WalletEvent = typeof walletEvents.$inferSelect;
export type Promotion = typeof promotions.$inferSelect;
export type GeofenceEvent = typeof geofenceEvents.$inferSelect;
