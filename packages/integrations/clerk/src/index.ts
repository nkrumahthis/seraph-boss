import { createClerkClient, verifyToken } from "@clerk/backend";
import crypto from "node:crypto";

export type SubscriptionStatus = "grace" | "active" | "expired" | "cancelled";

function getRequiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

let cachedClient: ReturnType<typeof createClerkClient> | null = null;

function getClerkClient() {
  if (cachedClient) {
    return cachedClient;
  }

  cachedClient = createClerkClient({
    secretKey: getRequiredEnv("CLERK_SECRET_KEY"),
  });

  return cachedClient;
}

export async function verifyClerkToken(token: string) {
  const payload = await verifyToken(token, {
    secretKey: getRequiredEnv("CLERK_SECRET_KEY"),
  });

  return { userId: payload.sub };
}

export function verifyWebhookSignature(payload: string, headers: Headers) {
  const secret = getRequiredEnv("CLERK_WEBHOOK_SECRET");
  const signature = headers.get("svix-signature");
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");

  if (!signature || !id || !timestamp) {
    return false;
  }

  const signedContent = `${id}.${timestamp}.${payload}`;
  const digest = crypto
    .createHmac("sha256", Buffer.from(secret, "utf8"))
    .update(signedContent)
    .digest("base64");

  return signature.split(" ").some((value) => value.endsWith(digest));
}

export async function syncOrgSubscriptionStatus(
  clerkOrgId: string,
  status: SubscriptionStatus,
) {
  await getClerkClient().organizations.updateOrganizationMetadata(clerkOrgId, {
    publicMetadata: {
      subscriptionStatus: status,
    },
  });
}
