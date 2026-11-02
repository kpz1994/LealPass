export type PlanId = "esencial" | "pro";

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  tagline: string;
  highlight?: boolean;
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
  esencial: {
    id: "esencial",
    name: "Esencial",
    price: 30000,
    tagline: "Para restaurantes que arrancan su programa de fidelización.",
    limits: {
      locations: "1 local",
      members: "Hasta 1.000 miembros",
      campaigns: "1 campaña activa",
      radius: "Geocerca de hasta 500 m",
    },
    features: [
      "Pases digitales para Apple Wallet y Google Wallet",
      "Tarjeta de sellos con recompensa configurable",
      "Geocerca de hasta 500 m alrededor de tu local",
      "Notificaciones de promoción al entrar al radio",
      "Validación en caja con código QR o código corto",
      "Landing propia para captar miembros (tuurl.cl/tu-restaurante)",
      "Reportes básicos de visitas y miembros",
      "Soporte en español en menos de 24 h",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 60000,
    tagline: "Para marcas con varios locales y marketing de repetición.",
    highlight: true,
    badge: "Más elegido",
    limits: {
      locations: "Hasta 5 locales",
      members: "Miembros ilimitados",
      campaigns: "Campañas ilimitadas",
      radius: "Geocercas de hasta 5 km",
    },
    features: [
      "Todo lo del plan Esencial",
      "Multi-local con reportes por punto de venta",
      "Geocercas de hasta 5 km por cada local",
      "Campañas ilimitadas por cercanía, fecha y nivel",
      "Niveles de membresía (Bronce, Plata, Oro) y premios escalonados",
      "Notificaciones push del pase (novedades en la Wallet)",
      "Exportación CSV y API para tu POS",
      "Panel de staff con accesos ilimitados",
      "Soporte prioritario por WhatsApp",
    ],
  },
};

export const PLAN_LIST: Plan[] = [PLANS.esencial, PLANS.pro];

export function getPlan(id: string | null | undefined): Plan {
  if (id === "pro") return PLANS.pro;
  return PLANS.esencial;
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

export const MAX_RADIUS_BY_PLAN: Record<PlanId, number> = {
  esencial: 500,
  pro: 5000,
};

export function maxRadiusFor(planId: string | null | undefined): number {
  return planId === "pro" ? MAX_RADIUS_BY_PLAN.pro : MAX_RADIUS_BY_PLAN.esencial;
}
