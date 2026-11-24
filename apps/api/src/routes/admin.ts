import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, desc, asc, sql, ilike, or, and } from "drizzle-orm";
import {
  db,
  users,
  emails,
  suppressionList,
  teams,
  teamMembers,
  domains,
  forms,
  formSubmissions,
  supportTickets,
  supportTicketMessages,
} from "@qwikmailer/db";

export async function adminRoutes(app: FastifyInstance) {
  // Admin-only preHandler
  const adminOnly = async (req: import("fastify").FastifyRequest, reply: import("fastify").FastifyReply) => {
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

  // ── GET /v1/admin/users ────────────────────────────────────────────────────
  app.get("/users", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit, search, plan, role } = z
      .object({
        page: z.coerce.number().default(1),
        limit: z.coerce.number().max(100).default(20),
        search: z.string().optional(),
        plan: z.string().optional(),
        role: z.string().optional(),
      })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      conditions.push(or(ilike(users.email, q), ilike(users.name, q)));
    }
    if (plan && plan !== "all") {
      conditions.push(eq(users.plan, plan as any));
    }
    if (role && role !== "all") {
      conditions.push(eq(users.role, role as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(whereClause);

    const userList = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
        plan: users.plan,
        role: users.role,
        emailVerified: users.emailVerified,
        isSuspended: users.isSuspended,
        suspendReason: users.suspendReason,
        reputationScore: users.reputationScore,
        extraEmailQuota: users.extraEmailQuota,
        dailyEmailCount: users.dailyEmailCount,
        monthlyEmailCount: users.monthlyEmailCount,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({
      success: true,
      data: userList,
      total: Number(totalRes?.count || 0),
      page,
      limit,
    });
  });

  // ── PATCH /v1/admin/users/:id (Edit plan, role, quota, reputation) ──────────
  app.patch("/users/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const schema = z.object({
      plan: z.enum(["free", "starter", "pro", "enterprise", "custom"]).optional(),
      role: z.enum(["user", "admin", "abuse_team"]).optional(),
      reputationScore: z.number().min(0).max(100).optional(),
      extraEmailQuota: z.number().min(0).optional(),
      emailVerified: z.boolean().optional(),
    });

    const parsed = schema.parse(req.body);

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (parsed.plan !== undefined) updateData.plan = parsed.plan;
    if (parsed.role !== undefined) updateData.role = parsed.role;
    if (parsed.reputationScore !== undefined) updateData.reputationScore = parsed.reputationScore;
    if (parsed.extraEmailQuota !== undefined) updateData.extraEmailQuota = parsed.extraEmailQuota;
    if (parsed.emailVerified !== undefined) updateData.emailVerified = parsed.emailVerified;

    await db.update(users).set(updateData).where(eq(users.id, id));

    const [updatedUser] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        plan: users.plan,
        role: users.role,
        reputationScore: users.reputationScore,
        extraEmailQuota: users.extraEmailQuota,
        emailVerified: users.emailVerified,
      })
      .from(users)
      .where(eq(users.id, id));

    return reply.send({
      success: true,
      data: updatedUser,
      message: "User updated successfully.",
    });
  });

  // ── POST /v1/admin/users/:id/suspend ───────────────────────────────────────
  app.post("/users/:id/suspend", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { reason } = z.object({ reason: z.string().min(3) }).parse(req.body);

    await db.update(users).set({ isSuspended: true, suspendReason: reason, updatedAt: new Date() })
      .where(eq(users.id, id));

    return reply.send({ success: true, data: { message: "User suspended." } });
  });

  // ── POST /v1/admin/users/:id/unsuspend ─────────────────────────────────────
  app.post("/users/:id/unsuspend", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    await db.update(users)
      .set({ isSuspended: false, suspendReason: null, updatedAt: new Date() })
      .where(eq(users.id, id));
    return reply.send({ success: true, data: { message: "User unsuspended." } });
  });

  // ── GET /v1/admin/stats (Comprehensive KPIs & 30-day activity) ──────────────
  app.get("/stats", { preHandler: adminOnly }, async (req, reply) => {
    try {
      const [userStats] = await db
        .select({
          total: sql<number>`count(*)`,
          verified: sql<number>`count(*) filter (where ${users.emailVerified} = true)`,
          suspended: sql<number>`count(*) filter (where ${users.isSuspended} = true)`,
        })
        .from(users);

      const [teamStats] = await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(teams);

      const [emailStats] = await db
        .select({
          total: sql<number>`count(*)`,
          delivered: sql<number>`count(*) filter (where ${emails.status} = 'delivered')`,
          bounced: sql<number>`count(*) filter (where ${emails.status} = 'bounced')`,
          failed: sql<number>`count(*) filter (where ${emails.status} = 'failed')`,
          queued: sql<number>`count(*) filter (where ${emails.status} = 'queued')`,
          sending: sql<number>`count(*) filter (where ${emails.status} = 'sending')`,
        })
        .from(emails);

      const [formStats] = await db
        .select({
          total: sql<number>`count(*)`,
          active: sql<number>`count(*) filter (where ${forms.status} = 'active')`,
          totalViews: sql<number>`coalesce(sum(${forms.views}), 0)`,
          totalSubmissions: sql<number>`coalesce(sum(${forms.submissions}), 0)`,
        })
        .from(forms);

      const [submissionCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(formSubmissions);

      const [suppressionCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(suppressionList);

      const [domainCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(domains);

      const [openTicketCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(supportTickets)
        .where(sql`${supportTickets.status} != 'resolved'`);

      // 30-day activity trends
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const dailyEmails = await db
        .select({
          date: sql<string>`TO_CHAR(${emails.createdAt}, 'YYYY-MM-DD')`,
          count: sql<number>`count(*)`,
        })
        .from(emails)
        .where(sql`${emails.createdAt} >= ${thirtyDaysAgo}`)
        .groupBy(sql`TO_CHAR(${emails.createdAt}, 'YYYY-MM-DD')`)
        .orderBy(sql`TO_CHAR(${emails.createdAt}, 'YYYY-MM-DD')`);

      const dailyUsers = await db
        .select({
          date: sql<string>`TO_CHAR(${users.createdAt}, 'YYYY-MM-DD')`,
          count: sql<number>`count(*)`,
        })
        .from(users)
        .where(sql`${users.createdAt} >= ${thirtyDaysAgo}`)
        .groupBy(sql`TO_CHAR(${users.createdAt}, 'YYYY-MM-DD')`)
        .orderBy(sql`TO_CHAR(${users.createdAt}, 'YYYY-MM-DD')`);

      const dailySubmissions = await db
        .select({
          date: sql<string>`TO_CHAR(${formSubmissions.createdAt}, 'YYYY-MM-DD')`,
          count: sql<number>`count(*)`,
        })
        .from(formSubmissions)
        .where(sql`${formSubmissions.createdAt} >= ${thirtyDaysAgo}`)
        .groupBy(sql`TO_CHAR(${formSubmissions.createdAt}, 'YYYY-MM-DD')`)
        .orderBy(sql`TO_CHAR(${formSubmissions.createdAt}, 'YYYY-MM-DD')`);

      // Merge dates into a unified 30-day timeline
      const dateMap = new Map<string, { date: string; emails: number; users: number; submissions: number }>();
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split("T")[0];
        dateMap.set(key, { date: key.slice(5), emails: 0, users: 0, submissions: 0 });
      }

      dailyEmails.forEach((row) => {
        const item = dateMap.get(row.date);
        if (item) item.emails = Number(row.count);
      });
      dailyUsers.forEach((row) => {
        const item = dateMap.get(row.date);
        if (item) item.users = Number(row.count);
      });
      dailySubmissions.forEach((row) => {
        const item = dateMap.get(row.date);
        if (item) item.submissions = Number(row.count);
      });

      const activityChart = Array.from(dateMap.values());

      // Top 5 recent users
      const recentUsers = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          plan: users.plan,
          role: users.role,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(5);

      // Top 5 recent open tickets
      const recentTickets = await db
        .select({
          id: supportTickets.id,
          subject: supportTickets.subject,
          status: supportTickets.status,
          createdAt: supportTickets.createdAt,
        })
        .from(supportTickets)
        .where(sql`${supportTickets.status} != 'resolved'`)
        .orderBy(desc(supportTickets.createdAt))
        .limit(5);

      return reply.send({
        success: true,
        data: {
          totalUsers: Number(userStats?.total || 0),
          verifiedUsers: Number(userStats?.verified || 0),
          suspendedUsers: Number(userStats?.suspended || 0),
          totalProjects: Number(teamStats?.total || 0),
          totalEmails: Number(emailStats?.total || 0),
          emailsDelivered: Number(emailStats?.delivered || 0),
          emailsBounced: Number(emailStats?.bounced || 0),
          emailsFailed: Number(emailStats?.failed || 0),
          emailsQueued: Number(emailStats?.queued || 0),
          emailsSending: Number(emailStats?.sending || 0),
          emailsSent: Number(emailStats?.delivered || 0) + Number(emailStats?.sending || 0),
          totalForms: Number(formStats?.total || 0),
          activeForms: Number(formStats?.active || 0),
          totalFormViews: Number(formStats?.totalViews || 0),
          totalFormSubmissions: Math.max(Number(formStats?.totalSubmissions || 0), Number(submissionCount?.count || 0)),
          suppressedAddresses: Number(suppressionCount?.count || 0),
          totalDomains: Number(domainCount?.count || 0),
          openTickets: Number(openTicketCount?.count || 0),
          activityChart,
          recentUsers,
          recentTickets,
        },
      });
    } catch (e: any) {
      req.log.error(e);
      return reply.code(500).send({ success: false, error: e.message || "Failed to fetch stats" });
    }
  });

  // ── GET /v1/admin/system/health (Database, Redis, Memory, Uptime) ───────────
  app.get("/system/health", { preHandler: adminOnly }, async (_req, reply) => {
    // 1. Check DB Latency
    const startDb = Date.now();
    let dbStatus = "healthy";
    let dbLatencyMs = 0;
    try {
      await db.execute(sql`SELECT 1`);
      dbLatencyMs = Date.now() - startDb;
    } catch (e) {
      dbStatus = "error";
    }

    // 2. Check Redis Latency
    const redis = (app as any).redis;
    let redisStatus = "not_configured";
    let redisLatencyMs = 0;
    if (redis) {
      try {
        const startRedis = Date.now();
        await redis.ping();
        redisLatencyMs = Date.now() - startRedis;
        redisStatus = "healthy";
      } catch {
        redisStatus = "error";
      }
    }

    // 3. Process memory usage
    const mem = process.memoryUsage();
    const heapUsedMB = Math.round(mem.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(mem.heapTotal / 1024 / 1024);
    const rssMB = Math.round(mem.rss / 1024 / 1024);

    return reply.send({
      success: true,
      data: {
        status: dbStatus === "healthy" ? "healthy" : "degraded",
        uptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || "production",
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
        redis: {
          status: redisStatus,
          latencyMs: redisLatencyMs,
        },
        memory: {
          heapUsedMB,
          heapTotalMB,
          rssMB,
        },
      },
    });
  });

  // ── GET /v1/admin/forms (Manage Forms Platform-wide) ────────────────────────
  app.get("/forms", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit, search, status } = z
      .object({
        page: z.coerce.number().default(1),
        limit: z.coerce.number().max(100).default(20),
        search: z.string().optional(),
        status: z.string().optional(),
      })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      conditions.push(or(ilike(forms.name, q), ilike(teams.name, q), ilike(teams.slug, q)));
    }
    if (status && status !== "all") {
      conditions.push(eq(forms.status, status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(forms)
      .leftJoin(teams, eq(forms.teamId, teams.id))
      .where(whereClause);

    const formList = await db
      .select({
        id: forms.id,
        name: forms.name,
        status: forms.status,
        views: forms.views,
        submissions: forms.submissions,
        createdAt: forms.createdAt,
        updatedAt: forms.updatedAt,
        teamId: forms.teamId,
        teamName: teams.name,
        teamSlug: teams.slug,
        ownerId: teams.ownerId,
        ownerName: users.name,
        ownerEmail: users.email,
      })
      .from(forms)
      .leftJoin(teams, eq(forms.teamId, teams.id))
      .leftJoin(users, eq(teams.ownerId, users.id))
      .where(whereClause)
      .orderBy(desc(forms.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({
      success: true,
      data: formList,
      total: Number(totalRes?.count || 0),
      page,
      limit,
    });
  });

  // ── PATCH /v1/admin/forms/:id/status ────────────────────────────────────────
  app.patch("/forms/:id/status", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const { status } = z.object({ status: z.enum(["active", "draft", "inactive"]) }).parse(req.body);

    await db.update(forms).set({ status, updatedAt: new Date() }).where(eq(forms.id, id));

    return reply.send({
      success: true,
      message: `Form marked as ${status}.`,
    });
  });

  // ── DELETE /v1/admin/forms/:id ──────────────────────────────────────────────
  app.delete("/forms/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };

    await db.delete(forms).where(eq(forms.id, id));

    return reply.send({
      success: true,
      message: "Form deleted successfully.",
    });
  });

  // ── GET /v1/admin/projects (All Teams & Organizations) ──────────────────────
  app.get("/projects", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit, search } = z
      .object({
        page: z.coerce.number().default(1),
        limit: z.coerce.number().max(100).default(20),
        search: z.string().optional(),
      })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      conditions.push(or(ilike(teams.name, q), ilike(teams.slug, q), ilike(users.email, q)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(teams)
      .leftJoin(users, eq(teams.ownerId, users.id))
      .where(whereClause);

    const projectList = await db
      .select({
        id: teams.id,
        name: teams.name,
        slug: teams.slug,
        sandboxMode: teams.sandboxMode,
        createdAt: teams.createdAt,
        ownerId: teams.ownerId,
        ownerName: users.name,
        ownerEmail: users.email,
        ownerPlan: users.plan,
        memberCount: sql<number>`(SELECT count(*) FROM ${teamMembers} WHERE ${teamMembers.teamId} = ${teams.id})`,
        domainCount: sql<number>`(SELECT count(*) FROM ${domains} WHERE ${domains.teamId} = ${teams.id})`,
        formCount: sql<number>`(SELECT count(*) FROM ${forms} WHERE ${forms.teamId} = ${teams.id})`,
      })
      .from(teams)
      .leftJoin(users, eq(teams.ownerId, users.id))
      .where(whereClause)
      .orderBy(desc(teams.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({
      success: true,
      data: projectList,
      total: Number(totalRes?.count || 0),
      page,
      limit,
    });
  });

  // ── GET /v1/admin/emails/logs (Platform-wide Email Logs) ────────────────────
  app.get("/emails/logs", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit, search, status } = z
      .object({
        page: z.coerce.number().default(1),
        limit: z.coerce.number().max(100).default(25),
        search: z.string().optional(),
        status: z.string().optional(),
      })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      conditions.push(or(ilike(emails.toEmail, q), ilike(emails.fromEmail, q), ilike(emails.subject, q)));
    }
    if (status && status !== "all") {
      conditions.push(eq(emails.status, status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(emails)
      .where(whereClause);

    const emailList = await db
      .select({
        id: emails.id,
        fromEmail: emails.fromEmail,
        fromName: emails.fromName,
        toEmail: emails.toEmail,
        toName: emails.toName,
        subject: emails.subject,
        status: emails.status,
        sentAt: emails.sentAt,
        createdAt: emails.createdAt,
        teamId: emails.teamId,
        teamSlug: teams.slug,
      })
      .from(emails)
      .leftJoin(teams, eq(emails.teamId, teams.id))
      .where(whereClause)
      .orderBy(desc(emails.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({
      success: true,
      data: emailList,
      total: Number(totalRes?.count || 0),
      page,
      limit,
    });
  });

  // ── POST /v1/admin/suppression ─────────────────────────────────────────────
  app.post("/suppression", { preHandler: adminOnly }, async (req, reply) => {
    const { email, reason, userId } = z
      .object({ email: z.string().email(), reason: z.string(), userId: z.string().uuid() })
      .parse(req.body);

    await db.insert(suppressionList).values({ teamId: userId, email, reason }).onConflictDoNothing();
    return reply.send({ success: true, data: { message: "Address added to suppression list." } });
  });

  // ── GET /v1/admin/domains ──────────────────────────────────────────────────
  app.get("/domains", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit } = z
      .object({ page: z.coerce.number().default(1), limit: z.coerce.number().max(100).default(20) })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const domainList = await db
      .select({
        id: domains.id,
        domain: domains.domain,
        status: domains.status,
        createdAt: domains.createdAt,
        teamId: domains.teamId,
        teamName: teams.name,
        teamSlug: teams.slug,
      })
      .from(domains)
      .leftJoin(teams, eq(domains.teamId, teams.id))
      .orderBy(desc(domains.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({ success: true, data: domainList });
  });

  // ── GET /v1/admin/tickets ──────────────────────────────────────────────────
  app.get("/tickets", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit } = z
      .object({ page: z.coerce.number().default(1), limit: z.coerce.number().max(100).default(20) })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const ticketsList = await db
      .select({
        id: supportTickets.id,
        userId: supportTickets.userId,
        teamId: supportTickets.teamId,
        teamSlug: teams.slug,
        subject: supportTickets.subject,
        description: supportTickets.description,
        status: supportTickets.status,
        createdAt: supportTickets.createdAt,
      })
      .from(supportTickets)
      .leftJoin(teams, eq(supportTickets.teamId, teams.id))
      .orderBy(desc(supportTickets.createdAt))
      .limit(limit)
      .offset(offset);

    return reply.send({ success: true, data: ticketsList });
  });

  // ── GET /v1/admin/tickets/:id/messages ─────────────────────────────────────
  app.get("/tickets/:id/messages", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);

    const messages = await db
      .select({
        id: supportTicketMessages.id,
        senderType: supportTicketMessages.senderType,
        message: supportTicketMessages.message,
        createdAt: supportTicketMessages.createdAt,
      })
      .from(supportTicketMessages)
      .where(eq(supportTicketMessages.ticketId, id))
      .orderBy(asc(supportTicketMessages.createdAt));

    return reply.send({ success: true, data: messages });
  });

  // ── POST /v1/admin/tickets/:id/reply ───────────────────────────────────────
  app.post("/tickets/:id/reply", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    const { message, markResolved } = z.object({
      message: z.string().min(1),
      markResolved: z.boolean().default(true),
    }).parse(req.body);

    const [ticket] = await db
      .select({
        id: supportTickets.id,
        userId: supportTickets.userId,
        subject: supportTickets.subject,
      })
      .from(supportTickets)
      .where(eq(supportTickets.id, id));

    if (!ticket) {
      return reply.code(404).send({ success: false, error: "Ticket not found" });
    }

    await db.insert(supportTicketMessages).values({
      ticketId: id,
      senderType: "admin",
      message,
    });

    if (markResolved) {
      await db.update(supportTickets).set({ status: "resolved" }).where(eq(supportTickets.id, id));
    }

    try {
      const [user] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, ticket.userId));
      if (user && user.email) {
        const { sendSupportReplyEmail } = await import("../services/email.service.js");
        await sendSupportReplyEmail(user.email, user.name || "there", ticket.subject, "", message);
      }
    } catch (e) {
      console.error("Failed to send reply email:", e);
    }

    return reply.send({ success: true, message: "Reply sent successfully" });
  });

  // ── GET /v1/admin/suppression (List suppressions) ──────────────────────────
  app.get("/suppression", { preHandler: adminOnly }, async (req, reply) => {
    const { page, limit } = z
      .object({ page: z.coerce.number().default(1), limit: z.coerce.number().max(100).default(20) })
      .parse(req.query);

    const offset = (page - 1) * limit;

    const list = await db
      .select({
        id: suppressionList.id,
        email: suppressionList.email,
        reason: suppressionList.reason,
        createdAt: suppressionList.addedAt,
        teamId: suppressionList.teamId,
      })
      .from(suppressionList)
      .orderBy(desc(suppressionList.addedAt))
      .limit(limit)
      .offset(offset);

    return reply.send({ success: true, data: list });
  });

  // ── DELETE /v1/admin/suppression/:id ───────────────────────────────────────
  app.delete("/suppression/:id", { preHandler: adminOnly }, async (req, reply) => {
    const { id } = req.params as { id: string };
    await db.delete(suppressionList).where(eq(suppressionList.id, id));
    return reply.send({ success: true, data: { message: "Removed from suppression list." } });
  });
}
