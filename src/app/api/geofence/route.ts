import { checkProximity } from "@/app/actions";

export const dynamic = "force-dynamic";

type Payload = {
  token?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  platform?: unknown;
};

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value.replace(",", "."));
  return Number.NaN;
}

export async function POST(request: Request) {
  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return Response.json({ ok: false, error: "JSON inválido.", notifications: [] }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const latitude = toNumber(body.latitude);
  const longitude = toNumber(body.longitude);
  const platform =
    body.platform === "apple" || body.platform === "google" ? body.platform : "web";

  if (!token) {
    return Response.json({ ok: false, error: "Falta el token del pase.", notifications: [] }, { status: 400 });
  }

  const result = await checkProximity(token, latitude, longitude, platform);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
