import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, and, sql } from "drizzle-orm";
import { db, inboundParse, domains, emails, domainSenders, teams } from "@qwikmailer/db";
import { authenticate } from "../middleware/auth.js";
import crypto from "crypto";

export async function inboundRoutes(app: FastifyInstance) {
  // GET /v1/inbound - List configured parse webhooks
  app.get("/", { preHandler: authenticate }, async (req, reply) => {
    const teamId = (req as any).teamId!;
    
    const parses = await db.query.inboundParse.findMany({
      // @ts-ignore
      where: eq(inboundParse.teamId, teamId),
      with: {
        domain: {
          columns: { domain: true },
        },
      },
    });

    return reply.send({ success: true, data: parses });
  });

  // POST /v1/inbound - Create inbound parse setting
  app.post("/", { preHandler: authenticate }, async (req, reply) => {
    const teamId = (req as any).teamId!;
    const { domainId, subdomain, destinationUrl, spamCheck, sendRaw } = z
      .object({
        domainId: z.string().uuid(),
        subdomain: z.string().min(1),
        destinationUrl: z.string().url(),
        spamCheck: z.boolean().default(false),
        sendRaw: z.boolean().default(false),
      })
      .parse(req.body);

    // Verify domain belongs to user
    const domain = await db.query.domains.findFirst({
      where: eq(domains.id, domainId),
    });

    if (!domain || domain.userId !== (req.user as any).sub) {
      return reply.code(403).send({ success: false, error: "Invalid domain" });
    }

    const [parse] = await db
      .insert(inboundParse)
      .values({
        teamId: teamId, // schema still uses userId
        domainId,
        subdomain,
        destinationUrl,
        spamCheck,
        sendRaw,
      } as any)
      .returning();

    return reply.code(201).send({ success: true, data: parse });
  });

  // DELETE /v1/inbound/:id
  app.delete("/:id", { preHandler: authenticate }, async (req, reply) => {
    const teamId = (req as any).teamId!;
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);

    const deleted = await db
      .delete(inboundParse)
      .where(and(eq(inboundParse.id, id), eq(inboundParse.teamId, teamId)))
      .returning();

    if (!deleted || deleted.length === 0) {
      return reply.code(404).send({ success: false, error: "Inbound webhook not found or unauthorized" });
    }

    return reply.send({ success: true });
  });

  // Helper to ingest an inbound email into the database
  const ingestInboundEmail = async (payload: {
    from: string;
    fromName?: string;
    to: string;
    replyTo?: string;
    subject?: string;
    html?: string;
    text?: string;
    rawHeaders?: any;
    source?: string;
  }) => {
    let cleanTo = payload.to.toLowerCase().trim();
    const toMatch = cleanTo.match(/<([^>]+)>/);
    if (toMatch) cleanTo = toMatch[1].trim();

    let cleanFrom = payload.from.trim();
    let fromName = payload.fromName;
    const fromMatch = cleanFrom.match(/^([^<]+)<([^>]+)>$/);
    if (fromMatch) {
      if (!fromName) fromName = fromMatch[1].trim();
      cleanFrom = fromMatch[2].trim();
    }

    // Try finding the sender identity or domain to identify the team
    const sender = await db.query.domainSenders.findFirst({
      where: eq(sql`LOWER(${domainSenders.email})`, cleanTo),
    });

    let teamId = (sender as any)?.teamId;

    if (!teamId) {
      const domainPart = cleanTo.split("@")[1];
      if (domainPart) {
        const domainRec = await db.query.domains.findFirst({
          where: eq(sql`LOWER(${domains.domain})`, domainPart.toLowerCase()),
        });
        if ((domainRec as any)?.teamId) {
          teamId = (domainRec as any).teamId;
        } else if (domainRec?.userId) {
          const defaultTeam = await db.query.teams.findFirst({
            where: eq(teams.ownerId, domainRec.userId),
          });
          teamId = defaultTeam?.id;
        }
      }
    }

    if (!teamId) {
      // Fallback: lookup by user ownership
      const firstTeam = await db.query.teams.findFirst();
      teamId = firstTeam?.id;
    }

    if (!teamId) {
      throw new Error("No team found for inbound recipient: " + cleanTo);
    }

    const [saved] = await db
      .insert(emails)
      .values({
        teamId,
        batchId: crypto.randomUUID(),
        fromEmail: cleanFrom,
        fromName: fromName || cleanFrom,
        toEmail: cleanTo,
        replyTo: payload.replyTo || cleanFrom,
        subject: payload.subject || "No Subject",
        htmlBody: payload.html || (payload.text ? `<p>${payload.text.replace(/\n/g, "<br/>")}</p>` : ""),
        textBody: payload.text || "",
        status: "delivered",
        deliveredAt: new Date(),
        metadata: {
          direction: "inbound",
          source: payload.source || "inbound_webhook",
          headers: payload.rawHeaders || {},
        },
      })
      .returning();

    return saved;
  };

  // POST /v1/inbound/receive - General / Mailtrap / SendGrid webhook
  app.post("/receive", async (req, reply) => {
    try {
      const body = (req.body as any) || {};
      const to = Array.isArray(body.to) ? body.to[0] : (body.to || body.recipient);
      const from = body.from || body.sender;

      if (!to || !from) {
        return reply.code(400).send({ error: "Missing required fields (to, from)" });
      }

      const email = await ingestInboundEmail({
        from,
        fromName: body.fromName || body.from_name,
        to,
        replyTo: body.replyTo || body.reply_to,
        subject: body.subject,
        html: body.html,
        text: body.text,
        source: "generic_webhook",
      });

      return reply.send({ success: true, id: email.id });
    } catch (err: any) {
      req.log.error(err);
      return reply.code(500).send({ error: err.message || "Failed to process inbound email" });
    }
  });

  // POST /v1/inbound/resend - Resend Inbound Webhook handler
  app.post("/resend", async (req, reply) => {
    try {
      const body = (req.body as any) || {};
      const data = body.data || body;
      const to = Array.isArray(data.to) ? data.to[0] : (data.to || data.recipient);
      const from = data.from || data.sender;

      if (!to || !from) {
        return reply.code(400).send({ error: "Missing required fields (to, from)" });
      }

      const email = await ingestInboundEmail({
        from,
        fromName: data.from_name,
        to,
        replyTo: data.reply_to,
        subject: data.subject,
        html: data.html,
        text: data.text,
        source: "resend_inbound",
      });

      return reply.send({ success: true, id: email.id });
    } catch (err: any) {
      req.log.error(err);
      return reply.code(500).send({ error: err.message || "Failed to process Resend inbound email" });
    }
  });
}
