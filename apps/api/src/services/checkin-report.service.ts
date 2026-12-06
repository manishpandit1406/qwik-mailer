import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { asc, eq } from "drizzle-orm";
import { db, formSubmissions } from "@qwikmailer/db";

export const CHECKIN_FORM_ID = "ca8c554b-aeaa-45dd-a618-8377f256b137";
export const DEFAULT_CHECKIN_REPORT_EMAIL = "manish@septetlabs.in";

export interface CheckinCandidateRow {
  submissionId: string;
  slotNumber: number | null;
  allottedSlot: string;
  interviewDate: string;
  meetLink: string;
  candidateName: string;
  email: string;
  verifiedGoogleEmail: string;
  phone: string;
  role: string;
  linkedinFollowed: string;
  submittedAtIst: string;
  rawData: Record<string, any>;
}

export interface CheckinReportArtifacts {
  formId: string;
  formName: string;
  closedAtIst: string;
  rows: CheckinCandidateRow[];
  excelBuffer: Buffer;
  excelFilename: string;
  pdfBuffer: Buffer;
  pdfFilename: string;
}

export function isCheckinForm(form: {
  id: string;
  name?: string | null;
  settings?: Record<string, any> | null;
}): boolean {
  if (form.id === CHECKIN_FORM_ID) return true;
  const settings = (form.settings || {}) as Record<string, any>;
  if (settings?.sequentialInterviewSchedule?.enabled) return true;
  const lowerName = String(form.name || "").toLowerCase();
  return lowerName.includes("check-in") || lowerName.includes("checkin");
}

function sanitizePdfText(text: string): string {
  return String(text || "")
    .replace(/₹/g, "Rs.")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/•/g, "|")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizePdfText(text).replace(/\r\n/g, "\n").trim();
  if (!clean) return [""];

  const lines: string[] = [];
  for (const para of clean.split("\n")) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
          current = word;
        } else {
          // Break very long tokens (e.g. long email addresses) cleanly
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [""];
}

function resolveLogoBytes(): Buffer | null {
  const candidates = [
    path.resolve(__dirname, "..", "..", "assets", "septet-logo.png"),
    path.resolve(__dirname, "..", "..", "..", "web", "public", "septet-logo.png"),
    path.resolve(process.cwd(), "assets", "septet-logo.png"),
    path.resolve(process.cwd(), "apps", "web", "public", "septet-logo.png"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return fs.readFileSync(p);
    }
  }
  return null;
}

function formatIstTimestamp(date: Date): string {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }) + " IST";
}

function stringifyVal(val: any): string {
  if (val === undefined || val === null) return "";
  if (Array.isArray(val)) return val.map((v) => String(v ?? "").trim()).filter(Boolean).join(", ");
  if (typeof val === "object") return JSON.stringify(val);
  return String(val).trim();
}

function pickField(
  data: Record<string, any>,
  exactKeys: string[],
  predicate?: (lowerKey: string) => boolean
): string {
  for (const k of exactKeys) {
    if (data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== "") {
      return stringifyVal(data[k]);
    }
  }
  const lowerMap = new Map<string, any>();
  for (const [k, v] of Object.entries(data)) {
    lowerMap.set(k.toLowerCase().trim(), v);
  }
  for (const k of exactKeys) {
    const val = lowerMap.get(k.toLowerCase().trim());
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return stringifyVal(val);
    }
  }
  if (predicate) {
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined && v !== null && String(v).trim() !== "" && predicate(k.toLowerCase())) {
        return stringifyVal(v);
      }
    }
  }
  return "";
}

function normalizeSubmissionRow(
  sub: { id: string; data: any; createdAt: Date | string },
  schema: any[]
): CheckinCandidateRow {
  const data = (sub.data && typeof sub.data === "object" ? sub.data : {}) as Record<string, any>;

  const rawSlotNum = data["Slot Number"];
  const parsedSlotNum =
    rawSlotNum !== undefined && rawSlotNum !== null && String(rawSlotNum).trim() !== "" && !Number.isNaN(Number(rawSlotNum))
      ? Number(rawSlotNum)
      : null;

  const firstName = pickField(data, ["First Name", "first_name", "firstName"]);
  const lastName = pickField(data, ["Last Name", "last_name", "lastName"]);
  const combinedFirstLast = [firstName, lastName].filter(Boolean).join(" ").trim();

  const candidateName =
    pickField(
      data,
      ["Full Name", "Candidate Name", "Name", "full_name", "name"],
      (lk) => lk.includes("name") && !lk.includes("last") && !lk.includes("user") && !lk.includes("form")
    ) ||
    combinedFirstLast ||
    "Candidate";

  const verifiedGoogleEmail = pickField(data, ["Verified Google Email"]);
  const registeredEmail = pickField(
    data,
    ["Registered Email Address", "Email Address", "Email", "email", "email_address"],
    (lk) => lk.includes("email") && lk !== "verified google email"
  );
  const email = registeredEmail || verifiedGoogleEmail;

  const phone = pickField(
    data,
    ["Phone Number", "Mobile Number", "Phone", "Mobile", "Contact Number", "phone", "mobile"],
    (lk) => lk.includes("phone") || lk.includes("mobile") || lk.includes("whatsapp") || lk.includes("contact")
  );

  const role = pickField(
    data,
    ["Role Applying For", "Role", "Position", "role", "position"],
    (lk) => lk.includes("role") || lk.includes("position") || lk.includes("track")
  );

  const linkedinFollowed = pickField(
    data,
    ["Have you followed Septet Labs on LinkedIn?", "LinkedIn Follow", "linkedin_follow"],
    (lk) => lk.includes("linkedin")
  );

  const allottedSlot = pickField(data, ["Allotted Time Slot", "Time Slot", "Slot"]);
  const interviewDate = pickField(data, ["Interview Date", "Date"]);
  const meetLink = pickField(data, ["Interview Meet Link", "Meet Link"]);

  // Also ensure schema-labeled keys resolve if not caught above
  if (Array.isArray(schema)) {
    for (const f of schema) {
      const lbl = String(f?.label || "");
      const nm = String(f?.name || "");
      if (!lbl || !nm) continue;
      if (data[lbl] === undefined && data[nm] !== undefined) {
        data[lbl] = data[nm];
      }
    }
  }

  const submittedDate = sub.createdAt ? new Date(sub.createdAt) : new Date();

  return {
    submissionId: sub.id,
    slotNumber: parsedSlotNum,
    allottedSlot,
    interviewDate,
    meetLink,
    candidateName,
    email,
    verifiedGoogleEmail,
    phone,
    role,
    linkedinFollowed,
    submittedAtIst: formatIstTimestamp(submittedDate),
    rawData: data,
  };
}

const KNOWN_META_KEYS = new Set([
  "Slot Number",
  "Allotted Time Slot",
  "Interview Date",
  "Interview Meet Link",
  "Full Name",
  "Candidate Name",
  "Name",
  "full_name",
  "name",
  "First Name",
  "first_name",
  "firstName",
  "Last Name",
  "last_name",
  "lastName",
  "Registered Email Address",
  "Email Address",
  "Email",
  "email",
  "email_address",
  "Verified Google Email",
  "Phone Number",
  "Phone / WhatsApp Number",
  "WhatsApp / Phone Number",
  "Mobile Number",
  "Phone",
  "Mobile",
  "Contact Number",
  "phone",
  "mobile",
  "Role Applying For",
  "Role",
  "Position",
  "role",
  "position",
  "Have you followed Septet Labs on LinkedIn?",
  "LinkedIn Follow",
  "linkedin_follow",
]);

function buildExcelBuffer(
  formId: string,
  formName: string,
  closedAtIst: string,
  rows: CheckinCandidateRow[]
): Buffer {
  const extraKeys: string[] = [];
  const extraSet = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r.rawData || {})) {
      if (!KNOWN_META_KEYS.has(k) && !extraSet.has(k)) {
        extraSet.add(k);
        extraKeys.push(k);
      }
    }
  }

  const headers = [
    "Slot #",
    "Allotted Time Slot",
    "Interview Date",
    "Candidate Name",
    "Email",
    "Verified Google Email",
    "Phone",
    "Role",
    "LinkedIn Followed",
    "Meet Link",
    "Checked In At (IST)",
    ...extraKeys,
  ];

  const aoa: any[][] = [headers];
  for (const r of rows) {
    aoa.push([
      r.slotNumber ?? "",
      r.allottedSlot,
      r.interviewDate,
      r.candidateName,
      r.email,
      r.verifiedGoogleEmail,
      r.phone,
      r.role,
      r.linkedinFollowed,
      r.meetLink,
      r.submittedAtIst,
      ...extraKeys.map((k) => stringifyVal(r.rawData?.[k])),
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headers.map((h, idx) => {
    let maxLen = h.length + 2;
    for (let r = 1; r < aoa.length; r++) {
      const cellStr = String(aoa[r][idx] ?? "");
      if (cellStr.length + 2 > maxLen) maxLen = cellStr.length + 2;
    }
    return { wch: Math.min(48, Math.max(10, maxLen)) };
  });

  const summaryRows = [
    ["Form Name", formName],
    ["Form ID", formId],
    ["Status", "Inactive (Closed)"],
    ["Closed At (IST)", closedAtIst],
    ["Total Candidates Checked In", rows.length],
    ["Interview Date", rows.find((r) => r.interviewDate)?.interviewDate || "—"],
    ["Meet Link", rows.find((r) => r.meetLink)?.meetLink || "—"],
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet([["Field", "Value"], ...summaryRows]);
  summaryWs["!cols"] = [{ wch: 28 }, { wch: 52 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Check-In Slots");
  XLSX.utils.book_append_sheet(wb, summaryWs, "Summary");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

async function buildPdfBuffer(
  formName: string,
  closedAtIst: string,
  rows: CheckinCandidateRow[]
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Landscape A4: 841.89 x 595.28
  const PAGE_W = 841.89;
  const PAGE_H = 595.28;
  const MARGIN = 36;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  const colNavy = rgb(0.059, 0.09, 0.165);     // #0f172a
  const colBlue = rgb(0.09, 0.357, 0.949);     // #175bf2
  const colText = rgb(0.118, 0.161, 0.231);    // #1e293b
  const colMuted = rgb(0.392, 0.455, 0.545);   // #64748b
  const colBorder = rgb(0.886, 0.91, 0.941);   // #e2e8f0
  const colAltRow = rgb(0.973, 0.98, 0.988);   // #f8fafc
  const colWhite = rgb(1, 1, 1);

  const logoBytes = resolveLogoBytes();
  let logoImg: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
  if (logoBytes) {
    try {
      logoImg = await pdfDoc.embedPng(logoBytes);
    } catch {
      logoImg = null;
    }
  }

  const columns = [
    { label: "Slot", width: 38, get: (r: CheckinCandidateRow) => (r.slotNumber ? `#${r.slotNumber}` : "-") },
    { label: "Allotted Time Slot", width: 132, get: (r: CheckinCandidateRow) => r.allottedSlot || "-" },
    { label: "Candidate Name", width: 128, get: (r: CheckinCandidateRow) => r.candidateName || "-" },
    {
      label: "Email",
      width: 170,
      get: (r: CheckinCandidateRow) => {
        if (
          r.verifiedGoogleEmail &&
          r.email &&
          r.verifiedGoogleEmail.toLowerCase() !== r.email.toLowerCase()
        ) {
          return `${r.email}\n(Google: ${r.verifiedGoogleEmail})`;
        }
        return r.email || r.verifiedGoogleEmail || "-";
      },
    },
    { label: "Phone", width: 88, get: (r: CheckinCandidateRow) => r.phone || "-" },
    { label: "Role", width: 112, get: (r: CheckinCandidateRow) => r.role || "-" },
    { label: "Checked In (IST)", width: 101.89, get: (r: CheckinCandidateRow) => r.submittedAtIst || "-" },
  ];

  const HEADER_BAR_H = 22;
  const CELL_PAD_X = 5;
  const CELL_PAD_Y = 6;
  const FONT_SIZE = 8.2;
  const LINE_H = 11;
  const FOOTER_Y = 24;
  const MIN_Y = 42;

  const pages: PDFPage[] = [];

  const drawTopHeader = (page: PDFPage, isFirstPage: boolean): number => {
    let y = PAGE_H - MARGIN;

    if (isFirstPage) {
      if (logoImg) {
        page.drawImage(logoImg, { x: MARGIN, y: y - 28, width: 28, height: 28 });
      }
      const titleX = logoImg ? MARGIN + 36 : MARGIN;
      page.drawText(sanitizePdfText("Septet Labs - Interview Check-In & Slot Report"), {
        x: titleX,
        y: y - 12,
        size: 14,
        font: fontBold,
        color: colNavy,
      });
      page.drawText(
        sanitizePdfText(`Form: ${formName}  |  Closed: ${closedAtIst}  |  Total Checked In: ${rows.length}`),
        {
          x: titleX,
          y: y - 26,
          size: 8.8,
          font: fontRegular,
          color: colMuted,
        }
      );

      const interviewDate = rows.find((r) => r.interviewDate)?.interviewDate;
      const meetLink = rows.find((r) => r.meetLink)?.meetLink;
      if (interviewDate || meetLink) {
        const metaLine = [
          interviewDate ? `Interview Date: ${interviewDate}` : "",
          meetLink ? `Meet: ${meetLink}` : "",
        ]
          .filter(Boolean)
          .join("   |   ");
        page.drawText(sanitizePdfText(metaLine), {
          x: MARGIN,
          y: y - 44,
          size: 8.5,
          font: fontBold,
          color: colBlue,
        });
        y -= 56;
      } else {
        y -= 40;
      }
    } else {
      page.drawText(sanitizePdfText(`Septet Labs - ${formName} (Continued)`), {
        x: MARGIN,
        y: y - 12,
        size: 10.5,
        font: fontBold,
        color: colNavy,
      });
      y -= 24;
    }

    // Table header bar
    page.drawRectangle({
      x: MARGIN,
      y: y - HEADER_BAR_H,
      width: CONTENT_W,
      height: HEADER_BAR_H,
      color: colNavy,
    });

    let cx = MARGIN;
    for (const col of columns) {
      page.drawText(sanitizePdfText(col.label), {
        x: cx + CELL_PAD_X,
        y: y - 14.5,
        size: 8.2,
        font: fontBold,
        color: colWhite,
      });
      cx += col.width;
    }

    return y - HEADER_BAR_H;
  };

  let currentPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
  pages.push(currentPage);
  let cursorY = drawTopHeader(currentPage, true);

  if (rows.length === 0) {
    currentPage.drawRectangle({
      x: MARGIN,
      y: cursorY - 34,
      width: CONTENT_W,
      height: 34,
      color: colAltRow,
      borderColor: colBorder,
      borderWidth: 0.6,
    });
    currentPage.drawText("No candidates checked in before the form was marked inactive.", {
      x: MARGIN + 10,
      y: cursorY - 21,
      size: 9.5,
      font: fontRegular,
      color: colMuted,
    });
  } else {
    rows.forEach((row, idx) => {
      const wrappedCols = columns.map((col) =>
        wrapText(col.get(row), col.label === "Slot" ? fontBold : fontRegular, FONT_SIZE, col.width - CELL_PAD_X * 2)
      );
      const maxLines = Math.max(1, ...wrappedCols.map((lines) => lines.length));
      const rowH = maxLines * LINE_H + CELL_PAD_Y * 2;

      if (cursorY - rowH < MIN_Y) {
        currentPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
        pages.push(currentPage);
        cursorY = drawTopHeader(currentPage, false);
      }

      if (idx % 2 === 1) {
        currentPage.drawRectangle({
          x: MARGIN,
          y: cursorY - rowH,
          width: CONTENT_W,
          height: rowH,
          color: colAltRow,
        });
      }

      // Bottom row border
      currentPage.drawLine({
        start: { x: MARGIN, y: cursorY - rowH },
        end: { x: MARGIN + CONTENT_W, y: cursorY - rowH },
        thickness: 0.5,
        color: colBorder,
      });

      let cx = MARGIN;
      columns.forEach((col, cIdx) => {
        const lines = wrappedCols[cIdx];
        const useBold = col.label === "Slot" || col.label === "Allotted Time Slot";
        lines.forEach((line, lIdx) => {
          currentPage.drawText(line, {
            x: cx + CELL_PAD_X,
            y: cursorY - CELL_PAD_Y - FONT_SIZE - lIdx * LINE_H,
            size: FONT_SIZE,
            font: useBold ? fontBold : fontRegular,
            color: col.label === "Slot" ? colBlue : colText,
          });
        });
        cx += col.width;
      });

      cursorY -= rowH;
    });
  }

  // Page numbers footer
  pages.forEach((p, idx) => {
    p.drawText(
      sanitizePdfText(`Generated automatically on form close  |  Septet Labs  |  Page ${idx + 1} of ${pages.length}`),
      {
        x: MARGIN,
        y: FOOTER_Y,
        size: 7.5,
        font: fontRegular,
        color: colMuted,
      }
    );
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export async function buildCheckinReportArtifacts(form: {
  id: string;
  name: string;
  schema?: any;
}): Promise<CheckinReportArtifacts> {
  const rawSubs = await db.query.formSubmissions.findMany({
    where: eq(formSubmissions.formId, form.id),
    orderBy: [asc(formSubmissions.createdAt)],
  });

  const schema = Array.isArray(form.schema) ? form.schema : [];
  const rows = rawSubs.map((sub) => normalizeSubmissionRow(sub, schema));

  rows.sort((a, b) => {
    const sa = a.slotNumber ?? Number.MAX_SAFE_INTEGER;
    const sb = b.slotNumber ?? Number.MAX_SAFE_INTEGER;
    if (sa !== sb) return sa - sb;
    return a.submittedAtIst.localeCompare(b.submittedAtIst);
  });

  const now = new Date();
  const closedAtIst = formatIstTimestamp(now);
  const dateStamp = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
  const safeBase =
    (form.name || "CheckIn_Slots")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 48) || "CheckIn_Slots";

  const excelFilename = `${safeBase}_${dateStamp}.xlsx`;
  const pdfFilename = `${safeBase}_${dateStamp}.pdf`;

  const excelBuffer = buildExcelBuffer(form.id, form.name, closedAtIst, rows);
  const pdfBuffer = await buildPdfBuffer(form.name, closedAtIst, rows);

  return {
    formId: form.id,
    formName: form.name,
    closedAtIst,
    rows,
    excelBuffer,
    excelFilename,
    pdfBuffer,
    pdfFilename,
  };
}
