import { SignJWT } from "jose";

const SECRET = process.env.ORIGIN_TOKEN_SECRET;
const ISSUER = "boss-web";
const AUDIENCE = "boss-api";
const VALID_PURPOSES = new Set(["waitlist", "feedback", "public"]);

export async function POST(request: Request) {
  if (!SECRET) {
    return Response.json(
      { error: "Server misconfigured", code: "MISSING_SECRET" },
      { status: 500 },
    );
  }

  let purpose = "public";
  try {
    const body = (await request.json()) as { purpose?: unknown };
    if (typeof body?.purpose === "string" && VALID_PURPOSES.has(body.purpose)) {
      purpose = body.purpose;
    }
  } catch {
    // empty body is fine — default to 'public'
  }

  const key = new TextEncoder().encode(SECRET);
  const token = await new SignJWT({ purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(key);

  return Response.json(
    { token, purpose, expiresIn: 600 },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
