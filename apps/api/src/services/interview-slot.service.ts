import { sql } from "drizzle-orm";

export interface SequentialInterviewConfig {
  enabled: boolean;
  startHourIst?: number;
  startMinuteIst?: number;
  intervalMinutes?: number;
  dateLabel?: string;
  meetLink?: string;
  fromEmail?: string;
  fromName?: string;
  replyTo?: string;
  bcc?: string;
}

export interface SubmissionSlotMeta {
  slotNumber: number;
  allottedSlot: string;
  interviewDate: string;
  meetLink: string;
  registeredEmail?: string;
}

export function formatIstTime12h(totalMinutes: number): string {
  const minsMod = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(minsMod / 60);
  const m = minsMod % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export function formatIstSlotLabel(slotNumber: number, cfg: SequentialInterviewConfig): string {
  const startHour = Number(cfg.startHourIst ?? 14);
  const startMinute = Number(cfg.startMinuteIst ?? 0);
  const interval = Math.max(1, Number(cfg.intervalMinutes ?? 10));
  const startTotal = startHour * 60 + startMinute + (slotNumber - 1) * interval;
  const endTotal = startTotal + interval;
  return `${formatIstTime12h(startTotal)} – ${formatIstTime12h(endTotal)} (IST)`;
}

export async function findDuplicateSubmissionRow(
  executor: { execute: (query: any) => Promise<any> },
  formId: string,
  candidateEmails: string[]
): Promise<Record<string, any> | null> {
  const cleaned = Array.from(
    new Set(
      candidateEmails
        .map((e) => String(e || "").trim().toLowerCase())
        .filter((e) => e.includes("@"))
    )
  );
  if (cleaned.length === 0) return null;

  for (const em of cleaned) {
    const res = await executor.execute(sql`
      SELECT id, data
      FROM form_submissions
      WHERE form_id = ${formId}
        AND (
          LOWER(COALESCE(data->>'Verified Google Email', '')) = ${em}
          OR LOWER(COALESCE(data->>'Registered Email Address', '')) = ${em}
          OR LOWER(COALESCE(data->>'Email Address', '')) = ${em}
          OR LOWER(COALESCE(data->>'email', '')) = ${em}
          OR LOWER(COALESCE(data->>'Email', '')) = ${em}
        )
      ORDER BY created_at ASC
      LIMIT 1
    `);
    const rows = Array.isArray(res) ? res : res?.rows || [];
    if (rows.length > 0) {
      return rows[0];
    }
  }
  return null;
}

export function extractSubmissionMeta(data: Record<string, any> | null | undefined, registeredEmail?: string): SubmissionSlotMeta | null {
  if (!data || !data["Allotted Time Slot"]) return null;
  return {
    slotNumber: Number(data["Slot Number"] || 1),
    allottedSlot: String(data["Allotted Time Slot"]),
    interviewDate: String(data["Interview Date"] || ""),
    meetLink: String(data["Interview Meet Link"] || ""),
    registeredEmail:
      registeredEmail ||
      (data["Registered Email Address"] ? String(data["Registered Email Address"]) : undefined) ||
      (data["Verified Google Email"] ? String(data["Verified Google Email"]) : undefined),
  };
}

/**
 * Computes and reserves the next sequential 10-minute slot inside a row-locked
 * PostgreSQL transaction (`SELECT ... FOR UPDATE` on `forms`), preventing duplicate
 * slot assignment even when multiple candidates submit concurrently.
 */
export async function reserveSequentialSlotInTx(
  tx: { execute: (query: any) => Promise<any> },
  formId: string,
  cfg: SequentialInterviewConfig
): Promise<{ slotNumber: number; allottedSlot: string; interviewDate: string; meetLink: string }> {
  await tx.execute(sql`SELECT id FROM forms WHERE id = ${formId} FOR UPDATE`);

  const countRes = await tx.execute(sql`
    SELECT
      COUNT(*)::int AS total_count,
      COALESCE(
        MAX(CASE WHEN (data->>'Slot Number') ~ '^[0-9]+$' THEN (data->>'Slot Number')::int ELSE 0 END),
        0
      )::int AS max_slot
    FROM form_submissions
    WHERE form_id = ${formId}
  `);

  const rows = Array.isArray(countRes) ? countRes : countRes?.rows || [];
  const row = rows[0] || { total_count: 0, max_slot: 0 };
  const slotNumber = Math.max(Number(row.total_count || 0), Number(row.max_slot || 0)) + 1;

  return {
    slotNumber,
    allottedSlot: formatIstSlotLabel(slotNumber, cfg),
    interviewDate: cfg.dateLabel || "Today, Sunday, 6th December 2026",
    meetLink: cfg.meetLink || "https://meet.google.com/sjb-mpec-ave",
  };
}
