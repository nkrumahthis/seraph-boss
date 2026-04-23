import { Router } from "express";
import { z } from "zod";
import { db, waitlist } from "@repo/db";
import { AppError } from "../lib/errors.js";
import { requireOriginToken } from "../middleware/origin-token.js";

const BodySchema = z.object({
  whatsappNumber: z.string().trim().min(4).max(40),
  firstName: z.string().trim().max(120).optional().or(z.literal("")),
  businessName: z.string().trim().max(200).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(320)
    .optional()
    .or(z.literal("")),
  source: z.string().trim().max(60).optional(),
});

export const waitlistRouter: Router = Router();

waitlistRouter.post("/", requireOriginToken("waitlist"), async (req, res, next) => {
  try {
    const body = BodySchema.parse(req.body);

    const [row] = await db
      .insert(waitlist)
      .values({
        whatsappNumber: body.whatsappNumber,
        firstName: body.firstName || null,
        businessName: body.businessName || null,
        email: body.email || null,
        source: body.source ?? null,
      })
      .onConflictDoUpdate({
        target: waitlist.whatsappNumber,
        set: {
          firstName: body.firstName || null,
          businessName: body.businessName || null,
          email: body.email || null,
          source: body.source ?? null,
        },
      })
      .returning({ id: waitlist.id, createdAt: waitlist.createdAt });

    if (!row) {
      throw new AppError("Failed to save waitlist entry", "WAITLIST_WRITE_FAILED", 500);
    }

    res.status(201).json({ id: row.id, createdAt: row.createdAt });
  } catch (err) {
    next(err);
  }
});
