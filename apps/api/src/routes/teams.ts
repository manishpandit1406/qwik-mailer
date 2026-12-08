import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, users } from "@qwikmailer/db";
import { authenticate, requireTeamRole } from "../middleware/auth.js";
import { checkProjectLimit, checkTeamMemberLimit } from "../middleware/quota.js";
import { PLAN_LIMITS, PlanType } from "../config/plans.js";
import crypto from "crypto";
import {
  sendTeamInviteEmail,
  sendProjectTransferInviteEmail,
  sendProjectTransferCompletedEmail,
} from "../services/email.service.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function firstRow(res: any): any | undefined {
  const rows = res?.rows || res;
  return Array.isArray(rows) ? rows[0] : undefined;
}

function allRows(res: any): any[] {
  const rows = res?.rows || res;
  return Array.isArray(rows) ? rows : [];
}

async function resolveTransferRecipient(identifier: string) {
  const clean = String(identifier || "").trim();
  if (!clean) return null;

  if (UUID_REGEX.test(clean)) {
    const byId = await db.query.users.findFirst({
      where: eq(users.id, clean),
      columns: { id: true, email: true, name: true, plan: true, isActive: true, isSuspended: true },
    });
    if (byId) return byId;
  }

  const res = await db.execute(
    sql`SELECT id, email, name, plan, is_active as "isActive", is_suspended as "isSuspended"
        FROM users
        WHERE LOWER(email) = LOWER(${clean})
        LIMIT 1`
  );
  return firstRow(res) || null;
}

async function checkRecipientProjectCapacity(
  executor: { execute: (q: any) => Promise<any> },
  recipientId: string,
  planRaw?: string | null
): Promise<{ allowed: boolean; current: number; max: number; plan: PlanType }> {
  const plan = ((planRaw || "free") as PlanType);
  const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const countRes = await executor.execute(
    sql`SELECT COUNT(*)::int AS cnt FROM teams WHERE owner_id = ${recipientId}`
  );
  const current = Number(firstRow(countRes)?.cnt || 0);
  return {
    allowed: current < limits.maxProjects,
    current,
    max: limits.maxProjects,
    plan,
  };
}

// Raw SQL approach for team tables since schema might not have them exported yet
async function getTeamsByOwner(userId: string) {
  const result = await db.execute(
    sql`SELECT t.*, 
      (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) as member_count
     FROM teams t 
     WHERE t.owner_id = ${userId} 
     ORDER BY t.created_at DESC`
  );
  return result;
}

export async function teamRoutes(app: FastifyInstance) {
  // GET /v1/teams - Get user's teams
  app.get("/", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string };
    try {
      const owned = await db.execute(
        sql`SELECT t.id, t.name, t.slug, t.created_at,
          (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id = t.id) as member_count,
          'owner' as role
         FROM teams t WHERE t.owner_id = ${user.sub}`
      );
      const member = await db.execute(
        sql`SELECT t.id, t.name, t.slug, t.created_at, tm.role,
          (SELECT COUNT(*) FROM team_members m WHERE m.team_id = t.id) as member_count
         FROM team_members tm
         JOIN teams t ON t.id = tm.team_id
         WHERE tm.user_id = ${user.sub} AND t.owner_id != ${user.sub}`
      );
      return reply.send({ success: true, data: { owned: (owned as any).rows || owned, member: (member as any).rows || member } });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // POST /v1/teams - Create team
  app.post("/", { preHandler: [authenticate, checkProjectLimit] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { name } = z.object({ name: z.string().min(1).max(100) }).parse(req.body);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      + "-" + crypto.randomBytes(3).toString("hex");

    try {
      const result = await db.execute(
        sql`INSERT INTO teams (owner_id, name, slug) VALUES (${user.sub}, ${name}, ${slug}) RETURNING *`
      );
      const team = Array.isArray(result) ? result[0] : (result as any).rows?.[0] || result[0];
      // Add owner as member
      await db.execute(
        sql`INSERT INTO team_members (team_id, user_id, role) VALUES (${team.id}, ${user.sub}, 'owner')`
      );
      return reply.code(201).send({ success: true, data: team });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // ─── Project Ownership Transfer ───────────────────────────────────────────

  // GET /v1/teams/transfers/incoming - Pending transfers sent to current user
  app.get("/transfers/incoming", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string };
    try {
      const res = await db.execute(
        sql`SELECT pt.id,
                   pt.team_id as "teamId",
                   pt.token,
                   pt.keep_previous_owner_as_admin as "keepPreviousOwnerAsAdmin",
                   pt.expires_at as "expiresAt",
                   pt.created_at as "createdAt",
                   t.name as "projectName",
                   t.slug as "projectSlug",
                   u.name as "fromName",
                   u.email as "fromEmail"
            FROM project_transfers pt
            JOIN teams t ON t.id = pt.team_id
            JOIN users u ON u.id = pt.from_user_id
            WHERE pt.to_user_id = ${user.sub}
              AND pt.status = 'pending'
              AND pt.expires_at > now()
            ORDER BY pt.created_at DESC`
      );
      return reply.send({ success: true, data: allRows(res) });
    } catch (err: any) {
      console.error("[Teams Transfer Incoming]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // GET /v1/teams/transfer/:token - Preview transfer request details
  app.get("/transfer/:token", async (req, reply) => {
    const { token } = req.params as { token: string };
    try {
      const res = await db.execute(
        sql`SELECT pt.id,
                   pt.team_id as "teamId",
                   pt.to_email as "toEmail",
                   pt.keep_previous_owner_as_admin as "keepPreviousOwnerAsAdmin",
                   pt.status,
                   pt.expires_at as "expiresAt",
                   pt.created_at as "createdAt",
                   t.name as "projectName",
                   t.slug as "projectSlug",
                   u_from.name as "fromName",
                   u_from.email as "fromEmail",
                   u_to.name as "toName",
                   (SELECT COUNT(*)::int FROM forms f WHERE f.team_id = t.id) as "formsCount",
                   (SELECT COUNT(*)::int FROM contacts c WHERE c.team_id = t.id) as "contactsCount",
                   (SELECT COUNT(*)::int FROM domains d WHERE d.team_id = t.id) as "domainsCount"
            FROM project_transfers pt
            JOIN teams t ON t.id = pt.team_id
            JOIN users u_from ON u_from.id = pt.from_user_id
            JOIN users u_to ON u_to.id = pt.to_user_id
            WHERE pt.token = ${token}
            LIMIT 1`
      );
      const transfer = firstRow(res);
      if (!transfer) {
        return reply.code(404).send({ success: false, error: "Project transfer request not found." });
      }
      if (transfer.status !== "pending") {
        return reply.code(400).send({
          success: false,
          error: `This transfer request has already been ${transfer.status}.`,
        });
      }
      if (new Date(transfer.expiresAt) < new Date()) {
        return reply.code(400).send({ success: false, error: "This transfer request has expired." });
      }

      return reply.send({ success: true, data: transfer });
    } catch (err: any) {
      console.error("[Teams Transfer Preview]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // POST /v1/teams/transfer/:token/accept - Accept project ownership transfer atomically
  app.post("/transfer/:token/accept", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string; source?: string };
    if (user.source !== "dashboard") {
      return reply.code(403).send({ success: false, error: "Please sign in from the dashboard to accept project transfers." });
    }
    const { token } = req.params as { token: string };

    try {
      const outcome = await db.transaction(async (tx) => {
        const ptRes = await tx.execute(
          sql`SELECT * FROM project_transfers WHERE token = ${token} FOR UPDATE`
        );
        const transfer = firstRow(ptRes);
        if (!transfer) {
          return { ok: false as const, code: 404, error: "Transfer request not found." };
        }
        if (transfer.status !== "pending") {
          return { ok: false as const, code: 400, error: `This transfer request has already been ${transfer.status}.` };
        }
        if (new Date(transfer.expires_at) < new Date()) {
          await tx.execute(sql`UPDATE project_transfers SET status = 'expired' WHERE id = ${transfer.id}`);
          return { ok: false as const, code: 400, error: "This transfer request has expired." };
        }
        if (transfer.to_user_id !== user.sub) {
          return { ok: false as const, code: 403, error: "This transfer request was sent to a different account." };
        }

        const teamRes = await tx.execute(
          sql`SELECT id, name, slug, owner_id FROM teams WHERE id = ${transfer.team_id} FOR UPDATE`
        );
        const team = firstRow(teamRes);
        if (!team) {
          return { ok: false as const, code: 404, error: "Project no longer exists." };
        }
        if (team.owner_id !== transfer.from_user_id) {
          await tx.execute(
            sql`UPDATE project_transfers SET status = 'cancelled', responded_at = now() WHERE id = ${transfer.id}`
          );
          return { ok: false as const, code: 409, error: "Project ownership changed before this transfer was accepted." };
        }

        const recipientRes = await tx.execute(
          sql`SELECT id, email, name, plan, is_active, is_suspended FROM users WHERE id = ${user.sub} LIMIT 1`
        );
        const recipient = firstRow(recipientRes);
        if (!recipient || !recipient.is_active || recipient.is_suspended) {
          return { ok: false as const, code: 403, error: "Recipient account is inactive or suspended." };
        }

        const capacity = await checkRecipientProjectCapacity(tx, recipient.id, recipient.plan);
        if (!capacity.allowed) {
          return {
            ok: false as const,
            code: 402,
            error: `Your current plan (${capacity.plan}) allows up to ${capacity.max} owned project${capacity.max === 1 ? "" : "s"}. Please upgrade or free a slot before accepting.`,
          };
        }

        const prevOwnerRes = await tx.execute(
          sql`SELECT id, email, name FROM users WHERE id = ${transfer.from_user_id} LIMIT 1`
        );
        const prevOwner = firstRow(prevOwnerRes);

        // 1. Transfer ownership on teams row
        await tx.execute(
          sql`UPDATE teams SET owner_id = ${recipient.id}, updated_at = now() WHERE id = ${team.id}`
        );

        // 2. Grant 'owner' role to recipient in team_members
        await tx.execute(
          sql`INSERT INTO team_members (team_id, user_id, role)
              VALUES (${team.id}, ${recipient.id}, 'owner')
              ON CONFLICT (team_id, user_id) DO UPDATE SET role = 'owner'`
        );

        // 3. Downgrade or remove previous owner in team_members
        if (transfer.keep_previous_owner_as_admin) {
          await tx.execute(
            sql`INSERT INTO team_members (team_id, user_id, role)
                VALUES (${team.id}, ${transfer.from_user_id}, 'admin')
                ON CONFLICT (team_id, user_id) DO UPDATE SET role = 'admin'`
          );
        } else {
          await tx.execute(
            sql`DELETE FROM team_members WHERE team_id = ${team.id} AND user_id = ${transfer.from_user_id}`
          );
        }

        // 4. Reassign project-scoped domains and senders so the new owner has full DNS/sender access
        await tx.execute(
          sql`UPDATE domains SET user_id = ${recipient.id}, updated_at = now() WHERE team_id = ${team.id}`
        );
        await tx.execute(
          sql`UPDATE domain_senders SET user_id = ${recipient.id} WHERE team_id = ${team.id}`
        );

        // 5. Mark this transfer accepted and close any other pending transfers for this project
        await tx.execute(
          sql`UPDATE project_transfers SET status = 'accepted', responded_at = now() WHERE id = ${transfer.id}`
        );
        await tx.execute(
          sql`UPDATE project_transfers SET status = 'cancelled', responded_at = now()
              WHERE team_id = ${team.id} AND id != ${transfer.id} AND status = 'pending'`
        );

        return {
          ok: true as const,
          teamId: team.id as string,
          projectName: team.name as string,
          keepPreviousOwnerAsAdmin: Boolean(transfer.keep_previous_owner_as_admin),
          recipient,
          prevOwner,
        };
      });

      if (!outcome.ok) {
        return reply.code(outcome.code).send({ success: false, error: outcome.error });
      }

      // Send completion notifications (non-blocking)
      if (outcome.recipient?.email && outcome.prevOwner?.email) {
        sendProjectTransferCompletedEmail({
          toEmail: outcome.recipient.email,
          recipientName: outcome.recipient.name,
          otherPartyName: outcome.prevOwner.name || outcome.prevOwner.email,
          otherPartyEmail: outcome.prevOwner.email,
          projectName: outcome.projectName,
          isNewOwner: true,
          keepPreviousOwnerAsAdmin: outcome.keepPreviousOwnerAsAdmin,
        }).catch((e) => console.error("[Teams Transfer] Failed to email new owner:", e));

        sendProjectTransferCompletedEmail({
          toEmail: outcome.prevOwner.email,
          recipientName: outcome.prevOwner.name,
          otherPartyName: outcome.recipient.name || outcome.recipient.email,
          otherPartyEmail: outcome.recipient.email,
          projectName: outcome.projectName,
          isNewOwner: false,
          keepPreviousOwnerAsAdmin: outcome.keepPreviousOwnerAsAdmin,
        }).catch((e) => console.error("[Teams Transfer] Failed to email previous owner:", e));
      }

      return reply.send({
        success: true,
        data: {
          teamId: outcome.teamId,
          projectName: outcome.projectName,
          keepPreviousOwnerAsAdmin: outcome.keepPreviousOwnerAsAdmin,
        },
      });
    } catch (err: any) {
      console.error("[Teams Transfer Accept]", err);
      return reply.code(500).send({ success: false, error: err?.message || "Failed to complete project transfer" });
    }
  });

  // POST /v1/teams/transfer/:token/decline - Decline a pending project transfer
  app.post("/transfer/:token/decline", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { token } = req.params as { token: string };
    try {
      const res = await db.execute(
        sql`UPDATE project_transfers
            SET status = 'declined', responded_at = now()
            WHERE token = ${token} AND to_user_id = ${user.sub} AND status = 'pending'
            RETURNING id`
      );
      if (allRows(res).length === 0) {
        return reply.code(404).send({ success: false, error: "Pending transfer request not found for your account." });
      }
      return reply.send({ success: true });
    } catch (err: any) {
      console.error("[Teams Transfer Decline]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // GET /v1/teams/:id/transfer - Check active pending transfer for a project
  app.get("/:id/transfer", { preHandler: [authenticate, requireTeamRole(["owner", "admin"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };
    try {
      const ownerRes = await db.execute(
        sql`SELECT id FROM teams WHERE id = ${id} AND owner_id = ${user.sub} LIMIT 1`
      );
      if (!firstRow(ownerRes)) {
        return reply.send({ success: true, data: null });
      }
      const res = await db.execute(
        sql`SELECT pt.id,
                   pt.to_email as "toEmail",
                   pt.token,
                   pt.keep_previous_owner_as_admin as "keepPreviousOwnerAsAdmin",
                   pt.status,
                   pt.expires_at as "expiresAt",
                   pt.created_at as "createdAt",
                   u.name as "toName"
            FROM project_transfers pt
            JOIN users u ON u.id = pt.to_user_id
            WHERE pt.team_id = ${id} AND pt.status = 'pending' AND pt.expires_at > now()
            ORDER BY pt.created_at DESC
            LIMIT 1`
      );
      const pending = firstRow(res) || null;
      if (pending) {
        const baseUrl = process.env.NEXTAUTH_URL ?? "https://qwikmailer.in";
        pending.transferLink = `${baseUrl}/transfer/${pending.token}`;
      }
      return reply.send({ success: true, data: pending });
    } catch (err: any) {
      console.error("[Teams Transfer Get]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // POST /v1/teams/:id/transfer - Initiate project ownership transfer (Owner only)
  app.post("/:id/transfer", { preHandler: [authenticate, requireTeamRole(["owner"])] }, async (req, reply) => {
    const user = req.user as { sub: string; source?: string };
    if (user.source !== "dashboard") {
      return reply.code(403).send({ success: false, error: "Project transfer can only be initiated from the dashboard." });
    }
    const { id } = req.params as { id: string };
    const { recipient, confirmProjectName, keepPreviousOwnerAsAdmin } = z
      .object({
        recipient: z.string().min(3).max(255),
        confirmProjectName: z.string().min(1),
        keepPreviousOwnerAsAdmin: z.boolean().optional().default(true),
      })
      .parse(req.body);

    try {
      const teamRes = await db.execute(
        sql`SELECT id, name, slug, owner_id FROM teams WHERE id = ${id} LIMIT 1`
      );
      const team = firstRow(teamRes);
      if (!team) {
        return reply.code(404).send({ success: false, error: "Project not found." });
      }
      if (team.owner_id !== user.sub) {
        return reply.code(403).send({ success: false, error: "Only the current project owner can transfer ownership." });
      }
      if (confirmProjectName.trim() !== String(team.name).trim()) {
        return reply.code(400).send({ success: false, error: "Project name confirmation does not match." });
      }

      const targetUser = await resolveTransferRecipient(recipient);
      if (!targetUser) {
        return reply.code(404).send({
          success: false,
          error: "No Qwik Mailer account found for that email or user ID. The recipient must have an existing account.",
        });
      }
      if (!targetUser.isActive || targetUser.isSuspended) {
        return reply.code(400).send({
          success: false,
          error: "Recipient account is inactive or suspended and cannot receive project ownership.",
        });
      }
      if (targetUser.id === user.sub) {
        return reply.code(400).send({
          success: false,
          error: "You are already the owner of this project.",
        });
      }

      const capacity = await checkRecipientProjectCapacity(db, targetUser.id, targetUser.plan);
      if (!capacity.allowed) {
        return reply.code(402).send({
          success: false,
          error: `Recipient (${targetUser.email}) is on the ${capacity.plan} plan (max ${capacity.max} owned project${capacity.max === 1 ? "" : "s"}) and has reached their limit. They must upgrade or free a project slot first.`,
        });
      }

      const senderRes = await db.execute(
        sql`SELECT name, email FROM users WHERE id = ${user.sub} LIMIT 1`
      );
      const senderUser = firstRow(senderRes);

      // Supersede any older pending transfer requests for this project
      await db.execute(
        sql`UPDATE project_transfers SET status = 'cancelled', responded_at = now()
            WHERE team_id = ${id} AND status = 'pending'`
      );

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const insertedRes = await db.execute(
        sql`INSERT INTO project_transfers (team_id, from_user_id, to_user_id, to_email, token, keep_previous_owner_as_admin, status, expires_at)
            VALUES (${id}, ${user.sub}, ${targetUser.id}, ${targetUser.email}, ${token}, ${keepPreviousOwnerAsAdmin}, 'pending', ${expiresAt.toISOString()})
            RETURNING id`
      );
      const transferId = firstRow(insertedRes)?.id;
      const baseUrl = process.env.NEXTAUTH_URL ?? "https://qwikmailer.in";
      const transferLink = `${baseUrl}/transfer/${token}`;

      try {
        await sendProjectTransferInviteEmail({
          toEmail: targetUser.email,
          recipientName: targetUser.name || undefined,
          senderName: senderUser?.name || senderUser?.email || "Project Owner",
          senderEmail: senderUser?.email || "",
          projectName: team.name,
          projectSlug: team.slug,
          transferLink,
          expiresAt,
          keepPreviousOwnerAsAdmin,
        });
      } catch (mailErr) {
        console.error("[Teams Transfer] Failed to send transfer invite email:", mailErr);
      }

      return reply.code(201).send({
        success: true,
        data: {
          id: transferId,
          toEmail: targetUser.email,
          toName: targetUser.name,
          keepPreviousOwnerAsAdmin,
          token,
          transferLink,
          expiresAt,
        },
      });
    } catch (err: any) {
      console.error("[Teams Transfer Create]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // DELETE /v1/teams/:id/transfer - Cancel pending project transfer (Owner only)
  app.delete("/:id/transfer", { preHandler: [authenticate, requireTeamRole(["owner"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };
    try {
      const res = await db.execute(
        sql`UPDATE project_transfers
            SET status = 'cancelled', responded_at = now()
            WHERE team_id = ${id} AND from_user_id = ${user.sub} AND status = 'pending'
            RETURNING id`
      );
      if (allRows(res).length === 0) {
        return reply.code(404).send({ success: false, error: "No active pending transfer found." });
      }
      return reply.send({ success: true });
    } catch (err: any) {
      console.error("[Teams Transfer Cancel]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });
  // GET /v1/teams/invite/:token
  app.get("/invite/:token", async (req, reply) => {
    const { token } = req.params as { token: string };
    try {
      const inviteData = await db.execute(
        sql`SELECT i.email, i.role, i.expires_at as "expiresAt", t.name as "teamName", u.name as "inviterName"
         FROM team_invites i
         JOIN teams t ON t.id = i.team_id
         JOIN users u ON u.id = i.invited_by
         WHERE i.token = ${token}`
      );
      const rows = (inviteData as any).rows || inviteData;
      if (!rows.length) {
        return reply.code(404).send({ success: false, error: "Invite not found or expired." });
      }
      const invite = rows[0];
      if (new Date(invite.expiresAt) < new Date()) {
        return reply.code(400).send({ success: false, error: "Invite has expired." });
      }
      return reply.send({ success: true, data: invite });
    } catch (err: any) {
      console.error("[Teams Invite]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // POST /v1/teams/invite/:token/accept
  app.post("/invite/:token/accept", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { token } = req.params as { token: string };
    try {
      // Get invite
      const inviteData = await db.execute(
        sql`SELECT id, team_id, email, role, expires_at FROM team_invites WHERE token = ${token}`
      );
      const rows = (inviteData as any).rows || inviteData;
      if (!rows.length) {
        return reply.code(404).send({ success: false, error: "Invite not found." });
      }
      const invite = rows[0];
      const inviteTeamId = invite.team_id || invite.teamId;
      const inviteExpiresAt = invite.expires_at || invite.expiresAt;
      if (new Date(inviteExpiresAt) < new Date()) {
        return reply.code(400).send({ success: false, error: "Invite has expired." });
      }

      // Check if user email matches invite email
      const userData = await db.execute(sql`SELECT email FROM users WHERE id = ${user.sub}`);
      const userEmail = ((userData as any).rows || userData)[0]?.email;
      if (userEmail !== invite.email) {
        return reply.code(403).send({ success: false, error: "This invite was sent to a different email address." });
      }

      // Check if user is already in the team
      const existingMemberData = await db.execute(
        sql`SELECT id FROM team_members WHERE team_id = ${inviteTeamId} AND user_id = ${user.sub}`
      );
      const existingMemberRows = (existingMemberData as any).rows || existingMemberData;
      
      if (existingMemberRows.length > 0) {
        await db.execute(
          sql`UPDATE team_members SET role = ${invite.role} WHERE team_id = ${inviteTeamId} AND user_id = ${user.sub}`
        );
      } else {
        await db.execute(
          sql`INSERT INTO team_members (team_id, user_id, role) VALUES (${inviteTeamId}, ${user.sub}, ${invite.role})`
        );
      }

      // Delete invite
      await db.execute(sql`DELETE FROM team_invites WHERE token = ${token}`);

      return reply.send({ success: true, data: { teamId: inviteTeamId } });
    } catch (err: any) {
      console.error("[Teams Invite Accept]", err);
      require("fs").writeFileSync("scratch/error.log", String(err.stack || err.message || err));
      return reply.code(500).send({ success: false, error: err.message || "Internal server error" });
    }
  });

  // GET /v1/teams/:id/members
  app.get("/:id/members", { preHandler: authenticate }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };

    try {
      // Verify access
      const access = await db.execute(
        sql`SELECT 1 FROM teams WHERE id = ${id} AND owner_id = ${user.sub} 
         UNION SELECT 1 FROM team_members WHERE team_id = ${id} AND user_id = ${user.sub}`
      );
      if (!(access as any).rows?.length && !(Array.isArray(access) && access.length > 0)) return reply.code(403).send({ success: false, error: "Access denied" });

      const members = await db.execute(
        sql`SELECT tm.id, tm.role, tm.joined_at, u.name, u.email, u.id as user_id, u.avatar_url
         FROM team_members tm
         JOIN users u ON u.id = tm.user_id
         WHERE tm.team_id = ${id}
         ORDER BY tm.joined_at ASC`
      );
      return reply.send({ success: true, data: (members as any).rows || members });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // POST /v1/teams/:id/invite
  app.post("/:id/invite", { preHandler: [authenticate, requireTeamRole(["owner", "admin"]), checkTeamMemberLimit] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };
    const { email, role } = z.object({
      email: z.string().email(),
      role: z.enum(["admin", "member", "viewer"]).default("member"),
    }).parse(req.body);

    try {
      // Only owner/admin can invite
      const isOwner = await db.execute(
        sql`SELECT 1 FROM teams WHERE id = ${id} AND owner_id = ${user.sub}`
      );
      const isOwnerRows = (isOwner as any).rows || isOwner;
      const ownerExists = Array.isArray(isOwnerRows) ? isOwnerRows.length > 0 : !!isOwnerRows?.length;

      let myRole: string | undefined;
      if (ownerExists) {
        myRole = "owner";
      } else {
        const access = await db.execute(
          sql`SELECT role FROM team_members WHERE team_id = ${id} AND user_id = ${user.sub}`
        );
        const rows = (access as any).rows || access;
        myRole = rows[0]?.role;
      }

      if (!myRole || (myRole !== "owner" && myRole !== "admin")) {
        return reply.code(403).send({ success: false, error: "Only admins can invite members" });
      }

      // Check if user being invited is already an active member of this project
      const existingMember = await db.execute(
        sql`SELECT 1 FROM team_members tm
            JOIN users u ON u.id = tm.user_id
            WHERE tm.team_id = ${id} AND LOWER(u.email) = LOWER(${email})`
      );
      const existingMemberRows = (existingMember as any).rows || existingMember;
      if (Array.isArray(existingMemberRows) ? existingMemberRows.length > 0 : !!existingMemberRows?.length) {
        return reply.code(400).send({
          success: false,
          error: "This user is already a member of this project.",
        });
      }

      // Delete existing pending invites for this email in this team to prevent duplicate tokens
      await db.execute(
        sql`DELETE FROM team_invites WHERE team_id = ${id} AND LOWER(email) = LOWER(${email})`
      );

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      await db.execute(
        sql`INSERT INTO team_invites (team_id, invited_by, email, role, token, expires_at)
         VALUES (${id}, ${user.sub}, ${email}, ${role}, ${token}, ${expiresAt.toISOString()})
         ON CONFLICT (token) DO NOTHING`
      );

      const inviteLink = `${process.env.NEXTAUTH_URL ?? "https://qwikmailer.in"}/invite/${token}`;

      // Fetch team and user names for the email
      const teamQuery = await db.execute(sql`SELECT name FROM teams WHERE id = ${id}`);
      const teamName = ((teamQuery as any).rows || teamQuery)[0]?.name || "a team";
      
      const userQuery = await db.execute(sql`SELECT name FROM users WHERE id = ${user.sub}`);
      const inviterName = ((userQuery as any).rows || userQuery)[0]?.name || "Someone";

      try {
        await sendTeamInviteEmail(
          email,
          inviterName,
          teamName,
          inviteLink,
          role,
          expiresAt
        );
      } catch (e) {
        console.error("[Teams] Failed to send invite email", e);
      }

      return reply.send({
        success: true,
        data: { email, role, inviteLink, token, expiresAt },
      });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // PATCH /v1/teams/:id/members/:memberId/role
  app.patch("/:id/members/:memberId/role", { preHandler: [authenticate, requireTeamRole(["owner", "admin"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id, memberId } = req.params as { id: string; memberId: string };
    const { role } = z.object({ role: z.enum(["admin", "member", "viewer"]) }).parse(req.body);

    try {
      // Check if user is owner or admin
      const isOwner = await db.execute(
        sql`SELECT 1 FROM teams WHERE id = ${id} AND owner_id = ${user.sub}`
      );
      const isOwnerRows = (isOwner as any).rows || isOwner;
      const ownerExists = Array.isArray(isOwnerRows) ? isOwnerRows.length > 0 : !!isOwnerRows?.length;

      let hasPermission = ownerExists;
      if (!hasPermission) {
        const userRoleQuery = await db.execute(
          sql`SELECT role FROM team_members WHERE team_id = ${id} AND user_id = ${user.sub}`
        );
        const userRoleRows = (userRoleQuery as any).rows || userRoleQuery;
        const myRole = userRoleRows[0]?.role;
        hasPermission = myRole === "owner" || myRole === "admin";
      }

      if (!hasPermission) {
        return reply.code(403).send({ success: false, error: "Only owners and admins can change member roles" });
      }

      // Check target member: prevent modifying the team owner's role
      const targetQuery = await db.execute(
        sql`SELECT tm.id, tm.role, tm.user_id, t.owner_id
            FROM team_members tm
            JOIN teams t ON t.id = tm.team_id
            WHERE tm.id = ${memberId} AND tm.team_id = ${id}`
      );
      const targetRows = (targetQuery as any).rows || targetQuery;
      if (!targetRows.length) {
        return reply.code(404).send({ success: false, error: "Member not found" });
      }

      const targetMember = targetRows[0];
      if (targetMember.role === "owner" || targetMember.user_id === targetMember.owner_id) {
        return reply.code(400).send({ success: false, error: "Cannot change the role of the team owner" });
      }

      await db.execute(
        sql`UPDATE team_members SET role = ${role} WHERE id = ${memberId} AND team_id = ${id}`
      );
      return reply.send({ success: true, data: { memberId, role } });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // DELETE /v1/teams/:id/members/:memberId
  app.delete("/:id/members/:memberId", { preHandler: [authenticate, requireTeamRole(["owner", "admin"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id, memberId } = req.params as { id: string; memberId: string };

    try {
      // Owner can remove anyone; members can remove themselves
      const isOwner = await db.execute(
        sql`SELECT 1 FROM teams WHERE id = ${id} AND owner_id = ${user.sub}`
      );
      const isSelf = await db.execute(
        sql`SELECT 1 FROM team_members WHERE id = ${memberId} AND user_id = ${user.sub}`
      );

      const ownerLen = (isOwner as any).rows?.length || (Array.isArray(isOwner) ? isOwner.length : 0);
      const selfLen = (isSelf as any).rows?.length || (Array.isArray(isSelf) ? isSelf.length : 0);

      if (!ownerLen && !selfLen) {
        return reply.code(403).send({ success: false, error: "Permission denied" });
      }

      await db.execute(sql`DELETE FROM team_members WHERE id = ${memberId} AND team_id = ${id}`);
      return reply.send({ success: true });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // PATCH /v1/teams/:id - Update team
  app.patch("/:id", { preHandler: [authenticate, requireTeamRole(["owner", "admin"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };
    const { name, slug } = z.object({
      name: z.string().min(1).max(100).optional(),
      slug: z.string().min(2).max(100).optional(),
    }).parse(req.body);

    try {
      const isOwner = await db.execute(
        sql`SELECT 1 FROM teams WHERE id = ${id} AND owner_id = ${user.sub}`
      );
      if (!(isOwner as any).rows?.length && !(Array.isArray(isOwner) && isOwner.length > 0)) {
        return reply.code(403).send({ success: false, error: "Only owners can update team settings" });
      }

      let cleanSlug: string | undefined;
      if (slug) {
        cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (cleanSlug.length < 2) {
          return reply.code(400).send({ success: false, error: "Project slug must be at least 2 characters." });
        }
        // Check uniqueness across teams
        const existing = await db.execute(
          sql`SELECT id FROM teams WHERE slug = ${cleanSlug} AND id != ${id}`
        );
        const existingRows = (existing as any).rows || existing;
        if (Array.isArray(existingRows) ? existingRows.length > 0 : !!existingRows?.length) {
          return reply.code(400).send({
            success: false,
            error: "This Project ID / Slug is already in use by another project. Please choose another unique identifier.",
          });
        }
      }

      if (name && cleanSlug) {
        await db.execute(
          sql`UPDATE teams SET name = ${name}, slug = ${cleanSlug} WHERE id = ${id}`
        );
      } else if (name) {
        await db.execute(
          sql`UPDATE teams SET name = ${name} WHERE id = ${id}`
        );
      } else if (cleanSlug) {
        await db.execute(
          sql`UPDATE teams SET slug = ${cleanSlug} WHERE id = ${id}`
        );
      }

      return reply.send({ success: true, data: { name, slug: cleanSlug } });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });

  // DELETE /v1/teams/:id
  app.delete("/:id", { preHandler: [authenticate, requireTeamRole(["owner"])] }, async (req, reply) => {
    const user = req.user as { sub: string };
    const { id } = req.params as { id: string };

    try {
      const result = await db.execute(
        sql`DELETE FROM teams WHERE id = ${id} AND owner_id = ${user.sub} RETURNING id`
      );
      const len = (result as any).rows?.length || (Array.isArray(result) ? result.length : 0);
      if (!len) return reply.code(403).send({ success: false, error: "Not found or not owner" });
      return reply.send({ success: true });
    } catch (err: any) {
      console.error("[Teams]", err);
      return reply.code(500).send({ success: false, error: "Internal server error" });
    }
  });
}
