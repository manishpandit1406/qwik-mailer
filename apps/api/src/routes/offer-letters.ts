import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { desc, eq, inArray } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db, emails, formSubmissions, offerLetters, domains, teams } from "@qwikmailer/db";
import {
  buildOfferEmailHtml,
  buildOfferEmailText,
  buildVerifyUrl,
  formatRefDisplay,
  generateOfferLetterPdf,
  generateVerifyToken,
  getNextSequentialRef,
  normalizeRefCode,
} from "../services/offer-letter.service.js";

function createMailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.resend.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: process.env.SMTP_USER || process.env.SMTP_PASS
      ? {
          user: process.env.SMTP_USER || "resend",
          pass: process.env.SMTP_PASS || "",
        }
      : undefined,
  });
}

function getOfferPdfFilename(candidateName: string, refCode: string): string {
  const safeName = candidateName.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "") || "Candidate";
  return `${safeName}_SeptetLabs_OfferLetter_${refCode}.pdf`;
}

export async function offerLetterPublicRoutes(app: FastifyInstance) {
  // Public endpoint for QR verification at https://septetlabs.in/verify/<random_verify_token>
  app.get("/verify/:code", async (req, reply) => {
    const { code } = req.params as { code: string };
    const verifyToken = decodeURIComponent(code || "").trim();
    if (!verifyToken) {
      return reply.code(400).send({ success: false, error: "Invalid verification ID" });
    }

    const offer = await db.query.offerLetters.findFirst({
      where: eq(offerLetters.verifyToken, verifyToken),
    });

    if (!offer) {
      return reply.code(404).send({
        success: false,
        verified: false,
        error: "Offer letter record not found",
      });
    }

    const isRevoked = offer.status === "revoked";
    const isDraft = offer.status === "draft";

    return reply.send({
      success: true,
      verified: !isRevoked,
      data: {
        verifyToken: offer.verifyToken,
        refCode: offer.refCode,
        refDisplay: offer.refDisplay,
        candidateName: offer.candidateName,
        position: offer.position,
        department: offer.department,
        workMode: offer.workMode,
        schedule: offer.schedule,
        duration: offer.duration,
        offerDate: offer.offerDate,
        effectiveDate: offer.effectiveDate,
        status: offer.status,
        revoked: isRevoked,
        pendingIssue: isDraft,
        verifyUrl: buildVerifyUrl(offer.verifyToken),
        issuedAt: offer.createdAt,
        sentAt: offer.sentAt,
      },
    });
  });
}

export async function adminOfferLetterRoutes(app: FastifyInstance) {
  const adminOnly = async (
    req: import("fastify").FastifyRequest,
    reply: import("fastify").FastifyReply
  ) => {
    try {
      await req.jwtVerify();
      const payload = req.user as { role: string };
      if (!["admin", "abuse_team"].includes(payload.role)) {
        return reply.code(403).send({ success: false, error: "Forbidden" });
      }
    } catch {
      return reply.code(401).send({ success: false, error: "Unauthorized" });
    }
  };

  const offerBodySchema = z.object({
    refCode: z.string().optional(),
    refDisplay: z.string().optional(),
    candidateName: z.string().min(1),
    candidateEmail: z.string().email(),
    candidatePhone: z.string().optional().nullable(),
    candidateLocation: z.string().optional().nullable(),
    position: z.string().min(1),
    department: z.string().min(1),
    workMode: z.string().default("Part-Time & Remote"),
    schedule: z.string().optional().nullable(),
    duration: z.string().optional().nullable(),
    stipend: z.string().optional().nullable(),
    offerDate: z.string().min(1),
    offerDateShort: z.string().min(1),
    effectiveDate: z.string().optional().nullable(),
    introParagraph: z.string().optional().nullable(),
    exposureParagraph: z.string().optional().nullable(),
    arrangementParagraph: z.string().optional().nullable(),
    responsibilities: z.array(z.string()).default([]),
    termsText: z.string().optional().nullable(),
    status: z.enum(["draft", "issued", "sent", "accepted", "revoked"]).default("draft"),
  });

  // GET /v1/admin/offer-letters
  app.get("/", { preHandler: adminOnly }, async (req, reply) => {
    const { search, status } = z
      .object({
        search: z.string().optional(),
        status: z.string().optional(),
      })
      .parse(req.query);

    let list = await db.select().from(offerLetters).orderBy(desc(offerLetters.createdAt));

    if (status && status !== "all") {
      list = list.filter((item) => item.status === status);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.candidateName.toLowerCase().includes(q) ||
          item.candidateEmail.toLowerCase().includes(q) ||
          item.refCode.toLowerCase().includes(q) ||
          item.refDisplay.toLowerCase().includes(q) ||
          item.position.toLowerCase().includes(q)
      );
    }

    const nextRef = await getNextSequentialRef();
    return reply.send({
      success: true,
      data: list.map((item) => ({
        ...item,
        verifyUrl: buildVerifyUrl(item.verifyToken),
      })),
      nextRef,
    });
  });

  // GET /v1/admin/offer-letters/candidates (Pull applicants from Septet forms to auto-fill)
  app.get("/candidates", { preHandler: adminOnly }, async (_req, reply) => {
    const formIds = [
      "ab27b2af-2811-4ad1-8c62-1aaa1523d27c", // Septet Labs Remote Internship Application
      "d1ee67b9-b983-4122-9367-b6b5cb5f56a3", // Video Editor Hiring Application
    ];

    const rows = await db
      .select()
      .from(formSubmissions)
      .where(inArray(formSubmissions.formId, formIds))
      .orderBy(desc(formSubmissions.createdAt));

    const seen = new Set<string>();
    const candidates: Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      location: string;
      role: string;
      year: string;
      schedule: string;
      duration: string;
      skills: string[];
      project: string;
      source: string;
    }> = [];

    for (const r of rows) {
      const dt = (r.data || {}) as Record<string, any>;
      const email = String(dt["Email Address"] || dt["email"] || "").trim().toLowerCase();
      const name = String(dt["Full Name"] || dt["full_name"] || "").trim();
      if (!email || !name || email === "work.manishpandit1406@gmail.com") continue;
      if (seen.has(email)) continue;
      seen.add(email);

      const isVideoEditor = r.formId === "d1ee67b9-b983-4122-9367-b6b5cb5f56a3";
      candidates.push({
        id: r.id,
        name,
        email,
        phone: String(dt["Phone / WhatsApp Number"] || dt["phone"] || "").trim(),
        location: String(dt["University / College & Current City"] || "").trim(),
        role: isVideoEditor
          ? "Freelance Video Editor"
          : String(dt["Primary Role Applying For"] || "Full-Stack Web Development").trim(),
        year: String(dt["Current Year of Study"] || "").trim(),
        schedule: String(dt["Weekly Time Commitment (Part-Time & Remote)"] || dt["weekly_availability"] || "").trim(),
        duration: String(dt["Earliest Start Date & Preferred Duration"] || "").trim(),
        skills: Array.isArray(dt["Core Skills & Tech Stack"]) ? dt["Core Skills & Tech Stack"] : [],
        project: String(dt["Highlight Your Best Project"] || "").trim(),
        source: isVideoEditor ? "Video Editor" : "Internship",
      });
    }

    return reply.send({ success: true, data: candidates });
  });

  // POST /v1/admin/offer-letters
  app.post("/", { preHandler: adminOnly }, async (req, reply) => {
    const parsed = offerBodySchema.parse(req.body);
    const seq = await getNextSequentialRef();
    const refCode = normalizeRefCode(parsed.refCode || parsed.refDisplay || seq.refCode) || seq.refCode;
    const refDisplay = parsed.refDisplay?.trim() || formatRefDisplay(refCode);

    const existing = await db.query.offerLetters.findFirst({
      where: eq(offerLetters.refCode, refCode),
    });
    if (existing) {
      return reply.code(409).send({ success: false, error: `Reference code ${refDisplay} already exists.` });
    }

    const [created] = await db
      .insert(offerLetters)
      .values({
        verifyToken: generateVerifyToken(),
        refCode,
        refDisplay,
        candidateName: parsed.candidateName.trim(),
        candidateEmail: parsed.candidateEmail.trim().toLowerCase(),
        candidatePhone: parsed.candidatePhone?.trim() || null,
        candidateLocation: parsed.candidateLocation?.trim() || null,
        position: parsed.position.trim(),
        department: parsed.department.trim(),
        workMode: parsed.workMode.trim(),
        schedule: parsed.schedule?.trim() || null,
        duration: parsed.duration?.trim() || null,
        stipend: parsed.stipend?.trim() || null,
        offerDate: parsed.offerDate.trim(),
        offerDateShort: parsed.offerDateShort.trim(),
        effectiveDate: parsed.effectiveDate?.trim() || null,
        introParagraph: parsed.introParagraph?.trim() || null,
        exposureParagraph: parsed.exposureParagraph?.trim() || null,
        arrangementParagraph: parsed.arrangementParagraph?.trim() || null,
        responsibilities: parsed.responsibilities.filter((r) => r.trim().length > 0),
        termsText: parsed.termsText?.trim() || null,
        status: parsed.status,
      })
      .returning();

    return reply.code(201).send({
      success: true,
      data: { ...created, verifyUrl: buildVerifyUrl(created.verifyToken) },
    });
  });

  // PUT /v1/admin/offer-letters/:id
  app.put("/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query.offerLetters.findFirst({ where: eq(offerLetters.id, id) });
    if (!existing) return reply.code(404).send({ success: false, error: "Offer letter not found" });

    const parsed = offerBodySchema.partial().parse(req.body);
    const nextRefCode = parsed.refCode
      ? normalizeRefCode(parsed.refCode)
      : parsed.refDisplay
        ? normalizeRefCode(parsed.refDisplay)
        : existing.refCode;
    const nextRefDisplay = parsed.refDisplay?.trim() || (parsed.refCode ? formatRefDisplay(nextRefCode) : existing.refDisplay);

    const [updated] = await db
      .update(offerLetters)
      .set({
        refCode: nextRefCode,
        refDisplay: nextRefDisplay,
        ...(parsed.candidateName !== undefined && { candidateName: parsed.candidateName.trim() }),
        ...(parsed.candidateEmail !== undefined && { candidateEmail: parsed.candidateEmail.trim().toLowerCase() }),
        ...(parsed.candidatePhone !== undefined && { candidatePhone: parsed.candidatePhone?.trim() || null }),
        ...(parsed.candidateLocation !== undefined && { candidateLocation: parsed.candidateLocation?.trim() || null }),
        ...(parsed.position !== undefined && { position: parsed.position.trim() }),
        ...(parsed.department !== undefined && { department: parsed.department.trim() }),
        ...(parsed.workMode !== undefined && { workMode: parsed.workMode.trim() }),
        ...(parsed.schedule !== undefined && { schedule: parsed.schedule?.trim() || null }),
        ...(parsed.duration !== undefined && { duration: parsed.duration?.trim() || null }),
        ...(parsed.stipend !== undefined && { stipend: parsed.stipend?.trim() || null }),
        ...(parsed.offerDate !== undefined && { offerDate: parsed.offerDate.trim() }),
        ...(parsed.offerDateShort !== undefined && { offerDateShort: parsed.offerDateShort.trim() }),
        ...(parsed.effectiveDate !== undefined && { effectiveDate: parsed.effectiveDate?.trim() || null }),
        ...(parsed.introParagraph !== undefined && { introParagraph: parsed.introParagraph?.trim() || null }),
        ...(parsed.exposureParagraph !== undefined && { exposureParagraph: parsed.exposureParagraph?.trim() || null }),
        ...(parsed.arrangementParagraph !== undefined && { arrangementParagraph: parsed.arrangementParagraph?.trim() || null }),
        ...(parsed.responsibilities !== undefined && {
          responsibilities: parsed.responsibilities.filter((r) => r.trim().length > 0),
        }),
        ...(parsed.termsText !== undefined && { termsText: parsed.termsText?.trim() || null }),
        ...(parsed.status !== undefined && { status: parsed.status }),
        updatedAt: new Date(),
      })
      .where(eq(offerLetters.id, id))
      .returning();

    return reply.send({
      success: true,
      data: { ...updated, verifyUrl: buildVerifyUrl(updated.verifyToken) },
    });
  });

  // GET /v1/admin/offer-letters/:id/pdf
  app.get("/:id/pdf", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { download } = z.object({ download: z.string().optional() }).parse(req.query);

    const offer = await db.query.offerLetters.findFirst({ where: eq(offerLetters.id, id) });
    if (!offer) return reply.code(404).send({ success: false, error: "Offer letter not found" });

    const pdfBuffer = await generateOfferLetterPdf(offer);
    const filename = getOfferPdfFilename(offer.candidateName, offer.refCode);
    const disp = download === "1" ? "attachment" : "inline";

    return reply
      .header("Content-Type", "application/pdf")
      .header("Content-Disposition", `${disp}; filename="${filename}"`)
      .send(pdfBuffer);
  });

  // GET /v1/admin/offer-letters/:id/email-preview
  app.get("/:id/email-preview", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const offer = await db.query.offerLetters.findFirst({ where: eq(offerLetters.id, id) });
    if (!offer) return reply.code(404).send({ success: false, error: "Offer letter not found" });

    return reply.send({
      success: true,
      data: {
        from: "hello@septetlabs.in",
        replyTo: "contact@septetlabs.in",
        to: offer.candidateEmail,
        subject: `Congratulations on Your Selection – Offer Letter from Septet Labs (${offer.refCode})`,
        filename: getOfferPdfFilename(offer.candidateName, offer.refCode),
        html: buildOfferEmailHtml(offer),
        text: buildOfferEmailText(offer),
        verifyUrl: buildVerifyUrl(offer.verifyToken),
      },
    });
  });

  // POST /v1/admin/offer-letters/:id/send
  app.post("/:id/send", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const offer = await db.query.offerLetters.findFirst({ where: eq(offerLetters.id, id) });
    if (!offer) return reply.code(404).send({ success: false, error: "Offer letter not found" });

    const body = z
      .object({
        fromEmail: z.string().email().default("hello@septetlabs.in"),
        replyTo: z.string().email().default("contact@septetlabs.in"),
        bcc: z.string().optional(),
        subject: z.string().optional(),
        customHtml: z.string().optional(),
      })
      .parse(req.body || {});

    const pdfBuffer = await generateOfferLetterPdf(offer);
    const filename = getOfferPdfFilename(offer.candidateName, offer.refCode);
    const subject =
      body.subject?.trim() ||
      `Congratulations on Your Selection – Offer Letter from Septet Labs`;
    const html = body.customHtml?.trim() || buildOfferEmailHtml(offer);
    const text = buildOfferEmailText(offer);

    const bccList = (body.bcc || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.includes("@"));

    const transporter = createMailTransporter();
    const info = await transporter.sendMail({
      from: `"Septet Labs" <${body.fromEmail}>`,
      to: offer.candidateEmail,
      replyTo: body.replyTo,
      ...(bccList.length > 0 && { bcc: bccList }),
      subject,
      html,
      text,
      attachments: [
        {
          filename,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    // Record email in emails log table if Septet team exists
    try {
      const domainRec = await db.query.domains.findFirst({ where: eq(domains.domain, "septetlabs.in") });
      const fallbackTeam = domainRec?.teamId
        ? await db.query.teams.findFirst({ where: eq(teams.id, domainRec.teamId) })
        : await db.query.teams.findFirst();

      if (fallbackTeam) {
        await db.insert(emails).values({
          teamId: fallbackTeam.id,
          domainId: domainRec?.id || null,
          messageId: info.messageId || `<offer-${offer.refCode}-${Date.now()}@septetlabs.in>`,
          fromEmail: body.fromEmail,
          fromName: "Septet Labs",
          toEmail: offer.candidateEmail,
          toName: offer.candidateName,
          replyTo: body.replyTo,
          subject,
          htmlBody: html,
          textBody: text,
          status: "delivered",
          tags: ["offer-letter", offer.refCode],
          metadata: {
            refCode: offer.refCode,
            refDisplay: offer.refDisplay,
            bcc: bccList.join(", "),
            attachment: filename,
          },
          sentAt: new Date(),
          deliveredAt: new Date(),
        });
      }
    } catch (logErr) {
      console.warn("[OfferLetters] Non-fatal email log insert warning:", logErr);
    }

    const [updated] = await db
      .update(offerLetters)
      .set({
        status: "sent",
        sentAt: new Date(),
        sentBy: body.fromEmail,
        updatedAt: new Date(),
      })
      .where(eq(offerLetters.id, id))
      .returning();

    return reply.send({
      success: true,
      data: {
        ...updated,
        verifyUrl: buildVerifyUrl(updated.verifyToken),
        messageId: info.messageId,
      },
    });
  });

  // DELETE /v1/admin/offer-letters/:id
  app.delete("/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query.offerLetters.findFirst({ where: eq(offerLetters.id, id) });
    if (!existing) return reply.code(404).send({ success: false, error: "Offer letter not found" });

    await db.delete(offerLetters).where(eq(offerLetters.id, id));
    return reply.send({ success: true, data: { deleted: true } });
  });
}
