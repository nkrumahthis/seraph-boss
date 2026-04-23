import type { NextFunction, Request, Response } from "express";
import { jwtVerify } from "jose";
import { AppError } from "../lib/errors.js";

const secret = process.env.ORIGIN_TOKEN_SECRET;
if (!secret) {
  throw new Error("ORIGIN_TOKEN_SECRET is not set");
}
const secretKey = new TextEncoder().encode(secret);

const ISSUER = "boss-web";
const AUDIENCE = "boss-api";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      origin?: { purpose: string };
    }
  }
}

export function requireOriginToken(purpose: "waitlist" | "feedback" | "public") {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith("Bearer ")) {
        throw new AppError("Missing origin token", "MISSING_ORIGIN_TOKEN", 401);
      }
      const token = header.slice("Bearer ".length);
      const { payload } = await jwtVerify(token, secretKey, {
        issuer: ISSUER,
        audience: AUDIENCE,
      });
      const tokenPurpose = typeof payload.purpose === "string" ? payload.purpose : null;
      if (tokenPurpose !== purpose && tokenPurpose !== "public") {
        throw new AppError("Invalid token purpose", "INVALID_ORIGIN_TOKEN", 403);
      }
      req.origin = { purpose: tokenPurpose };
      next();
    } catch (err) {
      if (err instanceof AppError) {
        next(err);
        return;
      }
      next(new AppError("Invalid origin token", "INVALID_ORIGIN_TOKEN", 401));
    }
  };
}
