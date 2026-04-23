"use server";

import { SignJWT } from "jose";

const SECRET = process.env.ORIGIN_TOKEN_SECRET;
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function mintToken(purpose: string) {
  if (!SECRET) {
    console.error("ORIGIN_TOKEN_SECRET is not defined");
    throw new Error("Server configuration error");
  }
  
  const key = new TextEncoder().encode(SECRET);
  return await new SignJWT({ purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("boss-web")
    .setAudience("boss-api")
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(key);
}

export async function joinWaitlistAction(data: {
  whatsappNumber: string;
  firstName?: string;
  businessName?: string;
  email?: string;
  source: string;
}) {
  try {
    const token = await mintToken("waitlist");

    const res = await fetch(`${API_URL}/api/waitlist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const text = await res.text();
    const json = text ? JSON.parse(text) : null;

    if (!res.ok) {
      console.error("API error:", json);
      return { 
        success: false, 
        error: json?.error || `API responded with status ${res.status}` 
      };
    }

    return { success: true };
  } catch (err) {
    console.error("Server Action Error:", err);
    return { 
      success: false, 
      error: "Something went wrong. Please try again later." 
    };
  }
}

export async function submitFeedbackAction(data: {
  name?: string;
  email?: string;
  message: string;
  source: string;
}) {
  try {
    const token = await mintToken("feedback");

    const res = await fetch(`${API_URL}/api/feedback`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const text = await res.text();
    const json = text ? JSON.parse(text) : null;

    if (!res.ok) {
      console.error("API error (feedback):", json);
      return { 
        success: false, 
        error: json?.error || `API responded with status ${res.status}` 
      };
    }

    return { success: true };
  } catch (err) {
    console.error("Server Action Error (feedback):", err);
    return { 
      success: false, 
      error: "Something went wrong. Please try again later." 
    };
  }
}
