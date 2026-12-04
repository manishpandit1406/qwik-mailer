import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { desc, eq, inArray } from "drizzle-orm";
import nodemailer from "nodemailer";
import {
  db,
  domains,
  emails,
  formSubmissions,
  internshipCertificates,
  offerLetters,
  teams,
} from "@qwikmailer/db";
import {
  buildCertVerifyUrl,
  buildCertificateEmailHtml,
  buildCertificateEmailText,
  generateCertificatePdf,
  generateCertVerifyToken,
  getNextSequentialCertCode,
  normalizeCertCode,
} from "../services/internship-certificate.service.js";

function createMailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.resend.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth:
      process.env.SMTP_USER || process.env.SMTP_PASS
        ? {
            user: process.env.SMTP_USER || "resend",
            pass: process.env.SMTP_PASS || "",
          }
        : undefined,
  });
}

function getCertPdfFilename(candidateName: string, certCode: string): string {
  const safeName =
    candidateName
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "Candidate";
  return `${safeName}_SeptetLabs_Certificate_${certCode}.pdf`;
}

export async function internshipCertificatePublicRoutes(app: FastifyInstance) {
  // Strictly private random token verification: https://septetlabs.in/verify/cert/<verifyToken>
  app.get("/verify/:code", async (req, reply) => {
    const { code } = req.params as { code: string };
    const verifyToken = decodeURIComponent(code || "").trim();
    if (!verifyToken) {
      return reply.code(400).send({ success: false, error: "Invalid verification ID" });
    }

    const cert = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.verifyToken, verifyToken),
    });

    if (!cert) {
      return reply.code(404).send({
        success: false,
        verified: false,
        error: "Certificate record not found",
      });
    }

    const isRevoked = cert.status === "revoked";
    const isDraft = cert.status === "draft";

    return reply.send({
      success: true,
      verified: !isRevoked,
      data: {
        verifyToken: cert.verifyToken,
        certCode: cert.certCode,
        certTitle: cert.certTitle,
        candidateName: cert.candidateName,
        position: cert.position,
        department: cert.department,
        startDate: cert.startDate,
        endDate: cert.endDate,
        periodLabel: cert.periodLabel,
        duration: cert.duration,
        reportingManager: cert.reportingManager,
        issuedDate: cert.issuedDate,
        status: cert.status,
        revoked: isRevoked,
        pendingIssue: isDraft,
        verifyUrl: buildCertVerifyUrl(cert.verifyToken),
        sentAt: cert.sentAt,
      },
    });
  });
}

export async function adminInternshipCertificateRoutes(app: FastifyInstance) {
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

  const certBodySchema = z.object({
    certCode: z.string().optional(),
    certTitle: z.string().min(1).default("CERTIFICATE OF INTERNSHIP"),
    candidateName: z.string().min(1),
    candidateEmail: z.string().email(),
    position: z.string().min(1),
    department: z.string().min(1),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    periodLabel: z.string().min(1),
    duration: z.string().min(1),
    reportingManager: z.string().min(1).default("Sankalp Singh"),
    issuedDate: z.string().min(1),
    pronoun: z.enum(["he", "she", "they"]).default("he"),
    contributionsSummary: z.string().optional().nullable(),
    bodyText: z.string().optional().nullable(),
    footerNote: z.string().optional().nullable(),
    status: z.enum(["draft", "issued", "sent", "revoked"]).default("draft"),
  });

  // GET /v1/admin/internship-certificates
  app.get("/", { preHandler: adminOnly }, async (req, reply) => {
    const { search, status } = z
      .object({
        search: z.string().optional(),
        status: z.string().optional(),
      })
      .parse(req.query);

    let list = await db
      .select()
      .from(internshipCertificates)
      .orderBy(desc(internshipCertificates.createdAt));

    if (status && status !== "all") {
      list = list.filter((item) => item.status === status);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.candidateName.toLowerCase().includes(q) ||
          item.candidateEmail.toLowerCase().includes(q) ||
          item.certCode.toLowerCase().includes(q) ||
          item.position.toLowerCase().includes(q)
      );
    }

    const nextCertCode = await getNextSequentialCertCode();
    return reply.send({
      success: true,
      data: list.map((item) => ({
        ...item,
        verifyUrl: buildCertVerifyUrl(item.verifyToken),
      })),
      nextCertCode,
    });
  });

  // GET /v1/admin/internship-certificates/sources (Import from Offer Letters + Form Applicants)
  app.get("/sources", { preHandler: adminOnly }, async (_req, reply) => {
    const offers = await db
      .select()
      .from(offerLetters)
      .orderBy(desc(offerLetters.createdAt));

    const formIds = [
      "ab27b2af-2811-4ad1-8c62-1aaa1523d27c",
      "d1ee67b9-b983-4122-9367-b6b5cb5f56a3",
    ];
    const subs = await db
      .select()
      .from(formSubmissions)
      .where(inArray(formSubmissions.formId, formIds))
      .orderBy(desc(formSubmissions.createdAt));

    const seen = new Set<string>();
    const sources: Array<{
      id: string;
      name: string;
      email: string;
      position: string;
      department: string;
      duration: string;
      sourceType: "Offer Letter" | "Applicant";
    }> = [];

    for (const o of offers) {
      const em = o.candidateEmail.trim().toLowerCase();
      if (seen.has(em)) continue;
      seen.add(em);
      sources.push({
        id: o.id,
        name: o.candidateName,
        email: em,
        position: o.position,
        department: o.department,
        duration: o.duration || "2 Months (Full Tenure)",
        sourceType: "Offer Letter",
      });
    }

    for (const r of subs) {
      const dt = (r.data || {}) as Record<string, any>;
      const em = String(dt["Email Address"] || dt["email"] || "").trim().toLowerCase();
      const name = String(dt["Full Name"] || dt["full_name"] || "").trim();
      if (!em || !name || em === "work.manishpandit1406@gmail.com" || seen.has(em)) continue;
      seen.add(em);

      const isVid = r.formId === "d1ee67b9-b983-4122-9367-b6b5cb5f56a3";
      const rawRole = isVid
        ? "Video Editor"
        : String(dt["Primary Role Applying For"] || "Full-Stack Web Intern").trim();
      const dept = rawRole.toLowerCase().includes("ai")
        ? "AI/ML Research & Development"
        : rawRole.toLowerCase().includes("video")
          ? "Creative & Media"
          : "Software Engineering";

      sources.push({
        id: r.id,
        name,
        email: em,
        position: rawRole,
        department: dept,
        duration: "2 Months (Full Tenure)",
        sourceType: "Applicant",
      });
    }

    return reply.send({ success: true, data: sources });
  });

  // POST /v1/admin/internship-certificates
  app.post("/", { preHandler: adminOnly }, async (req, reply) => {
    const parsed = certBodySchema.parse(req.body);
    const defaultCode = await getNextSequentialCertCode();
    const certCode = normalizeCertCode(parsed.certCode || defaultCode) || defaultCode;

    const existing = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.certCode, certCode),
    });
    if (existing) {
      return reply.code(409).send({ success: false, error: `Certificate ID ${certCode} already exists.` });
    }

    const [created] = await db
      .insert(internshipCertificates)
      .values({
        verifyToken: generateCertVerifyToken(),
        certCode,
        certTitle: parsed.certTitle.trim(),
        candidateName: parsed.candidateName.trim(),
        candidateEmail: parsed.candidateEmail.trim().toLowerCase(),
        position: parsed.position.trim(),
        department: parsed.department.trim(),
        startDate: parsed.startDate.trim(),
        endDate: parsed.endDate.trim(),
        periodLabel: parsed.periodLabel.trim(),
        duration: parsed.duration.trim(),
        reportingManager: parsed.reportingManager.trim(),
        issuedDate: parsed.issuedDate.trim(),
        pronoun: parsed.pronoun,
        contributionsSummary: parsed.contributionsSummary?.trim() || null,
        bodyText: parsed.bodyText?.trim() || null,
        footerNote: parsed.footerNote?.trim() || null,
        status: parsed.status,
      })
      .returning();

    return reply.code(201).send({
      success: true,
      data: { ...created, verifyUrl: buildCertVerifyUrl(created.verifyToken) },
    });
  });

  // PUT /v1/admin/internship-certificates/:id
  app.put("/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.id, id),
    });
    if (!existing) return reply.code(404).send({ success: false, error: "Certificate not found" });

    const parsed = certBodySchema.partial().parse(req.body);
    const nextCode = parsed.certCode ? normalizeCertCode(parsed.certCode) : existing.certCode;

    const [updated] = await db
      .update(internshipCertificates)
      .set({
        certCode: nextCode,
        ...(parsed.certTitle !== undefined && { certTitle: parsed.certTitle.trim() }),
        ...(parsed.candidateName !== undefined && { candidateName: parsed.candidateName.trim() }),
        ...(parsed.candidateEmail !== undefined && {
          candidateEmail: parsed.candidateEmail.trim().toLowerCase(),
        }),
        ...(parsed.position !== undefined && { position: parsed.position.trim() }),
        ...(parsed.department !== undefined && { department: parsed.department.trim() }),
        ...(parsed.startDate !== undefined && { startDate: parsed.startDate.trim() }),
        ...(parsed.endDate !== undefined && { endDate: parsed.endDate.trim() }),
        ...(parsed.periodLabel !== undefined && { periodLabel: parsed.periodLabel.trim() }),
        ...(parsed.duration !== undefined && { duration: parsed.duration.trim() }),
        ...(parsed.reportingManager !== undefined && {
          reportingManager: parsed.reportingManager.trim(),
        }),
        ...(parsed.issuedDate !== undefined && { issuedDate: parsed.issuedDate.trim() }),
        ...(parsed.pronoun !== undefined && { pronoun: parsed.pronoun }),
        ...(parsed.contributionsSummary !== undefined && {
          contributionsSummary: parsed.contributionsSummary?.trim() || null,
        }),
        ...(parsed.bodyText !== undefined && { bodyText: parsed.bodyText?.trim() || null }),
        ...(parsed.footerNote !== undefined && { footerNote: parsed.footerNote?.trim() || null }),
        ...(parsed.status !== undefined && { status: parsed.status }),
        updatedAt: new Date(),
      })
      .where(eq(internshipCertificates.id, id))
      .returning();

    return reply.send({
      success: true,
      data: { ...updated, verifyUrl: buildCertVerifyUrl(updated.verifyToken) },
    });
  });

  // GET /v1/admin/internship-certificates/:id/pdf
  app.get("/:id/pdf", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { download } = z.object({ download: z.string().optional() }).parse(req.query);

    const cert = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.id, id),
    });
    if (!cert) return reply.code(404).send({ success: false, error: "Certificate not found" });

    const pdfBuffer = await generateCertificatePdf(cert);
    const filename = getCertPdfFilename(cert.candidateName, cert.certCode);
    const disp = download === "1" ? "attachment" : "inline";

    return reply
      .header("Content-Type", "application/pdf")
      .header("Content-Disposition", `${disp}; filename="${filename}"`)
      .send(pdfBuffer);
  });

  // GET /v1/admin/internship-certificates/:id/email-preview
  app.get("/:id/email-preview", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const cert = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.id, id),
    });
    if (!cert) return reply.code(404).send({ success: false, error: "Certificate not found" });

    return reply.send({
      success: true,
      data: {
        from: "hello@septetlabs.in",
        replyTo: "contact@septetlabs.in",
        to: cert.candidateEmail,
        subject: `Certificate of Internship Completion – Septet Labs (${cert.certCode})`,
        filename: getCertPdfFilename(cert.candidateName, cert.certCode),
        html: buildCertificateEmailHtml(cert),
        text: buildCertificateEmailText(cert),
        verifyUrl: buildCertVerifyUrl(cert.verifyToken),
      },
    });
  });

  // POST /v1/admin/internship-certificates/:id/send
  app.post("/:id/send", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const cert = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.id, id),
    });
    if (!cert) return reply.code(404).send({ success: false, error: "Certificate not found" });

    const body = z
      .object({
        fromEmail: z.string().email().default("hello@septetlabs.in"),
        replyTo: z.string().email().default("contact@septetlabs.in"),
        bcc: z.string().optional(),
        subject: z.string().optional(),
        customHtml: z.string().optional(),
      })
      .parse(req.body || {});

    const pdfBuffer = await generateCertificatePdf(cert);
    const filename = getCertPdfFilename(cert.candidateName, cert.certCode);
    const subject =
      body.subject?.trim() ||
      `Certificate of Internship Completion – Septet Labs (${cert.certCode})`;
    const html = body.customHtml?.trim() || buildCertificateEmailHtml(cert);
    const text = buildCertificateEmailText(cert);

    const bccList = (body.bcc || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.includes("@"));

    const transporter = createMailTransporter();
    const info = await transporter.sendMail({
      from: `"Septet Labs" <${body.fromEmail}>`,
      to: cert.candidateEmail,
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

    try {
      const domainRec = await db.query.domains.findFirst({
        where: eq(domains.domain, "septetlabs.in"),
      });
      const fallbackTeam = domainRec?.teamId
        ? await db.query.teams.findFirst({ where: eq(teams.id, domainRec.teamId) })
        : await db.query.teams.findFirst();

      if (fallbackTeam) {
        await db.insert(emails).values({
          teamId: fallbackTeam.id,
          domainId: domainRec?.id || null,
          messageId: info.messageId || `<cert-${cert.certCode}-${Date.now()}@septetlabs.in>`,
          fromEmail: body.fromEmail,
          fromName: "Septet Labs",
          toEmail: cert.candidateEmail,
          toName: cert.candidateName,
          replyTo: body.replyTo,
          subject,
          htmlBody: html,
          textBody: text,
          status: "delivered",
          tags: ["certificate", cert.certCode],
          metadata: {
            certCode: cert.certCode,
            bcc: bccList.join(", "),
            attachment: filename,
          },
          sentAt: new Date(),
          deliveredAt: new Date(),
        });
      }
    } catch (logErr) {
      console.warn("[Certificates] Non-fatal email log insert warning:", logErr);
    }

    const [updated] = await db
      .update(internshipCertificates)
      .set({
        status: "sent",
        sentAt: new Date(),
        sentBy: body.fromEmail,
        updatedAt: new Date(),
      })
      .where(eq(internshipCertificates.id, id))
      .returning();

    return reply.send({
      success: true,
      data: {
        ...updated,
        verifyUrl: buildCertVerifyUrl(updated.verifyToken),
        messageId: info.messageId,
      },
    });
  });

  // DELETE /v1/admin/internship-certificates/:id
  app.delete("/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query.internshipCertificates.findFirst({
      where: eq(internshipCertificates.id, id),
    });
    if (!existing) return reply.code(404).send({ success: false, error: "Certificate not found" });

    await db.delete(internshipCertificates).where(eq(internshipCertificates.id, id));
    return reply.send({ success: true, data: { deleted: true } });
  });
}
