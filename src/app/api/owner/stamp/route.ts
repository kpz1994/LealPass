import { and, asc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { members, visits } from "@/db/schema";
import { restaurantSessionId } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Marcación de sellos por parte del dueño o del staff.
 *
 * Es un route handler y no una Server Action porque el dueño marca sellos
 * mientras atiende y así la respuesta es instantánea y no recarga la página.
 * Busca al cliente por nombre, código, teléfono o correo.
 */
export async function POST(request: Request) {
  const restaurantId = await restaurantSessionId();
  if (!restaurantId) {
    return Response.json(
      { ok: false, error: "Tu sesión expiró. Entra de nuevo a tu panel." },
      { status: 401 },
    );
  }

  let body: { query?: unknown; mode?: unknown };
  try {
    body = (await request.json()) as { query?: unknown; mode?: unknown };
  } catch {
    return Response.json({ ok: false, error: "Solicitud inválida." }, { status: 400 });
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  const mode = body.mode === "remove" ? "remove" : "add";

  if (query.length < 3) {
    return Response.json(
      { ok: false, error: "Escribe al menos 3 caracteres para buscar al cliente." },
      { status: 400 },
    );
  }

  const like = `%${query}%`;
  const found = await db
    .select()
    .from(members)
    .where(
      and(
        eq(members.restaurantId, restaurantId),
        or(
          ilike(members.name, like),
          ilike(members.code, like),
          ilike(members.phone, like),
          ilike(members.email, like),
        ),
      ),
    )
    .orderBy(asc(members.name))
    .limit(1);

  if (found.length === 0) {
    return Response.json(
      { ok: false, error: `No encontramos a un cliente con "${query}" en tu local.` },
      { status: 404 },
    );
  }

  const member = found[0];

  if (mode === "remove") {
    if (member.stamps <= 0) {
      return Response.json(
        { ok: false, error: `${member.name} no tiene sellos para quitar.` },
        { status: 400 },
      );
    }
    await db
      .update(members)
      .set({ stamps: member.stamps - 1 })
      .where(eq(members.id, member.id));
    await db.insert(visits).values({
      restaurantId,
      memberId: member.id,
      kind: "canje",
      stamps: 0,
      note: "Sello quitado manualmente por el local",
    });
    return Response.json({
      ok: true,
      message: `Sello quitado a ${member.name}. Ahora tiene ${member.stamps - 1}.`,
      stamps: member.stamps - 1,
      name: member.name,
    });
  }

  const nextStamps = member.stamps + 1;
  await db
    .update(members)
    .set({
      stamps: nextStamps,
      totalStamps: member.totalStamps + 1,
      lastVisitAt: new Date(),
    })
    .where(eq(members.id, member.id));

  await db.insert(visits).values({
    restaurantId,
    memberId: member.id,
    kind: "sello",
    stamps: 1,
    note: "Sello marcado por el local",
  });

  return Response.json({
    ok: true,
    message: `Sello ${nextStamps} marcado a ${member.name}.`,
    stamps: nextStamps,
    name: member.name,
  });
}
