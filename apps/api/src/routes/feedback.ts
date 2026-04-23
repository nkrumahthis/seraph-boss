import { Router } from "express";
import { z } from "zod";
import { db, feedback } from "@repo/db";
import { AppError } from "../lib/errors.js";
import { requireOriginToken } from "../middleware/origin-token.js";

const CategoryEnum = z.enum([
  "confusion",
  "bug_report",
  "feature_request",
  "complaint",
  "praise",
]);

const BodySchema = z.object({
  message: z.string().trim().min(1).max(4000),
  surface: z.enum(["app", "web"]).default("web"),
  categories: z.array(CategoryEnum).max(10).optional(),
  contactEmail: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  contactWhatsapp: z.string().trim().max(40).optional().or(z.literal("")),
  sessionId: z.string().uuid().optional(),
});

export const feedbackRouter: Router = Router();

feedbackRouter.post("/", requireOriginToken("feedback"), async (req, res, next) => {
  try {
    const body = BodySchema.parse(req.body);

    const [row] = await db
      .insert(feedback)
      .values({
        surface: body.surface,
        rawMessage: body.message,
        categories: body.categories ?? [],
        contactEmail: body.contactEmail || null,
        contactWhatsapp: body.contactWhatsapp || null,
        sessionId: body.sessionId ?? null,
      })
      .returning({ id: feedback.id, createdAt: feedback.createdAt });

    if (!row) {
      throw new AppError("Failed to save feedback", "FEEDBACK_WRITE_FAILED", 500);
    }

    res.status(201).json({ id: row.id, createdAt: row.createdAt });
  } catch (err) {
    next(err);
  }
});
