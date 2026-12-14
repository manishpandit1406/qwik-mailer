import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import crypto from "crypto";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db, emails, suppressionList, reputationLogs, teams, users } from "@qwikmailer/db";
import { createRedisConnection, createAnalyticsQueue } from "@qwikmailer/queue";

const redis = createRedisConnection();
const analyticsQueue = createAnalyticsQueue(redis);

const resendWebhookSchema = z.object({
  type: z.string(),
  created_at: z.string().optional(),
  data: z.object({
    email_id: z.string().optional(),
    from: z.string().optional(),
    to: z.union([z.array(z.string()), z.string()]).optional(),
    subject: z.string().optional(),
    headers: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
    bounce: z.object({
      message: z.string().optional(),
      type: z.string().optional(),
      subType: z.string().optional(),
    }).passthrough().optional(),
    click: z.object({
      link: z.string().optional(),
      ipAddress: z.string().optional(),
      userAgent: z.string().optional(),
    }).passthrough().optional(),
  }).passthrough(),
});

function verifyResendSignature(req: FastifyRequest, rawBody: string): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return true;

  const svixId = req.headers["svix-id"] as string | undefined;
  const svixTimestamp = req.headers["svix-timestamp"] as string | undefined;
  const svixSignature = req.headers["svix-signature"] as string | undefined;

  if (!svixId || !svixTimestamp || !svixSignature) return false;

  const secretKey = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Buffer.from(secretKey, "base64");
  const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", keyBytes)
    .update(signedContent)
    .digest("base64");

  const signatures = svixSignature.split(" ").map((s) => s.split(",")[1] || s);
  return signatures.some((sig) => {
    try {
      return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
    } catch {
      return false;
    }
  });
}

async function applyReputationPenalty(
  userId: string,
  pointsDeduction: number,
  suspendReason: string,
  logReason: string
) {
  const [updatedUser] = await db
    .update(users)
    .set({ reputationScore: sql`reputation_score - ${pointsDeduction}` })
    .where(eq(users.id, userId))
    .returning();

  if (updatedUser && updatedUser.reputationScore <= 0 && !updatedUser.isSuspended) {
    await db
      .update(users)
      .set({
        isSuspended: true,
        suspendReason,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  await db.insert(reputationLogs).values({
    userId,
    points: -pointsDeduction,
    reason: logReason,
  } as any);
}

async function handleResendWebhook(req: FastifyRequest, reply: FastifyReply) {
  try {
    const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    if (!verifyResendSignature(req, rawBody)) {
      return reply.code(401).send({ success: false, error: "Invalid webhook signature" });
    }

    const parsedBody = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const payload = resendWebhookSchema.parse(parsedBody);
    const { type, data } = payload;

    const messageIdHeader = data.headers?.find(
      (h) => h.name.toLowerCase() === "message-id"
    )?.value;
    const lookupId = messageIdHeader || data.email_id;

    if (!lookupId) {
      return reply.send({ success: true });
    }

    const cleanId = lookupId.replace(/^<|>$/g, "");
    const emailRecord = await db.query.emails.findFirst({
      where: sql`${emails.messageId} LIKE ${"%" + cleanId + "%"}`,
    });

    if (!emailRecord) {
      console.log(`[Resend Webhook] Email record not found for id: ${cleanId}`);
      return reply.send({ success: true });
    }

    const emailId = emailRecord.id;
    const teamId = emailRecord.teamId;
    const team = await db.query.teams.findFirst({ where: eq(teams.id, teamId!) });
    const userId = team?.ownerId;

    if (!userId) {
      console.warn(`[Resend Webhook] Could not find owner for team: ${teamId}`);
      return reply.send({ success: true });
    }

    const recipients = Array.isArray(data.to)
      ? data.to
      : data.to
        ? [data.to]
        : [emailRecord.toEmail];

    if (type === "email.bounced") {
      const bounceType = data.bounce?.type || "Permanent";
      const diagnosticCode = data.bounce?.message || "Email bounced";

      for (const recipientEmail of recipients) {
        await analyticsQueue.add("ingest", {
          emailId,
          teamId: teamId!,
          type: "bounced",
          metadata: { error: diagnosticCode, bounceType },
        });

        if (bounceType.toLowerCase() !== "transient") {
          await db
            .insert(suppressionList)
            .values({
              teamId: teamId!,
              email: recipientEmail,
              reason: "bounce",
              addedAt: new Date(),
            } as any)
            .onConflictDoNothing();

          await applyReputationPenalty(
            userId,
            10,
            "Auto-suspended due to high hard bounce rate",
            `Hard bounce from Resend: ${recipientEmail}`
          );
        }
      }
    } else if (type === "email.complained") {
      for (const recipientEmail of recipients) {
        await analyticsQueue.add("ingest", {
          emailId,
          teamId: teamId!,
          type: "complained",
          metadata: { complaintType: "spam" },
        });

        await db
          .insert(suppressionList)
          .values({
            teamId: teamId!,
            email: recipientEmail,
            reason: "complaint",
            addedAt: new Date(),
          } as any)
          .onConflictDoNothing();

        await applyReputationPenalty(
          userId,
          20,
          "Auto-suspended due to high spam complaint rate",
          `Spam complaint from Resend: ${recipientEmail}`
        );
      }
    } else if (type === "email.delivered") {
      await analyticsQueue.add("ingest", {
        emailId,
        teamId: teamId!,
        type: "delivered",
      });
    } else if (type === "email.opened") {
      await analyticsQueue.add("ingest", {
        emailId,
        teamId: teamId!,
        type: "opened",
      });
    } else if (type === "email.clicked") {
      await analyticsQueue.add("ingest", {
        emailId,
        teamId: teamId!,
        type: "clicked",
        url: data.click?.link,
        ip: data.click?.ipAddress,
        userAgent: data.click?.userAgent,
      });
    }

    return reply.send({ success: true });
  } catch (err) {
    req.log.error(err, "Resend Webhook Processing Error");
    return reply.code(400).send({ success: false, error: "Invalid payload" });
  }
}

export async function sesWebhookRoutes(app: FastifyInstance) {
  app.post("/resend", handleResendWebhook);
  app.post("/ses", handleResendWebhook);
}
