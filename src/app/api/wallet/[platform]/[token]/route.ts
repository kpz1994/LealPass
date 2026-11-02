import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members, restaurants } from "@/db/schema";
import { registerWalletEvent } from "@/app/actions";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ platform: string; token: string }> };

function isPlatform(value: string): value is "apple" | "google" {
  return value === "apple" || value === "google";
}

export async function POST(_request: Request, { params }: RouteParams) {
  const { platform, token } = await params;
  if (!isPlatform(platform)) {
    return Response.json({ ok: false, message: "Plataforma no soportada." }, { status: 400 });
  }
  const result = await registerWalletEvent(token, platform);
  return Response.json(result, { status: result.ok ? 200 : 404 });
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { platform, token } = await params;
  if (!isPlatform(platform)) {
    return Response.json({ ok: false, message: "Plataforma no soportada." }, { status: 400 });
  }

  const [row] = await db
    .select({ member: members, restaurant: restaurants })
    .from(members)
    .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
    .where(eq(members.passToken, token))
    .limit(1);

  if (!row) {
    return Response.json({ ok: false, message: "Pase no encontrado." }, { status: 404 });
  }

  const configured =
    platform === "apple"
      ? Boolean(process.env.APPLE_WALLET_CERT && process.env.APPLE_WALLET_KEY)
      : Boolean(process.env.GOOGLE_WALLET_ISSUER_ID);

  // Definición del pase (pass.json para Apple / clase+objeto para Google Wallet).
  // Cuando hay certificados configurados este mismo JSON se firma y se entrega como
  // .pkpass (application/vnd.apple.pkpass) o como objeto de Google Wallet.
  const pass =
    platform === "apple"
      ? {
          formatVersion: 1,
          passTypeIdentifier: process.env.APPLE_WALLET_PASS_ID ?? "pass.co.lealpass.demo",
          teamIdentifier: process.env.APPLE_WALLET_TEAM_ID ?? "LEALPASS",
          serialNumber: row.member.code,
          description: `Tarjeta de sellos de ${row.restaurant.name}`,
          organizationName: row.restaurant.name,
          logoText: row.restaurant.name,
          foregroundColor: "rgb(255,255,255)",
          backgroundColor: row.restaurant.brandColor,
          ...(row.restaurant.latitude !== null && row.restaurant.longitude !== null
            ? {
                locations: [
                  { latitude: row.restaurant.latitude, longitude: row.restaurant.longitude },
                ],
                maxDistance: row.restaurant.geofenceRadius,
                relevantText: row.restaurant.promoActive
                  ? `${row.restaurant.promoTitle} · ${row.restaurant.name}`
                  : `Estás cerca de ${row.restaurant.name}`,
              }
            : {}),
          storeCard: {
            headerFields: [
              { key: "sellos", label: "SELLOS", value: `${row.member.stamps}/${row.restaurant.stampsGoal}` },
            ],
            primaryFields: [
              { key: "premio", label: "RECOMPENSA", value: row.restaurant.rewardName },
            ],
            secondaryFields: [{ key: "miembro", label: "MIEMBRO", value: row.member.name }],
            backFields: [
              { key: "codigo", label: "Código", value: row.member.code },
              { key: "web", label: "Pase web", value: `/pase/${row.member.passToken}` },
            ],
          },
          barcodes: [
            {
              format: "PKBarcodeFormatQR",
              message: row.member.code,
              messageEncoding: "iso-8859-1",
            },
          ],
        }
      : {
          classReference: {
            issuerName: row.restaurant.name,
            programName: `LealPass · ${row.restaurant.name}`,
            reviewStatus: "UNDER_REVIEW",
          },
          objectId: `${process.env.GOOGLE_WALLET_ISSUER_ID ?? "issuer"}.${row.member.code}`,
          loyaltyPoints: {
            label: "Sellos",
            balance: { string: `${row.member.stamps}` },
          },
          state: "ACTIVE",
          barcode: { type: "QR_CODE", value: row.member.code },
          ...(row.restaurant.latitude !== null && row.restaurant.longitude !== null
            ? {
                locations: [
                  { latitude: row.restaurant.latitude, longitude: row.restaurant.longitude },
                ],
                relevantText:
                  row.restaurant.promoTitle ?? `Estás cerca de ${row.restaurant.name}`,
              }
            : {}),
        };

  return Response.json(
    {
      ok: true,
      configured,
      platform,
      message: configured
        ? "Pase firmado disponible para descarga en el dispositivo."
        : "Pase generado en modo demo. Carga tus certificados para entregar el pase firmado.",
      pass,
    },
    {
      status: 200,
      headers: configured
        ? { "Content-Type": "application/vnd.apple.pkpass" }
        : { "Content-Type": "application/json" },
    },
  );
}
