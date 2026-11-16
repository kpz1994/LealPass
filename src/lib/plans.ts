/**
 * LealPass maneja un único plan con todo incluido.
 *
 * Mantenemos el identificador "pro" internamente y la compatibilidad con los
 * valores históricos ("esencial", "pro") para que las cuentas ya registradas
 * sigan funcionando sin migración de datos.
 */

export type PlanId = "unico";

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  tagline: string;
  highlight: boolean;
  badge?: string;
  limits: {
    locations: string;
    members: string;
    campaigns: string;
    radius: string;
  };
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  unico: {
    id: "unico",
    name: "LealPass",
    price: 30000,
    tagline: "Todo incluido para tu restaurante, sin sorpresas en la factura.",
    highlight: true,
    badge: "Todo incluido",
    limits: {
      locations: "Hasta 5 locales",
      members: "Miembros ilimitados",
      campaigns: "Campañas ilimitadas",
      radius: "Geocercas de hasta 5 km",
    },
    features: [
      "Pases digitales para Apple Wallet y Google Wallet",
      "Tarjeta de sellos con recompensa configurable",
      "Hasta 5 locales con reportes por punto de venta",
      "Miembros ilimitados",
      "Geocercas de hasta 5 km por cada local",
      "Notificaciones de promoción al entrar al radio",
      "Campañas ilimitadas por cercanía, fecha y nivel",
      "Niveles de membresía (Bronce, Plata, Oro) y premios escalonados",
      "Validación en caja con código QR o código corto",
      "Landing propia para captar miembros (tuurl.cl/tu-restaurante)",
      "Notificaciones push del pase (novedades en la Wallet)",
      "Exportación CSV y API para tu POS",
      "Panel de staff con accesos ilimitados",
      "Soporte prioritario por WhatsApp en español",
    ],
  },
};

export const PLAN_LIST: Plan[] = [PLANS.unico];

export const DEFAULT_PLAN: Plan = PLANS.unico;

/**
 * Devuelve el plan. Ignora el identificador recibido: siempre hay un solo plan
 * con todas las opciones incluidas. Se mantiene la firma para no romper los
 * llamadores existentes.
 */
export function getPlan(_id?: string | null): Plan {
  return PLANS.unico;
}

export const CURRENCY = "CLP";
export const LOCALE = "es-CL";

export function formatMoney(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Radio máximo de geocerca por local: unificado para todos. */
export const MAX_RADIUS = 5000;

export function maxRadiusFor(_planId?: string | null): number {
  return MAX_RADIUS;
}
