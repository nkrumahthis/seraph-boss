export type SubmitPurpose = "waitlist" | "feedback";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function mintOriginToken(purpose: SubmitPurpose): Promise<string> {
  const res = await fetch("/api/origin-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ purpose }),
  });
  if (!res.ok) {
    throw new Error("Could not acquire origin token");
  }
  const { token } = (await res.json()) as { token: string };
  return token;
}

export async function submitToApi<T = unknown>(
  path: "/api/waitlist" | "/api/feedback",
  body: Record<string, unknown>,
): Promise<T> {
  const purpose: SubmitPurpose = path === "/api/waitlist" ? "waitlist" : "feedback";
  const token = await mintOriginToken(purpose);

  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const message =
      (json && typeof json === "object" && "error" in json && typeof json.error === "string"
        ? json.error
        : null) ?? `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return json as T;
}
