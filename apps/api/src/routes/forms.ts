import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, and, desc, sql, count, or, ilike } from "drizzle-orm";
import { db, forms, formSubmissions, formViews, contacts, contactListMembers, teams, users, teamMembers } from "@qwikmailer/db";
import { authenticate, requireTeamRole, requireScope } from "../middleware/auth.js";
import { safeFetch } from "../utils/ssrf.js";
import {
  isSeptetLabsForm,
  sendFormSubmissionConfirmationEmail,
  sendFormSubmissionAdminNotification,
  sendInterviewSlotAllocationEmail,
  sendCheckinInactiveReportEmail,
} from "../services/email.service.js";
import {
  buildCheckinReportArtifacts,
  DEFAULT_CHECKIN_REPORT_EMAIL,
  isCheckinForm,
} from "../services/checkin-report.service.js";
import {
  extractSubmissionMeta,
  findDuplicateSubmissionRow,
  reserveSequentialSlotInTx,
  type SequentialInterviewConfig,
  type SubmissionSlotMeta,
} from "../services/interview-slot.service.js";
import {
  FormUploadValidationError,
  normalizeFileFieldUrlValue,
  uploadFormSubmissionFile,
} from "../services/form-upload.service.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function canAccessForm(formTeamId: string, user: any, requiredRoles = ["owner", "admin", "member", "viewer"]): Promise<boolean> {
  if (!user) return false;
  if (user.role === "admin") return true; // Platform superadmin can access any form
  const userId = user.sub || user.id;
  if (!userId) return false;

  // Check if user owns the team
  const ownedTeam = await db.query.teams.findFirst({
    where: and(eq(teams.id, formTeamId), eq(teams.ownerId, userId)),
  });
  if (ownedTeam) return true;

  // Check team membership
  const member = await db.query.teamMembers.findFirst({
    where: and(eq(teamMembers.teamId, formTeamId), eq(teamMembers.userId, userId)),
  });
  if (member && requiredRoles.includes(member.role)) return true;

  return false;
}

function normalizeFormSchema(rawSchema: any[]): any[] {
  if (!Array.isArray(rawSchema)) return [];
  return rawSchema.map((f: any, idx: number) => ({
    ...f,
    id: f.id || f.name || `field_${idx + 1}`,
    name: f.name || f.label?.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "") || `field_${idx + 1}`,
  }));
}

async function resolveFormId(idOrSlug: string): Promise<string | null> {
  if (!idOrSlug) return null;
  if (UUID_REGEX.test(idOrSlug)) return idOrSlug;

  const cleaned = idOrSlug.replace(/[-_]/g, " ").trim();
  const activeFound = await db.query.forms.findFirst({
    where: and(
      or(
        ilike(forms.name, `%${cleaned}%`),
        ilike(forms.name, `%${idOrSlug}%`)
      ),
      eq(forms.status, "active")
    ),
    columns: { id: true },
  });
  if (activeFound?.id) return activeFound.id;

  const anyFound = await db.query.forms.findFirst({
    where: or(
      ilike(forms.name, `%${cleaned}%`),
      ilike(forms.name, `%${idOrSlug}%`)
    ),
    columns: { id: true },
  });
  return anyFound?.id || null;
}

async function upsertFormViewRecord(params: {
  formId: string;
  teamId: string;
  viewerKey: string;
  viewerEmail?: string | null;
  viewerName?: string | null;
  source: "google" | "anonymous";
  ip?: string | null;
  userAgent?: string | null;
}) {
  const { formId, teamId, viewerKey, viewerEmail, viewerName, source, ip, userAgent } = params;
  const cleanEmail = viewerEmail ? viewerEmail.trim().toLowerCase() : null;
  const cleanName = viewerName ? viewerName.trim() : null;
  const cleanIp = ip ? String(ip).slice(0, 45) : null;
  const cleanUa = userAgent ? String(userAgent) : null;

  await db
    .insert(formViews)
    .values({
      formId,
      teamId,
      viewerKey,
      viewerEmail: cleanEmail,
      viewerName: cleanName,
      source,
      ip: cleanIp,
      userAgent: cleanUa,
      viewCount: 1,
      createdAt: new Date(),
      lastViewedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [formViews.formId, formViews.viewerKey],
      set: {
        viewerEmail: cleanEmail ? cleanEmail : sql`${formViews.viewerEmail}`,
        viewerName: cleanName ? cleanName : sql`${formViews.viewerName}`,
        ip: cleanIp ? cleanIp : sql`${formViews.ip}`,
        userAgent: cleanUa ? cleanUa : sql`${formViews.userAgent}`,
        viewCount: sql`${formViews.viewCount} + 1`,
        lastViewedAt: new Date(),
      },
    });
}

function sanitizePublicFormSettings(settings: Record<string, any> | null | undefined) {
  if (!settings || typeof settings !== "object") return {};
  const { sequentialInterviewSchedule, ...rest } = settings;
  return {
    ...rest,
    ...(sequentialInterviewSchedule
      ? { sequentialInterviewSchedule: { enabled: !!sequentialInterviewSchedule.enabled } }
      : {}),
  };
}

async function verifyGoogleIdToken(token: string): Promise<{ email: string; name?: string } | null> {
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`);
    if (!res.ok) return null;
    const info = (await res.json()) as any;
    if (info && info.email && (info.email_verified === "true" || info.email_verified === true)) {
      if (info.iss !== "accounts.google.com" && info.iss !== "https://accounts.google.com") {
        return null;
      }
      return {
        email: String(info.email).trim().toLowerCase(),
        name: info.name ? String(info.name).trim() : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function maybeTriggerCheckinInactiveReport(previousForm: any, updatedForm: any) {
  if (!previousForm || !updatedForm) return null;
  if (previousForm.status === "inactive" || updatedForm.status !== "inactive") return null;

  const settings = (updatedForm.settings || {}) as Record<string, any>;
  if (!isCheckinForm({ id: updatedForm.id, name: updatedForm.name, settings })) {
    return null;
  }

  const targetEmail =
    (settings?.checkinExportEmail && String(settings.checkinExportEmail).trim()) ||
    DEFAULT_CHECKIN_REPORT_EMAIL;
  const scheduleCfg = (settings?.sequentialInterviewSchedule || {}) as SequentialInterviewConfig;

  try {
    const artifacts = await buildCheckinReportArtifacts({
      id: updatedForm.id,
      name: updatedForm.name,
      schema: updatedForm.schema,
    });

    await sendCheckinInactiveReportEmail({
      toEmail: targetEmail,
      formName: artifacts.formName,
      formId: artifacts.formId,
      closedAtIst: artifacts.closedAtIst,
      rows: artifacts.rows,
      excelBuffer: artifacts.excelBuffer,
      excelFilename: artifacts.excelFilename,
      pdfBuffer: artifacts.pdfBuffer,
      pdfFilename: artifacts.pdfFilename,
      fromEmail: scheduleCfg.fromEmail || "hr@septetlabs.in",
      fromName: scheduleCfg.fromName || "Septet Labs",
      replyTo: scheduleCfg.replyTo || "hr@septetlabs.in",
    });

    return { triggered: true, sent: true, toEmail: targetEmail, count: artifacts.rows.length };
  } catch (err: any) {
    console.error(`[Forms] Failed to send check-in inactive report to ${targetEmail}:`, err);
    return {
      triggered: true,
      sent: false,
      toEmail: targetEmail,
      error: err?.message || "Failed to send check-in report",
    };
  }
}

export async function formRoutes(app: FastifyInstance) {
  const formSchema = z.object({
    name: z.string().min(1).max(255),
    status: z.enum(["active", "draft", "inactive"]).default("draft"),
    schema: z.array(z.any()).default([]),
    design: z.record(z.any()).default({}),
    settings: z.record(z.any()).default({}),
  });

  // GET /v1/forms
  app.get("/", { preHandler: [authenticate, requireScope("forms:read")] }, async (req, reply) => {
    const teamId = req.teamId!;
    const userForms = await db.query.forms.findMany({
      where: eq(forms.teamId, teamId),
      orderBy: [desc(forms.createdAt)],
    });
    return reply.send({ success: true, data: userForms });
  });

  // POST /v1/forms
  app.post("/", { preHandler: [authenticate, requireTeamRole(["owner", "admin", "member"]), requireScope("forms:write")] }, async (req, reply) => {
    const teamId = req.teamId!;
    const body = formSchema.parse(req.body);
    const normalizedSchema = normalizeFormSchema(body.schema);
    const [newForm] = await db.insert(forms).values({
      teamId,
      ...body,
      schema: normalizedSchema,
      settings: {
        requireGoogleAuth: true,
        ...(body.settings || {}),
      },
    }).returning();
    return reply.code(201).send({ success: true, data: newForm });
  });

  // GET /v1/forms/:id
  app.get("/:id", { preHandler: [authenticate, requireScope("forms:read")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden: You do not have access to this form" });

    return reply.send({ success: true, data: form });
  });

  // PUT /v1/forms/:id
  app.put("/:id", { preHandler: [authenticate, requireScope("forms:write")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = formSchema.partial().parse(req.body);

    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user, ["owner", "admin", "member"]);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden: Insufficient permissions to edit this form" });

    const updateData: any = { ...body, updatedAt: new Date() };
    if (body.schema) {
      updateData.schema = normalizeFormSchema(body.schema);
    }
    
    const [updatedForm] = await db
      .update(forms)
      .set(updateData)
      .where(eq(forms.id, id))
      .returning();

    const checkinReport = await maybeTriggerCheckinInactiveReport(form, updatedForm);

    return reply.send({
      success: true,
      data: updatedForm,
      ...(checkinReport ? { checkinReport } : {}),
    });
  });

  // PATCH /v1/forms/:id/status
  app.patch("/:id/status", { preHandler: [authenticate, requireScope("forms:write")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { status } = z.object({
      status: z.enum(["active", "draft", "inactive"]),
    }).parse(req.body);

    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user, ["owner", "admin", "member"]);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden: Insufficient permissions to update form status" });

    const [updated] = await db
      .update(forms)
      .set({ status, updatedAt: new Date() })
      .where(eq(forms.id, id))
      .returning();

    const checkinReport = await maybeTriggerCheckinInactiveReport(form, updated);

    return reply.send({
      success: true,
      data: updated,
      ...(checkinReport ? { checkinReport } : {}),
    });
  });

  // PATCH /v1/forms/:id/notifications
  app.patch("/:id/notifications", { preHandler: [authenticate, requireScope("forms:write")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { notifyAdmin, notifyEmail } = z.object({
      notifyAdmin: z.boolean(),
      notifyEmail: z.string().optional().nullable(),
    }).parse(req.body);

    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user, ["owner", "admin", "member"]);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden" });

    const currentSettings = (form.settings || {}) as Record<string, any>;
    const updatedSettings = {
      ...currentSettings,
      notifyAdmin,
      ...(notifyEmail !== undefined ? { notifyEmail } : {}),
    };

    const [updated] = await db
      .update(forms)
      .set({ settings: updatedSettings, updatedAt: new Date() })
      .where(eq(forms.id, id))
      .returning();

    return reply.send({ success: true, data: updated });
  });

  // DELETE /v1/forms/:id
  app.delete("/:id", { preHandler: [authenticate, requireScope("forms:delete")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user, ["owner", "admin"]);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden" });

    const body = (req.body || {}) as { confirmName?: string };
    if (body.confirmName !== undefined && body.confirmName.trim() !== form.name.trim()) {
      return reply.code(400).send({ success: false, error: "Form name confirmation does not match." });
    }

    const [deletedForm] = await db.delete(forms)
      .where(eq(forms.id, id))
      .returning();
      
    return reply.send({ success: true, message: "Form deleted" });
  });

  // ─── Submissions ──────────────────────────────────────────────────────────

  // GET /v1/forms/:id/submissions — paginated
  app.get("/:id/submissions", { preHandler: [authenticate, requireScope("submissions:read")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { page = "1", limit = "50" } = req.query as { page?: string; limit?: string };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (pageNum - 1) * limitNum;

    // Verify form exists and user has access
    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id)
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden" });

    // Total count
    const [{ total }] = await db
      .select({ total: count() })
      .from(formSubmissions)
      .where(eq(formSubmissions.formId, id));

    const data = await db.query.formSubmissions.findMany({
      where: eq(formSubmissions.formId, id),
      orderBy: [desc(formSubmissions.createdAt)],
      limit: limitNum,
      offset,
    });

    return reply.send({
      success: true,
      data,
      total: Number(total),
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(Number(total) / limitNum),
    });
  });

  // GET /v1/forms/:id/submissions/export — CSV download
  // NOTE: This route must be registered BEFORE /:id/submissions/:subId to avoid routing conflict
  app.get("/:id/submissions/export", { preHandler: [authenticate, requireScope("submissions:read")] }, async (req, reply) => {
    const teamId = req.teamId!;
    const { id } = req.params as { id: string };

    const form = await db.query.forms.findFirst({
      where: and(eq(forms.id, id), eq(forms.teamId, teamId))
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const allSubmissions = await db.query.formSubmissions.findMany({
      where: and(eq(formSubmissions.formId, id), eq(formSubmissions.teamId, teamId)),
      orderBy: [desc(formSubmissions.createdAt)],
    });

    if (allSubmissions.length === 0) {
      // Return an empty CSV with just a header row
      const safeFormName = (form.name || "submissions").replace(/[^a-z0-9_-]/gi, "_");
      reply.header("Content-Type", "text/csv; charset=utf-8");
      reply.header("Content-Disposition", `attachment; filename="${safeFormName}_submissions.csv"`);
      return reply.send("id,submitted_at,ip\n");
    }

    // Collect all unique data keys across all submissions (preserve insertion order)
    const dataKeySet = new Set<string>();
    for (const sub of allSubmissions) {
      Object.keys(sub.data ?? {}).forEach(k => dataKeySet.add(k));
    }
    const dataKeys = Array.from(dataKeySet);

    // Build CSV
    const escape = (val: any): string => {
      const str = val === null || val === undefined ? "" : String(val);
      // Wrap in quotes if it contains comma, newline or quote
      if (str.includes(",") || str.includes("\n") || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = ["id", "submitted_at", "ip", ...dataKeys];
    const rows = allSubmissions.map(sub => [
      escape(sub.id),
      escape(sub.createdAt ? new Date(sub.createdAt).toISOString() : ""),
      escape(sub.ip ?? ""),
      ...dataKeys.map(k => escape((sub.data as any)?.[k] ?? "")),
    ]);

    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const safeFormName = (form.name || "submissions").replace(/[^a-z0-9_-]/gi, "_");

    reply.header("Content-Type", "text/csv; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="${safeFormName}_submissions.csv"`);
    return reply.send(csv);
  });

  // DELETE /v1/forms/:id/submissions/:subId
  app.delete("/:id/submissions/:subId", {
    preHandler: [authenticate, requireTeamRole(["owner", "admin", "member"]), requireScope("forms:delete")],
  }, async (req, reply) => {
    const teamId = req.teamId!;
    const { id, subId } = req.params as { id: string; subId: string };

    // Verify form belongs to team
    const form = await db.query.forms.findFirst({
      where: and(eq(forms.id, id), eq(forms.teamId, teamId))
    });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const [deleted] = await db
      .delete(formSubmissions)
      .where(
        and(
          eq(formSubmissions.id, subId),
          eq(formSubmissions.formId, id),
          eq(formSubmissions.teamId, teamId)
        )
      )
      .returning();

    if (!deleted) return reply.code(404).send({ success: false, error: "Submission not found" });

    // Decrement submissions counter on the form
    await db.execute(sql`UPDATE forms SET submissions = GREATEST(submissions - 1, 0) WHERE id = ${id}`);

    return reply.send({ success: true, message: "Submission deleted" });
  });

  // ─── Views ─────────────────────────────────────────────────────────────────

  // GET /v1/forms/:id/views — paginated list of form viewers correlated with submissions
  app.get("/:id/views", { preHandler: [authenticate, requireScope("submissions:read")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { page = "1", limit = "50" } = req.query as { page?: string; limit?: string };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (pageNum - 1) * limitNum;

    const form = await db.query.forms.findFirst({ where: eq(forms.id, id) });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden" });

    const [{ total }] = await db
      .select({ total: count() })
      .from(formViews)
      .where(eq(formViews.formId, id));

    const [{ identified }] = await db
      .select({ identified: count() })
      .from(formViews)
      .where(and(eq(formViews.formId, id), sql`${formViews.viewerEmail} IS NOT NULL`));

    const viewsRows = await db.query.formViews.findMany({
      where: eq(formViews.formId, id),
      orderBy: [desc(formViews.lastViewedAt)],
      limit: limitNum,
      offset,
    });

    // Correlate each viewer against submissions to show Submitted vs Viewed Only
    const allSubs = await db.query.formSubmissions.findMany({
      where: eq(formSubmissions.formId, id),
      orderBy: [desc(formSubmissions.createdAt)],
    });

    const subByEmail = new Map<string, any>();
    for (const sub of allSubs) {
      const dt = (sub.data || {}) as Record<string, any>;
      const candidates = [
        dt["Verified Google Email"],
        dt["Registered Email Address"],
        dt["Email Address"],
        dt["email"],
        dt["Email"],
      ];
      for (const em of candidates) {
        const clean = String(em || "").trim().toLowerCase();
        if (clean.includes("@") && !subByEmail.has(clean)) {
          subByEmail.set(clean, sub);
        }
      }
    }

    const enriched = viewsRows.map((v) => {
      const matchedSub = v.viewerEmail ? subByEmail.get(v.viewerEmail.trim().toLowerCase()) : undefined;
      const subData = (matchedSub?.data || {}) as Record<string, any>;
      return {
        ...v,
        submitted: !!matchedSub,
        submittedAt: matchedSub?.createdAt || null,
        submittedName: subData["Full Name"] || subData["Google Account Name"] || null,
        registeredEmail: subData["Registered Email Address"] || subData["Email Address"] || null,
        allottedSlot: subData["Allotted Time Slot"] || null,
      };
    });

    return reply.send({
      success: true,
      data: enriched,
      total: Number(total),
      totalFormViews: form.views ?? 0,
      identifiedCount: Number(identified),
      totalSubmissions: allSubs.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(Number(total) / limitNum),
    });
  });

  // GET /v1/forms/:id/views/export — CSV export of tracked viewers
  app.get("/:id/views/export", { preHandler: [authenticate, requireScope("submissions:read")] }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const form = await db.query.forms.findFirst({ where: eq(forms.id, id) });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });

    const hasAccess = await canAccessForm(form.teamId, req.user);
    if (!hasAccess) return reply.code(403).send({ success: false, error: "Forbidden" });

    const allViews = await db.query.formViews.findMany({
      where: eq(formViews.formId, id),
      orderBy: [desc(formViews.lastViewedAt)],
    });

    const escapeCsv = (val: any): string => {
      const str = val === null || val === undefined ? "" : String(val);
      if (str.includes(",") || str.includes("\n") || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = ["id", "viewer_name", "viewer_email", "source", "view_count", "first_viewed_at", "last_viewed_at", "ip", "user_agent"];
    const rows = allViews.map((v) => [
      escapeCsv(v.id),
      escapeCsv(v.viewerName ?? ""),
      escapeCsv(v.viewerEmail ?? ""),
      escapeCsv(v.source),
      escapeCsv(v.viewCount),
      escapeCsv(v.createdAt ? new Date(v.createdAt).toISOString() : ""),
      escapeCsv(v.lastViewedAt ? new Date(v.lastViewedAt).toISOString() : ""),
      escapeCsv(v.ip ?? ""),
      escapeCsv(v.userAgent ?? ""),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const safeFormName = (form.name || "views").replace(/[^a-z0-9_-]/gi, "_");

    reply.header("Content-Type", "text/csv; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="${safeFormName}_views.csv"`);
    return reply.send(csv);
  });

  // ─── Public ────────────────────────────────────────────────────────────────

  // GET /v1/forms/:id/public (No Auth)
  app.get("/:id/public", async (req, reply) => {
    const { id: rawId } = req.params as { id: string };
    const id = await resolveFormId(rawId);
    if (!id) return reply.code(404).send({ success: false, error: "Form not found", notFound: true });

    const { preview, sessionId, respondentEmail, respondentName } = req.query as {
      preview?: string;
      sessionId?: string;
      respondentEmail?: string;
      respondentName?: string;
    };
    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
      columns: {
        id: true,
        teamId: true,
        name: true,
        status: true,
        schema: true,
        design: true,
        settings: true,
        submissions: true,
      }
    });

    if (!form) return reply.code(404).send({ success: false, error: "Form not found", notFound: true });

    const formSettings = (form.settings || {}) as any;
    const publicSafeSettings = sanitizePublicFormSettings(formSettings);

    // Check if form is inactive, draft, expired, or reached max submissions limit
    if (preview !== 'true') {
      if (form.status !== "active") {
        const defaultMsg =
          form.status === "draft"
            ? "This form is not yet accepting responses."
            : "This form is no longer accepting responses.";
        return reply.send({
          success: true,
          data: {
            id: form.id,
            name: form.name,
            status: form.status,
            design: form.design,
            schema: [],
            settings: {
              closedMessage: formSettings.closedMessage,
            },
            isClosed: true,
            closedReason: form.status === "draft" ? "draft" : "inactive",
            closedMessage: formSettings.closedMessage || defaultMsg,
          }
        });
      }

      const now = Date.now();
      const isExpired = !!(formSettings.expiresAt && new Date(formSettings.expiresAt).getTime() <= now);
      const isMaxReached = !!(formSettings.maxSubmissions && Number(formSettings.maxSubmissions) > 0 && (form.submissions || 0) >= Number(formSettings.maxSubmissions));

      if (isExpired || isMaxReached) {
        return reply.send({
          success: true,
          data: {
            id: form.id,
            name: form.name,
            status: form.status,
            design: form.design,
            schema: [],
            settings: {
              closedMessage: formSettings.closedMessage,
            },
            isClosed: true,
            closedReason: isExpired ? "expired" : "max_submissions",
            closedMessage: formSettings.closedMessage || (isExpired ? "This form has expired and is no longer accepting responses." : "This form has reached the maximum number of responses."),
          }
        });
      }

      // Check if Limit 1 response per respondent is enabled
      if (formSettings.limitOneResponse && respondentEmail) {
        const cleanEmail = respondentEmail.trim().toLowerCase();
        const existingSub = await findDuplicateSubmissionRow(db, id, [cleanEmail]);
        if (existingSub) {
          const existingMeta = extractSubmissionMeta(existingSub.data, cleanEmail);
          return reply.send({
            success: true,
            data: {
              ...form,
              settings: publicSafeSettings,
              alreadySubmitted: true,
              existingSubmissionMeta: existingMeta,
              closedMessage: existingMeta
                ? `You have already checked in! Your allotted slot is ${existingMeta.allottedSlot}.`
                : "You have already responded to this form. Only 1 response is allowed per respondent.",
            }
          });
        }
      }
    }

    const isGoogleRequired = formSettings.requireGoogleAuth !== false;

    // View tracking rules:
    // If form requires Google Sign-In: Only count view when authenticated Google ID is present, and count exactly 1 unique view per Google ID
    // If preview: Never count view
    if (preview !== 'true') {
      const redis = (app as any).redis;
      const cleanEmail = respondentEmail ? respondentEmail.trim().toLowerCase() : null;

      if (isGoogleRequired) {
        // Only count view if verified/logged in google account is provided
        if (cleanEmail) {
          const viewKey = `form_view_google:${id}:${cleanEmail}`;
          upsertFormViewRecord({
            formId: id,
            teamId: form.teamId,
            viewerKey: `google:${cleanEmail}`,
            viewerEmail: cleanEmail,
            viewerName: respondentName || null,
            source: "google",
            ip: req.ip,
            userAgent: req.headers["user-agent"] ? String(req.headers["user-agent"]) : null,
          }).catch(console.error);
          if (redis) {
            const hasViewed = await redis.get(viewKey);
            if (!hasViewed) {
              await redis.set(viewKey, "1"); // Permanent 1 view per Google Account
              db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`).catch(console.error);
            }
          } else {
            // Fallback using memory/direct execution
            db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`).catch(console.error);
          }
        }
      } else {
        // For forms that don't require Google Login: count unique viewer per 24 hours
        const viewerId = sessionId || req.ip || "unknown";
        upsertFormViewRecord({
          formId: id,
          teamId: form.teamId,
          viewerKey: `anon:${viewerId}`,
          viewerEmail: cleanEmail,
          viewerName: respondentName || null,
          source: cleanEmail ? "google" : "anonymous",
          ip: req.ip,
          userAgent: req.headers["user-agent"] ? String(req.headers["user-agent"]) : null,
        }).catch(console.error);
        if (redis) {
          const viewKey = `form_view:${id}:${viewerId}`;
          const hasViewed = await redis.get(viewKey);
          
          if (!hasViewed) {
            await redis.set(viewKey, "1", "EX", 86400); // 24 hours TTL
            db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`).catch(console.error);
          }
        } else {
          db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`).catch(console.error);
        }
      }
    }

    return reply.send({
      success: true,
      data: {
        ...form,
        settings: publicSafeSettings,
      },
    });
  });

  // POST /v1/forms/:id/view — Explicit view ping once Google login completes
  app.post("/:id/view", async (req, reply) => {
    const { id: rawId } = req.params as { id: string };
    const id = await resolveFormId(rawId);
    if (!id) return reply.code(404).send({ success: false, error: "Form not found" });

    const activeForm = await db.query.forms.findFirst({
      where: and(eq(forms.id, id), eq(forms.status, "active")),
      columns: { id: true, teamId: true },
    });
    if (!activeForm) {
      return reply.send({ success: true });
    }

    const { respondentEmail, respondentName } = (req.body as any) || {};

    if (!respondentEmail || !respondentEmail.includes("@")) {
      return reply.code(400).send({ success: false, error: "Valid respondent email required" });
    }

    const cleanEmail = respondentEmail.trim().toLowerCase();
    await upsertFormViewRecord({
      formId: id,
      teamId: activeForm.teamId,
      viewerKey: `google:${cleanEmail}`,
      viewerEmail: cleanEmail,
      viewerName: respondentName || null,
      source: "google",
      ip: req.ip,
      userAgent: req.headers["user-agent"] ? String(req.headers["user-agent"]) : null,
    }).catch(console.error);

    const redis = (app as any).redis;
    const viewKey = `form_view_google:${id}:${cleanEmail}`;

    if (redis) {
      const hasViewed = await redis.get(viewKey);
      if (!hasViewed) {
        await redis.set(viewKey, "1");
        await db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`);
        return reply.send({ success: true, counted: true });
      }
    } else {
      await db.execute(sql`UPDATE forms SET views = views + 1 WHERE id = ${id}`);
      return reply.send({ success: true, counted: true });
    }

    return reply.send({ success: true, counted: false, message: "Already counted" });
  });

  // POST /v1/forms/:id/upload — Public file upload endpoint for custom frontends
  app.post("/:id/upload", {
    bodyLimit: 55 * 1024 * 1024,
    config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
  }, async (req, reply) => {
    const { id: rawId } = req.params as { id: string };
    const id = await resolveFormId(rawId);
    if (!id) return reply.code(404).send({ success: false, error: "Form not found" });

    const form = await db.query.forms.findFirst({ where: eq(forms.id, id) });
    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });
    const settings = (form.settings || {}) as any;

    if (form.status !== "active") {
      return reply.code(400).send({
        success: false,
        error: settings.closedMessage || "This form is no longer accepting responses.",
      });
    }

    const schema = (form.schema || []) as any[];
    const findSchemaField = (key?: string) => {
      if (!key) return undefined;
      return schema.find((f: any) => f.name === key || f.id === key || f.label === key);
    };

    try {
      let filename = "";
      let contentType = "application/octet-stream";
      let buffer: Buffer | null = null;
      let fieldKey: string | undefined;

      if (req.isMultipart()) {
        const parts = req.parts({ limits: { fileSize: 50 * 1024 * 1024, files: 1 } });
        for await (const part of parts) {
          if (part.type === "file") {
            const buf = await part.toBuffer();
            if (!buffer && (part.filename || buf.length > 0)) {
              filename = part.filename || "file";
              contentType = part.mimetype || "application/octet-stream";
              buffer = buf;
              if (!fieldKey && part.fieldname && part.fieldname !== "file") {
                fieldKey = part.fieldname;
              }
            }
          } else {
            if (["field", "fieldName", "fieldId", "name"].includes(part.fieldname) && part.value) {
              fieldKey = String(part.value);
            }
          }
        }
      } else {
        const body = (req.body || {}) as any;
        const { base64, filename: bodyFilename, contentType: bodyContentType, field, fieldName } = body;
        fieldKey = field || fieldName;
        if (base64 && bodyFilename) {
          const rawBase64 = String(base64).replace(/^data:[^;]+;base64,/, "");
          buffer = Buffer.from(rawBase64, "base64");
          filename = String(bodyFilename);
          contentType = String(bodyContentType || "application/octet-stream");
        }
      }

      if (!buffer || !filename) {
        return reply.code(400).send({
          success: false,
          error: "Missing file. Send multipart/form-data with a file field, or JSON with { base64, filename, contentType }.",
        });
      }

      const uploaded = await uploadFormSubmissionFile({
        formId: form.id,
        filename,
        contentType,
        buffer,
        fieldConfig: findSchemaField(fieldKey),
      });

      return reply.send({
        success: true,
        url: uploaded.url,
        key: uploaded.key,
        file: uploaded,
      });
    } catch (err: any) {
      if (err instanceof FormUploadValidationError) {
        return reply.code(err.statusCode).send({ success: false, error: err.message });
      }
      if (err?.code === "FST_REQ_FILE_TOO_LARGE") {
        return reply.code(413).send({ success: false, error: "File size exceeds maximum 50 MB upload limit." });
      }
      console.error("[Forms Upload] Upload failed:", err);
      return reply.code(500).send({ success: false, error: "File upload failed. Please try again." });
    }
  });

  // POST /v1/forms/:id/submit (No Auth — supports application/json & multipart/form-data)
  const submitSchema = z.object({
    data: z.record(z.any()),
    recaptchaToken: z.string().optional(),
    respondent: z.object({
      email: z.string().email(),
      name: z.string().optional(),
      picture: z.string().optional(),
      token: z.string().optional(),
    }).optional(),
  });

  app.post("/:id/submit", {
    bodyLimit: 55 * 1024 * 1024,
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } }
  }, async (req, reply) => {
    const { id: rawId } = req.params as { id: string };
    const id = await resolveFormId(rawId);
    if (!id) return reply.code(404).send({ success: false, error: "Form not found" });

    const form = await db.query.forms.findFirst({
      where: eq(forms.id, id),
    });

    if (!form) return reply.code(404).send({ success: false, error: "Form not found" });
    const settings = (form.settings || {}) as any;

    if (form.status !== "active") {
      return reply.code(400).send({
        success: false,
        error: settings.closedMessage || "This form is no longer accepting responses.",
      });
    }

    // Check expiry & submission limits
    const now = Date.now();
    const isExpired = !!(settings.expiresAt && new Date(settings.expiresAt).getTime() <= now);
    if (isExpired) {
      return reply.code(400).send({
        success: false,
        error: settings.closedMessage || "This form has expired and is no longer accepting responses.",
      });
    }

    const isMaxReached = !!(settings.maxSubmissions && Number(settings.maxSubmissions) > 0 && (form.submissions || 0) >= Number(settings.maxSubmissions));
    if (isMaxReached) {
      return reply.code(400).send({
        success: false,
        error: settings.closedMessage || "This form has reached the maximum number of responses.",
      });
    }

    let data: Record<string, any> = {};
    let recaptchaToken: string | undefined;
    let respondent: z.infer<typeof submitSchema>["respondent"] | undefined;

    interface BufferedMultipartFile {
      fieldKey: string;
      filename: string;
      contentType: string;
      buffer: Buffer;
    }
    const bufferedFiles: BufferedMultipartFile[] = [];

    const unwrapFieldKey = (rawName: string): { key: string; isArray: boolean } => {
      let key = rawName.trim();
      let isArray = false;
      if (key.endsWith("[]")) {
        isArray = true;
        key = key.slice(0, -2);
      }
      const dataMatch = key.match(/^data\[(.+)\]$/);
      if (dataMatch) {
        key = dataMatch[1];
      }
      return { key, isArray };
    };

    if (req.isMultipart()) {
      try {
        const parts = req.parts({ limits: { fileSize: 50 * 1024 * 1024, files: 20 } });
        const rawRespondent: Record<string, string> = {};

        for await (const part of parts) {
          if (part.type === "file") {
            const buffer = await part.toBuffer();
            if (!part.filename && buffer.length === 0) continue;
            const { key } = unwrapFieldKey(part.fieldname || "file");
            bufferedFiles.push({
              fieldKey: key,
              filename: part.filename || "file",
              contentType: part.mimetype || "application/octet-stream",
              buffer,
            });
          } else {
            const rawVal = typeof part.value === "string" ? part.value : String(part.value ?? "");
            if (part.fieldname === "data") {
              try {
                const parsedData = JSON.parse(rawVal);
                if (parsedData && typeof parsedData === "object" && !Array.isArray(parsedData)) {
                  data = { ...data, ...parsedData };
                }
              } catch {
                return reply.code(400).send({ success: false, error: "Invalid JSON in multipart 'data' field." });
              }
            } else if (part.fieldname === "recaptchaToken") {
              recaptchaToken = rawVal || undefined;
            } else if (part.fieldname === "respondent") {
              try {
                const parsedResp = JSON.parse(rawVal);
                if (parsedResp && typeof parsedResp === "object") {
                  Object.assign(rawRespondent, parsedResp);
                }
              } catch {
                return reply.code(400).send({ success: false, error: "Invalid JSON in multipart 'respondent' field." });
              }
            } else if (part.fieldname.startsWith("respondent[") && part.fieldname.endsWith("]")) {
              const subKey = part.fieldname.slice("respondent[".length, -1);
              if (subKey) rawRespondent[subKey] = rawVal;
            } else {
              const { key, isArray } = unwrapFieldKey(part.fieldname);
              let parsedVal: any = rawVal;
              if ((rawVal.startsWith("{") && rawVal.endsWith("}")) || (rawVal.startsWith("[") && rawVal.endsWith("]"))) {
                try {
                  parsedVal = JSON.parse(rawVal);
                } catch {}
              }
              if (isArray || data[key] !== undefined) {
                const prev = data[key];
                data[key] = Array.isArray(prev)
                  ? [...prev, parsedVal]
                  : prev !== undefined
                  ? [prev, parsedVal]
                  : [parsedVal];
              } else {
                data[key] = parsedVal;
              }
            }
          }
        }

        if (Object.keys(rawRespondent).length > 0 && rawRespondent.email) {
          respondent = submitSchema.shape.respondent.parse(rawRespondent);
        }
      } catch (err: any) {
        if (err?.code === "FST_REQ_FILE_TOO_LARGE") {
          return reply.code(413).send({ success: false, error: "File size exceeds maximum 50 MB upload limit." });
        }
        throw err;
      }
    } else {
      const parsed = submitSchema.parse(req.body);
      data = { ...parsed.data };
      recaptchaToken = parsed.recaptchaToken;
      respondent = parsed.respondent;
    }

    let verifiedEmail: string | undefined = undefined;
    let verifiedName: string | undefined = undefined;

    // Cryptographically verify Google ID token with Google's public OAuth2 verification service
    if (respondent?.token) {
      const googleVerified = await verifyGoogleIdToken(respondent.token);
      if (googleVerified) {
        verifiedEmail = googleVerified.email;
        verifiedName = googleVerified.name || (respondent.name ? respondent.name.trim() : undefined);
      }
    }

    // Require Google Authentication if configured in settings (default true unless explicitly false)
    if (settings?.requireGoogleAuth !== false) {
      if (!verifiedEmail) {
        return reply.code(401).send({
          success: false,
          error: "Valid Google sign-in is required to submit this form.",
        });
      }
    } else if (respondent?.email) {
      // Form does not require Google Auth: accept provided respondent email
      verifiedEmail = respondent.email.trim().toLowerCase();
      verifiedName = respondent.name ? respondent.name.trim() : undefined;
    }

    // Upload any multipart file binaries AFTER form/auth validation passes
    const schema = (form.schema || []) as any[];
    if (bufferedFiles.length > 0) {
      const uploadedByField = new Map<string, any[]>();
      for (const f of bufferedFiles) {
        const matchedField = schema.find(
          (sf: any) => sf.name === f.fieldKey || sf.id === f.fieldKey || sf.label === f.fieldKey
        );
        const targetKey =
          matchedField && f.fieldKey === matchedField.id
            ? matchedField.label || matchedField.name
            : f.fieldKey;
        try {
          const uploaded = await uploadFormSubmissionFile({
            formId: form.id,
            filename: f.filename,
            contentType: f.contentType,
            buffer: f.buffer,
            fieldConfig: matchedField,
          });
          const list = uploadedByField.get(targetKey) || [];
          list.push(uploaded);
          uploadedByField.set(targetKey, list);
        } catch (err: any) {
          if (err instanceof FormUploadValidationError) {
            return reply.code(err.statusCode).send({ success: false, error: err.message });
          }
          console.error(`[Forms Submit] File upload failed for ${f.filename}:`, err);
          return reply.code(500).send({ success: false, error: "Failed to store uploaded file. Please try again." });
        }
      }
      for (const [key, list] of uploadedByField.entries()) {
        data[key] = list.length === 1 ? list[0] : list;
      }
    } else {
      // If JSON payload contains a hosted upload URL string for a file field, normalize into dashboard file object
      for (const sf of schema) {
        if (sf?.type !== "file") continue;
        for (const k of [sf.label, sf.name, sf.id].filter(Boolean)) {
          if (typeof data[k] === "string" && data[k].trim()) {
            data[k] = normalizeFileFieldUrlValue(data[k]);
          }
        }
      }
    }

    // Attach verified respondent info to submitted data payload so it is saved in submissions
    if (verifiedEmail) {
      data["Verified Google Email"] = verifiedEmail;
      if (verifiedName) {
        data["Google Account Name"] = verifiedName;
      }
    }

    // Process Contacts
    let contactId = null;

    // ── Helper: find value in submitted data by schema field name OR by scanning data keys ──
    // The builder auto-converts labels to snake_case for field.name (e.g. "Email Address" → "email_address")
    // So we match schema field.name directly to data keys.
    const findByField = (fieldNames: string[]): string | undefined => {
      for (const name of fieldNames) {
        if (data[name] !== undefined && data[name] !== null && data[name] !== "")
          return String(data[name]);
      }
      return undefined;
    };

    // ── Email field ─────────────────────────────────────────────────────
    // 1. Schema field with type "email"
    // 2. Schema field whose label contains "email"
    // 3. Any data key containing "email"
    // 4. Fallback to verified Google Email
    const emailSchemaField = schema.find((f: any) => f.type === "email")
      || schema.find((f: any) => f.label?.toLowerCase().includes("email"));
    
    let emailValue: string | undefined = emailSchemaField
      ? findByField([emailSchemaField.label, emailSchemaField.name].filter(Boolean))
      : undefined;

    if (!emailValue) {
      // Scan submitted data keys for email fields, keeping Verified Google Email as last fallback
      for (const [k, v] of Object.entries(data)) {
        if (k !== "Verified Google Email" && k.toLowerCase().includes("email") && v) {
          emailValue = String(v);
          break;
        }
      }
    }

    if (!emailValue && verifiedEmail) {
      emailValue = verifiedEmail;
    }

    const cleanRegisteredEmail = emailValue ? emailValue.trim().toLowerCase() : undefined;
    const scheduleCfg = (settings?.sequentialInterviewSchedule || null) as SequentialInterviewConfig | null;
    const enforceSingleResponse = !!(settings.limitOneResponse || scheduleCfg?.enabled);

    // Pre-check duplicate before creating/updating contacts
    if (enforceSingleResponse) {
      const candidateEmails = [verifiedEmail, cleanRegisteredEmail].filter(Boolean) as string[];
      const preExisting = await findDuplicateSubmissionRow(db, form.id, candidateEmails);
      if (preExisting) {
        const existingMeta = extractSubmissionMeta(preExisting.data, cleanRegisteredEmail || verifiedEmail);
        return reply.code(400).send({
          success: false,
          existingSubmissionMeta: existingMeta,
          error: existingMeta
            ? `You have already checked in! Your allotted slot is ${existingMeta.allottedSlot} (Meet: ${existingMeta.meetLink}). Please check your email.`
            : "You have already submitted a response to this form. Only 1 response is allowed per respondent.",
        });
      }
    }

    // ── Name fields ─────────────────────────────────────────────────────
    // Find schema field whose label contains "name" (but not "last name")
    const firstNameSchemaField = schema.find((f: any) => {
      const lbl = f.label?.toLowerCase() || "";
      return (lbl.includes("first") || (lbl.includes("name") && !lbl.includes("last")));
    });
    const lastNameSchemaField = schema.find((f: any) =>
      f.label?.toLowerCase().includes("last")
    );
    const phoneSchemaField = schema.find((f: any) =>
      f.type === "tel" || f.label?.toLowerCase().includes("phone") || f.label?.toLowerCase().includes("mobile")
    );

    let firstNameVal: string | undefined = firstNameSchemaField
      ? findByField([firstNameSchemaField.name])
      : undefined;
    if (!firstNameVal) {
      // Scan data keys containing "name" as fallback
      for (const [k, v] of Object.entries(data)) {
        const lk = k.toLowerCase();
        if ((lk.includes("name") && !lk.includes("last") && !lk.includes("user")) && v) {
          firstNameVal = String(v); break;
        }
      }
    }

    let lastNameVal: string | undefined = lastNameSchemaField
      ? findByField([lastNameSchemaField.name])
      : undefined;
    if (!lastNameVal) {
      for (const [k, v] of Object.entries(data)) {
        if (k.toLowerCase().includes("last") && v) { lastNameVal = String(v); break; }
      }
    }

    if (!firstNameVal && verifiedName) {
      const parts = verifiedName.split(" ");
      firstNameVal = parts[0];
      if (parts.length > 1 && !lastNameVal) {
        lastNameVal = parts.slice(1).join(" ");
      }
    }

    let phoneVal: string | undefined = phoneSchemaField
      ? findByField([phoneSchemaField.name])
      : undefined;
    if (!phoneVal) {
      for (const [k, v] of Object.entries(data)) {
        const lk = k.toLowerCase();
        if ((lk.includes("phone") || lk.includes("mobile") || lk.includes("tel")) && v) {
          phoneVal = String(v); break;
        }
      }
    }


    if (emailValue) {
      const formTag = `Form: ${form.name}`;
      
      // Create or update contact
      const [contact] = await db.insert(contacts).values({
        teamId: form.teamId,
        email: emailValue,
        firstName: firstNameVal || null,
        lastName: lastNameVal || null,
        phone: phoneVal || null,
        customFields: data,
        tags: [formTag],
      }).onConflictDoUpdate({
        target: [contacts.teamId, contacts.email],
        set: {
          firstName: firstNameVal ? firstNameVal : sql`${contacts.firstName}`,
          lastName: lastNameVal ? lastNameVal : sql`${contacts.lastName}`,
          phone: phoneVal ? phoneVal : sql`${contacts.phone}`,
          customFields: sql`${contacts.customFields} || ${JSON.stringify(data)}::jsonb`,
          tags: sql`CASE WHEN ${contacts.tags} @> ${JSON.stringify([formTag])}::jsonb THEN ${contacts.tags} ELSE COALESCE(${contacts.tags}, '[]'::jsonb) || ${JSON.stringify([formTag])}::jsonb END`,
          updatedAt: new Date(),
        }
      }).returning();
      
      contactId = contact.id;

      // Add to contact lists if configured
      if (settings?.targetLists && Array.isArray(settings.targetLists) && settings.targetLists.length > 0) {
        for (const listId of settings.targetLists) {
          try {
            await db.insert(contactListMembers).values({
              listId,
              contactId: contact.id,
            }).onConflictDoNothing();
          } catch (e) {
             console.error("Error adding to contact list:", e);
          }
        }
      }
    }

    // Store submission atomically (with row lock & sequential slot allocation when enabled)
    let submissionMeta: SubmissionSlotMeta | null = null;
    const submissionData: Record<string, any> = { ...data };

    const txOutcome = await db.transaction(async (tx) => {
      if (scheduleCfg?.enabled || enforceSingleResponse) {
        await tx.execute(sql`SELECT id FROM forms WHERE id = ${form.id} FOR UPDATE`);
      }

      if (enforceSingleResponse) {
        const candidateEmails = [verifiedEmail, cleanRegisteredEmail].filter(Boolean) as string[];
        const dupRow = await findDuplicateSubmissionRow(tx, form.id, candidateEmails);
        if (dupRow) {
          return {
            duplicate: true as const,
            existingMeta: extractSubmissionMeta(dupRow.data, cleanRegisteredEmail || verifiedEmail),
          };
        }
      }

      if (scheduleCfg?.enabled) {
        const reserved = await reserveSequentialSlotInTx(tx, form.id, scheduleCfg);
        submissionData["Slot Number"] = reserved.slotNumber;
        submissionData["Allotted Time Slot"] = reserved.allottedSlot;
        submissionData["Interview Date"] = reserved.interviewDate;
        submissionData["Interview Meet Link"] = reserved.meetLink;
        submissionMeta = {
          ...reserved,
          registeredEmail: cleanRegisteredEmail || verifiedEmail,
        };
      }

      await tx.insert(formSubmissions).values({
        formId: form.id,
        teamId: form.teamId,
        contactId,
        data: submissionData,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });

      await tx.execute(sql`UPDATE forms SET submissions = submissions + 1 WHERE id = ${form.id}`);
      return { duplicate: false as const };
    });

    if (txOutcome.duplicate) {
      return reply.code(400).send({
        success: false,
        existingSubmissionMeta: txOutcome.existingMeta,
        error: txOutcome.existingMeta
          ? `You have already checked in! Your allotted slot is ${txOutcome.existingMeta.allottedSlot} (Meet: ${txOutcome.existingMeta.meetLink}). Please check your email.`
          : "You have already submitted a response to this form. Only 1 response is allowed per respondent.",
      });
    }

    // If Google login was used, view is bound to Google ID permanently. For IP-based view, clear cache.
    const redis = (app as any).redis;
    if (redis && !verifiedEmail) {
      await redis.del(`form_view:${form.id}:${req.ip || "unknown"}`);
    }

    // Determine whether this form is Septet Labs related or general platform
    const hostHeader = String(req.headers["origin"] || req.headers["host"] || req.headers["referer"] || "");
    const isSeptet = isSeptetLabsForm({ id: form.id, name: form.name }, hostHeader);
    const applicantName = [firstNameVal, lastNameVal].filter(Boolean).join(" ") || firstNameVal || undefined;

    // Sequential 1-on-1 interview slot allocation email
    if (scheduleCfg?.enabled && submissionMeta && emailValue) {
      const slotMeta = submissionMeta as SubmissionSlotMeta;
      const roleVal =
        findByField(["Role Applying For", "role"]) ||
        (submissionData["Role Applying For"] ? String(submissionData["Role Applying For"]) : undefined);
      const linkedinVal =
        findByField(["Have you followed Septet Labs on LinkedIn?", "linkedin_follow"]) ||
        (submissionData["Have you followed Septet Labs on LinkedIn?"]
          ? String(submissionData["Have you followed Septet Labs on LinkedIn?"])
          : undefined);

      try {
        await sendInterviewSlotAllocationEmail({
          toEmail: emailValue.trim(),
          candidateName: applicantName,
          role: roleVal,
          phone: phoneVal,
          linkedinFollowed: linkedinVal,
          slotNumber: slotMeta.slotNumber,
          allottedSlot: slotMeta.allottedSlot,
          interviewDate: slotMeta.interviewDate,
          meetLink: slotMeta.meetLink,
          fromEmail: scheduleCfg.fromEmail || "hr@septetlabs.in",
          fromName: scheduleCfg.fromName || "Septet Labs",
          replyTo: scheduleCfg.replyTo || "hr@septetlabs.in",
          bcc: scheduleCfg.bcc || undefined,
        });
      } catch (err) {
        console.error(`[Forms] Failed to send interview slot email to ${emailValue}:`, err);
      }
    } else if (emailValue) {
      // Standard form confirmation email unless explicitly disabled
      const shouldSend = settings.sendConfirmationEmail !== false;
      if (shouldSend) {
        sendFormSubmissionConfirmationEmail({
          toEmail: emailValue,
          respondentName: applicantName,
          formName: form.name,
          formId: form.id,
          isSeptet,
          data: submissionData,
          schema,
          customSubject: settings.confirmationSubject,
          customBody: settings.confirmationBody,
          includeSummary: settings.includeSubmissionSummary !== false,
        }).catch((err) =>
          console.error(`[Forms] Failed to send confirmation email to respondent ${emailValue}:`, err)
        );
      }
    }

    // Send admin notification to form's notifyEmail or team owner (if enabled)
    const notifyAdminEnabled = settings?.notifyAdmin !== false && settings?.notifyOnSubmission !== false;
    const adminNotifyEmail = settings?.notifyEmail ? String(settings.notifyEmail).trim() : undefined;

    if (notifyAdminEnabled) {
      if (form.teamId) {
        db.query.teams.findFirst({ where: eq(teams.id, form.teamId) }).then(async (t) => {
          if (t?.ownerId) {
            const owner = await db.query.users.findFirst({ where: eq(users.id, t.ownerId) });
            const userPrefs = ((owner as any)?.notificationPreferences || (owner as any)?.notification_preferences || {}) as Record<string, any>;
            
            const formNameLower = form.name.toLowerCase();
            const isInternship = formNameLower.includes("internship");
            const isInterview = formNameLower.includes("interview");

            if (isInternship && userPrefs.septetInternshipApplications === false) {
              console.log(`[Forms] Admin notification suppressed: septetInternshipApplications is OFF in user settings`);
              return;
            }
            if (isInterview && userPrefs.septetInterviewScheduled === false) {
              console.log(`[Forms] Admin notification suppressed: septetInterviewScheduled is OFF in user settings`);
              return;
            }
            if (!isInternship && !isInterview && userPrefs.generalFormSubmissions === false) {
              console.log(`[Forms] Admin notification suppressed: generalFormSubmissions is OFF in user settings`);
              return;
            }

            const targetEmail = adminNotifyEmail || owner?.email;
            if (targetEmail) {
              sendFormSubmissionAdminNotification({
                toEmail: targetEmail,
                formName: form.name,
                formId: form.id,
                isSeptet,
                data,
                schema,
                respondentEmail: emailValue,
                respondentName: applicantName,
                submittedAt: new Date(),
                ip: req.ip,
              }).catch((err) =>
                console.error(`[Forms] Failed to send admin alert to ${targetEmail}:`, err)
              );
            }
          }
        }).catch((err) => console.error("[Forms] Failed to lookup form team owner for notification:", err));
      } else if (adminNotifyEmail) {
        sendFormSubmissionAdminNotification({
          toEmail: adminNotifyEmail,
          formName: form.name,
          formId: form.id,
          isSeptet,
          data,
          schema,
          respondentEmail: emailValue,
          respondentName: applicantName,
          submittedAt: new Date(),
          ip: req.ip,
        }).catch((err) =>
          console.error(`[Forms] Failed to send admin alert to ${adminNotifyEmail}:`, err)
        );
      }
    } else {
      console.log(`[Forms] Admin notification suppressed for form "${form.name}": notifyAdmin is disabled`);
    }

    // Fire webhook if configured
    if (settings?.webhookUrl) {
      safeFetch(settings.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId: form.id, formName: form.name, contactId, data, submittedAt: new Date() })
      }).catch(err => console.error("Webhook failed:", err));
    }

    return reply.send({
      success: true,
      message: "Form submitted successfully",
      submissionMeta,
    });
  });
}
