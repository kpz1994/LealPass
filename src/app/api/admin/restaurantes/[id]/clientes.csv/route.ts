import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, restaurants } from "@/db/schema";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function cell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const restaurantId = Number(id);
  if (!Number.isInteger(restaurantId) || restaurantId <= 0) {
    return Response.json({ error: "Restaurante no válido" }, { status: 400 });
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId))
    .limit(1);

  if (!restaurant) {
    return Response.json({ error: "Restaurante no encontrado" }, { status: 404 });
  }

  const rows = await db
    .select()
    .from(members)
    .where(eq(members.restaurantId, restaurantId))
    .orderBy(desc(members.createdAt));

  const header = [
    "id",
    "nombre",
    "correo",
    "telefono",
    "codigo",
    "sellos_actuales",
    "meta_sellos",
    "visitas_totales",
    "premios_canjeados",
    "apple_wallet",
    "google_wallet",
    "alertas_cercania",
    "registrado",
    "ultima_visita",
    "pase_url",
  ];

  const lines = [header.join(",")];
  for (const member of rows) {
    lines.push(
      [
        member.id,
        member.name,
        member.email,
        member.phone,
        member.code,
        member.stamps,
        restaurant.stampsGoal,
        member.totalStamps,
        member.rewardsClaimed,
        member.appleInstalled ? "si" : "no",
        member.googleInstalled ? "si" : "no",
        member.proximityOptIn ? "si" : "no",
        member.createdAt.toISOString(),
        member.lastVisitAt ? member.lastVisitAt.toISOString() : "",
        `/pase/${member.passToken}`,
      ]
        .map(cell)
        .join(","),
    );
  }

  const csv = `\uFEFF${lines.join("\n")}`;
  const slug = restaurant.slug || `restaurante-${restaurant.id}`;

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="clientes-${slug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
