import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db, users } from "@qwikmailer/db";
import { authenticate } from "../middleware/auth.js";
import { ADD_ON_PRICES } from "../config/plans.js";

export async function billingRoutes(app: FastifyInstance) {
  // POST /v1/billing/add-on
  // Note: For now, this is a direct endpoint. In production, it should be protected by admin roles 
  // or triggered via Stripe/Razorpay Webhooks.
  app.post("/add-on", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string; id?: string; role?: string };
    const userId = user.sub || user.id;

    if (!userId) return reply.code(401).send({ success: false, error: "Unauthorized" });

    // Defensive control: prevent arbitrary unbilled quota inflation
    if (user.role !== "admin") {
      return reply.code(403).send({
        success: false,
        error: "Direct quota additions require administrator privileges or a verified payment checkout.",
      });
    }

    const body = z.object({
      emailsToAdd: z.number().int().positive().multipleOf(1000),
    }).parse(req.body);

    const userRec = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!userRec) return reply.code(404).send({ success: false, error: "User not found" });

    if (userRec.plan === "free") {
      return reply.code(400).send({ success: false, error: "Add-ons are not available for the Free plan." });
    }

    await db.execute(sql`UPDATE users SET extra_email_quota = extra_email_quota + ${body.emailsToAdd} WHERE id = ${userId}`);

    return reply.send({
      success: true,
      data: {
        added: body.emailsToAdd,
        message: `Successfully added ${body.emailsToAdd} emails to your quota.`
      }
    });
  });
}
