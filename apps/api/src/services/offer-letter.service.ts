import crypto from "crypto";
import fs from "fs";
import path from "path";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { db, offerLetters } from "@qwikmailer/db";
import { desc, eq, isNull, sql } from "drizzle-orm";

export type OfferLetterRecord = typeof offerLetters.$inferSelect;

export function generateVerifyToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

export function normalizeRefCode(raw: string): string {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, "-")
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatRefDisplay(refCode: string): string {
  const m = normalizeRefCode(refCode).match(/^([A-Z0-9]+)-(\d{4})-(OL-\d+)$/);
  if (m) return `${m[1]} / ${m[2]} / ${m[3]}`;
  return refCode;
}

export function buildVerifyUrl(verifyToken: string): string {
  return `https://septetlabs.in/verify/${encodeURIComponent(String(verifyToken || "").trim())}`;
}

export function sanitizePdfText(text: string): string {
  return String(text || "")
    .replace(/₹/g, "Rs.")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/•/g, "|")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizePdfText(text).replace(/\r\n/g, "\n");
  const paragraphs = clean.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawWrappedBlock(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  lineHeight: number,
  color = rgb(0.118, 0.161, 0.231)
): number {
  const lines = wrapText(text, font, fontSize, maxWidth);
  let cursor = y;
  for (const line of lines) {
    if (line === "") {
      cursor -= lineHeight * 0.6;
      continue;
    }
    page.drawText(line, { x, y: cursor, size: fontSize, font, color });
    cursor -= lineHeight;
  }
  return cursor;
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

/**
 * Generates an official 1-page A4 Septet Labs Offer Letter PDF with a scannable
 * HTTPS verification QR code pointing to https://septetlabs.in/verify/<refCode>.
 */
export async function generateOfferLetterPdf(offer: OfferLetterRecord): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 Portrait
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const navy = rgb(0.043, 0.075, 0.169); // #0b132b
  const royal = rgb(0.09, 0.357, 0.949); // #175bf2
  const slate900 = rgb(0.059, 0.09, 0.165);
  const slate700 = rgb(0.2, 0.255, 0.333);
  const slate500 = rgb(0.392, 0.455, 0.545);
  const borderCol = rgb(0.796, 0.835, 0.882);
  const stripBg = rgb(0.973, 0.98, 0.988);

  const marginX = 44;
  const contentWidth = width - marginX * 2;

  // Top Dual Accent Bar
  page.drawRectangle({ x: 0, y: height - 5.5, width: width * 0.42, height: 5.5, color: navy });
  page.drawRectangle({ x: width * 0.42, y: height - 5.5, width: width * 0.58, height: 5.5, color: royal });

  // Letterhead
  const lhTop = height - 28;
  const logoBytes = resolveLogoBytes();
  if (logoBytes) {
    const logoImg = await pdfDoc.embedPng(logoBytes);
    page.drawImage(logoImg, { x: marginX + 4, y: lhTop - 44, width: 42, height: 42 });
  }
  page.drawText("Septet Labs", {
    x: marginX + 5,
    y: lhTop - 55,
    size: 7.5,
    font: fontBold,
    color: navy,
  });

  // Vertical divider
  page.drawLine({
    start: { x: marginX + 60, y: lhTop - 56 },
    end: { x: marginX + 60, y: lhTop - 4 },
    thickness: 0.9,
    color: borderCol,
  });

  // Company Title Block
  page.drawText("Septet Labs", {
    x: marginX + 73,
    y: lhTop - 21,
    size: 20,
    font: fontBold,
    color: navy,
  });
  page.drawText("ARCHITECTING THE UNSEEN", {
    x: marginX + 73,
    y: lhTop - 34,
    size: 8.5,
    font: fontBold,
    color: royal,
  });
  page.drawText("Deep-Tech R&D & Startup Collective", {
    x: marginX + 73,
    y: lhTop - 46,
    size: 8.2,
    font: fontRegular,
    color: slate500,
  });

  // Right Metadata Block
  const rightMeta = [
    { val: "septetlabs.in", lbl: "WEB", y: lhTop - 16 },
    { val: "contact@septetlabs.in", lbl: "OFFICIAL MAIL", y: lhTop - 31 },
    { val: "Noida, India", lbl: "HQ / BASE", y: lhTop - 46 },
  ];
  for (const row of rightMeta) {
    const lblW = fontBold.widthOfTextAtSize(row.lbl, 7.6);
    const valW = fontRegular.widthOfTextAtSize(row.val, 8.3);
    page.drawText(row.lbl, { x: width - marginX - lblW, y: row.y, size: 7.6, font: fontBold, color: navy });
    page.drawText(row.val, { x: width - marginX - 72 - valW, y: row.y, size: 8.3, font: fontRegular, color: slate700 });
  }

  // Letterhead Bottom Rule
  const lhLineY = lhTop - 65;
  page.drawLine({
    start: { x: marginX, y: lhLineY },
    end: { x: width - marginX, y: lhLineY },
    thickness: 0.9,
    color: borderCol,
  });

  // Ref Strip Box
  const boxH = 38;
  const boxY = lhLineY - 12 - boxH;
  page.drawRectangle({
    x: marginX,
    y: boxY,
    width: contentWidth,
    height: boxH,
    color: stripBg,
    borderColor: borderCol,
    borderWidth: 0.9,
  });

  page.drawText("REF NO.", { x: marginX + 14, y: boxY + 24, size: 7, font: fontBold, color: slate500 });
  page.drawText(sanitizePdfText(offer.refDisplay), { x: marginX + 14, y: boxY + 10, size: 8.8, font: fontBold, color: slate900 });

  page.drawText("DEPARTMENT", { x: marginX + 165, y: boxY + 24, size: 7, font: fontBold, color: slate500 });
  page.drawText(sanitizePdfText(offer.department), { x: marginX + 165, y: boxY + 10, size: 8.8, font: fontBold, color: slate900 });

  const dateLblW = fontBold.widthOfTextAtSize("DATE", 7);
  const dateValText = sanitizePdfText(offer.offerDateShort);
  const dateValW = fontBold.widthOfTextAtSize(dateValText, 8.8);
  page.drawText("DATE", { x: width - marginX - 14 - dateLblW, y: boxY + 24, size: 7, font: fontBold, color: slate500 });
  page.drawText(dateValText, { x: width - marginX - 14 - dateValW, y: boxY + 10, size: 8.8, font: fontBold, color: slate900 });

  // Title: OFFER LETTER
  let y = boxY - 26;
  const titleText = "OFFER LETTER";
  const titleW = fontBold.widthOfTextAtSize(titleText, 16);
  page.drawText(titleText, { x: (width - titleW) / 2, y, size: 16, font: fontBold, color: navy });

  y -= 22;
  page.drawText(`Date: ${sanitizePdfText(offer.offerDate)}`, { x: marginX, y, size: 8.8, font: fontRegular, color: slate500 });

  y -= 18;
  page.drawText("To,", { x: marginX, y, size: 9.2, font: fontRegular, color: slate700 });
  y -= 13;
  page.drawText(sanitizePdfText(offer.candidateName), { x: marginX, y, size: 10.2, font: fontBold, color: navy });

  const metaParts = [offer.candidateLocation, offer.candidateEmail, offer.candidatePhone].filter(Boolean);
  if (metaParts.length > 0) {
    y -= 12;
    page.drawText(sanitizePdfText(metaParts.join("  |  ")), { x: marginX, y, size: 8.2, font: fontRegular, color: slate500 });
  }

  y -= 18;
  page.drawText(sanitizePdfText(`Subject: Offer of Internship - ${offer.position}`), {
    x: marginX,
    y,
    size: 9.4,
    font: fontBold,
    color: navy,
  });

  y -= 17;
  page.drawText(sanitizePdfText(`Dear ${offer.candidateName},`), { x: marginX, y, size: 9.2, font: fontRegular, color: slate700 });
  y -= 15;

  const intro =
    offer.introParagraph ||
    `Congratulations! You are selected for the position of ${offer.position} at Septet Labs. We are pleased to offer you this opportunity and welcome you to contribute to our ${offer.department} initiatives.`;
  y = drawWrappedBlock(page, intro, marginX, y, fontRegular, 9.1, contentWidth, 13, slate700);
  y -= 5;

  const exposure =
    offer.exposureParagraph ||
    `During your engagement, you will gain practical exposure to production engineering and R&D workflows, including model and system development, testing, evaluation, and technical documentation alongside our engineering team.`;
  y = drawWrappedBlock(page, exposure, marginX, y, fontRegular, 9.1, contentWidth, 13, slate700);
  y -= 5;

  const extraSchedule = [offer.schedule, offer.duration ? `Duration: ${offer.duration}` : null]
    .filter(Boolean)
    .join(", ");
  const stipendClause = offer.stipend
    ? ` Compensation/stipend terms: ${offer.stipend}.`
    : " Your joining date and any stipend or compensation terms will be confirmed in writing prior to commencement.";

  const arrangement =
    offer.arrangementParagraph ||
    `Your designation will be ${offer.position} in the ${offer.department} department under a ${offer.workMode} arrangement${extraSchedule ? ` (${extraSchedule})` : ""}.${stipendClause}`;
  y = drawWrappedBlock(page, arrangement, marginX, y, fontRegular, 9.1, contentWidth, 13, slate700);

  // Key Responsibilities
  const resps = Array.isArray(offer.responsibilities) && offer.responsibilities.length > 0
    ? offer.responsibilities
    : [
        "Support development, testing, and evaluation within assigned project workflows.",
        "Collaborate with engineering and research team members on deliverables.",
        "Document progress, observations, architecture notes, and technical findings clearly.",
      ];

  y -= 8;
  page.drawText("KEY RESPONSIBILITIES", { x: marginX, y, size: 9.1, font: fontBold, color: navy });
  y -= 13;

  for (const bullet of resps) {
    page.drawCircle({ x: marginX + 5, y: y + 3, size: 1.7, color: royal });
    y = drawWrappedBlock(page, bullet, marginX + 13, y, fontRegular, 8.9, contentWidth - 13, 12.5, slate700);
    y -= 2;
  }

  // Terms
  y -= 7;
  page.drawText("TERMS OF INTERNSHIP", { x: marginX, y, size: 9.1, font: fontBold, color: navy });
  y -= 13;

  const terms =
    offer.termsText ||
    "This internship is subject to Septet Labs policies, professional conduct expectations, confidentiality requirements, and applicable internal procedures. Specific internship duration, working hours, stipend (if any), and reporting arrangements will be confirmed in writing. Please sign the candidate acceptance section below and return a signed copy to Septet Labs to confirm your acceptance.";
  y = drawWrappedBlock(page, terms, marginX, y, fontRegular, 8.9, contentWidth, 12.5, slate700);

  y -= 5;
  page.drawText("We look forward to supporting your learning and welcoming your contribution to Septet Labs.", {
    x: marginX,
    y,
    size: 8.9,
    font: fontRegular,
    color: slate700,
  });

  y -= 15;
  page.drawText("Regards,", { x: marginX, y, size: 9, font: fontRegular, color: slate700 });
  y -= 12;
  page.drawText("For Septet Labs", { x: marginX, y, size: 9.2, font: fontBold, color: navy });

  // Bottom Section: Acceptance + QR Verification (keep anchored safely above footer)
  const footerLineY = 52;
  const sigBaseY = Math.min(y - 26, 152);

  page.drawText("CANDIDATE ACCEPTANCE", { x: marginX, y: sigBaseY, size: 9, font: fontBold, color: navy });
  page.drawText(sanitizePdfText(`I, ${offer.candidateName}, accept the offer and the terms stated in this letter.`), {
    x: marginX,
    y: sigBaseY - 14,
    size: 8.6,
    font: fontRegular,
    color: slate700,
  });

  const sigLabels = [
    { lbl: "Candidate Signature:", y: sigBaseY - 34, lineX: marginX + 94, lineEnd: marginX + 240 },
    { lbl: "Date:", y: sigBaseY - 51, lineX: marginX + 30, lineEnd: marginX + 165 },
    { lbl: "Place:", y: sigBaseY - 68, lineX: marginX + 32, lineEnd: marginX + 165 },
  ];
  for (const s of sigLabels) {
    page.drawText(s.lbl, { x: marginX, y: s.y, size: 8.5, font: fontBold, color: slate900 });
    page.drawLine({ start: { x: s.lineX, y: s.y - 1 }, end: { x: s.lineEnd, y: s.y - 1 }, thickness: 0.7, color: slate500 });
  }

  // Verification QR Code (strict clean HTTPS URL using unique random token -> no ref enumeration!)
  const verifyUrl = buildVerifyUrl(offer.verifyToken);
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#0b132b", light: "#ffffff" },
  });
  const qrImg = await pdfDoc.embedPng(qrBuffer);
  const qrSize = 68;
  const qrX = width - marginX - 90;
  const qrY = sigBaseY - 48;
  page.drawImage(qrImg, { x: qrX, y: qrY, width: qrSize, height: qrSize });

  const qrCenter = qrX + qrSize / 2;
  const scanTxt = "SCAN TO VERIFY";
  page.drawText(scanTxt, {
    x: qrCenter - fontRegular.widthOfTextAtSize(scanTxt, 6.2) / 2,
    y: qrY - 8,
    size: 6.2,
    font: fontRegular,
    color: slate500,
  });
  const authTxt = "AUTHORISED SIGNATORY";
  page.drawText(authTxt, {
    x: qrCenter - fontBold.widthOfTextAtSize(authTxt, 7.6) / 2,
    y: qrY - 19,
    size: 7.6,
    font: fontBold,
    color: navy,
  });
  const orgTxt = "Septet Labs";
  page.drawText(orgTxt, {
    x: qrCenter - fontBold.widthOfTextAtSize(orgTxt, 8.3) / 2,
    y: qrY - 29,
    size: 8.3,
    font: fontBold,
    color: slate900,
  });

  // Footer
  page.drawLine({ start: { x: marginX, y: footerLineY }, end: { x: width - marginX, y: footerLineY }, thickness: 0.8, color: borderCol });
  page.drawText("Septet Labs", { x: marginX, y: footerLineY - 14, size: 7.8, font: fontBold, color: slate900 });

  const f1 = "Official Communication & Record Stationery";
  const f2 = "Quiet progress, loud results.";
  page.drawText(f1, {
    x: width - marginX - fontRegular.widthOfTextAtSize(f1, 7.5),
    y: footerLineY - 13,
    size: 7.5,
    font: fontRegular,
    color: slate500,
  });
  page.drawText(f2, {
    x: width - marginX - fontItalic.widthOfTextAtSize(f2, 7.5),
    y: footerLineY - 23,
    size: 7.5,
    font: fontItalic,
    color: slate700,
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export function buildOfferEmailHtml(offer: OfferLetterRecord): string {
  const safeName = escapeHtml(offer.candidateName);
  const safePos = escapeHtml(offer.position);
  const safeDept = escapeHtml(offer.department);
  const safeMode = escapeHtml([offer.workMode, offer.schedule].filter(Boolean).join(" — "));
  const safeDur = escapeHtml(offer.duration || "2–3 Months");
  const safeDate = escapeHtml(offer.offerDate);
  const safeRef = escapeHtml(offer.refDisplay);
  const fileName = escapeHtml(`${offer.candidateName.trim().replace(/\s+/g, "_")}_SeptetLabs_OfferLetter_${offer.refCode}.pdf`);
  const verifyUrl = buildVerifyUrl(offer.verifyToken);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
  <title>Septet Labs — Offer Letter</title>
  <style>
    @media only screen and (max-width: 600px) {
      .outer-wrapper { padding: 20px 10px !important; }
      .main-table { width: 100% !important; max-width: 100% !important; }
      .main-card { padding: 24px 18px !important; border-radius: 12px !important; }
      .header-logo { width: 34px !important; height: 34px !important; }
      .header-title { font-size: 18px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <span style="display:none;font-size:1px;color:#f8fafc;max-height:0;max-width:0;opacity:0;overflow:hidden;">Congratulations ${safeName}! Offer Letter for ${safePos} from Septet Labs (Ref: ${safeRef}).</span>
  <table width="100%" class="outer-wrapper" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:36px 16px;width:100%;">
    <tr>
      <td align="center">
        <table width="560" class="main-table" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
          <tr>
            <td style="padding-bottom:24px;text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">
                    <img src="https://septetlabs.in/septet-logo.png" alt="Septet Labs" width="40" height="40" class="header-logo" style="display:block;border-radius:8px;border:1px solid #e2e8f0;" />
                  </td>
                  <td style="vertical-align:middle;text-align:left;">
                    <div class="header-title" style="font-size:20px;font-weight:800;color:#0f172a;letter-spacing:0.5px;line-height:1.2;">
                      SEPTET <span style="color:#175bf2;">LABS</span>
                    </div>
                    <div style="font-size:10px;font-weight:600;color:#64748b;letter-spacing:1.5px;text-transform:uppercase;">
                      Architecting the Unseen
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="main-card" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:32px;box-shadow:0 4px 12px -2px rgba(0,0,0,0.05);">
              <h2 style="font-size:18px;font-weight:700;color:#0f172a;margin:0 0 16px 0;">Dear ${safeName},</h2>

              <p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 14px 0;">
                Greetings from <strong>Septet Labs</strong>!
              </p>

              <p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 14px 0;">
                We are pleased to inform you that you have been selected for the position of <strong>${safePos}</strong> in the <strong>${safeDept}</strong> department at Septet Labs.
              </p>

              <p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 14px 0;">
                Please find your official offer letter attached to this email. Kindly review the document, sign the <strong>Candidate Acceptance</strong> section, and reply to this email with the signed copy as confirmation of your acceptance.
              </p>

              <div style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 18px;margin:18px 0;">
                <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;width:36%;">Position</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safePos}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Department</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeDept}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Work Mode</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeMode}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Duration</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeDur}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Date of Offer</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeDate}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Ref Number</td>
                    <td style="padding:4px 0;font-size:13px;color:#175bf2;font-family:monospace;font-weight:600;">${safeRef}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Verification</td>
                    <td style="padding:4px 0;font-size:12px;"><a href="${verifyUrl}" style="color:#175bf2;text-decoration:underline;">${verifyUrl}</a></td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;">Attachment</td>
                    <td style="padding:4px 0;font-size:12px;color:#15803d;font-family:monospace;">${fileName}</td>
                  </tr>
                </table>
              </div>

              <div style="border-top:1px solid #e2e8f0;padding-top:18px;margin-top:18px;">
                <p style="color:#475569;font-size:13px;line-height:1.6;margin:0;">
                  Best Regards,<br/>
                  <strong style="color:#0f172a;">HR &amp; Recruitment Team</strong><br/>
                  <strong style="color:#175bf2;">Septet Labs</strong><br/>
                  <span style="font-size:12px;color:#64748b;display:inline-block;margin-top:4px;">
                    Website: <a href="https://septetlabs.in" style="color:#175bf2;text-decoration:none;">https://septetlabs.in</a><br/>
                    Email: <a href="mailto:contact@septetlabs.in" style="color:#175bf2;text-decoration:none;">contact@septetlabs.in</a><br/>
                    Location: Noida, India
                  </span>
                </p>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 16px;text-align:center;">
              <p style="color:#64748b;font-size:12px;margin:0 0 8px 0;line-height:1.6;">
                <a href="https://septetlabs.in" style="color:#175bf2;text-decoration:none;margin:0 8px;font-weight:500;">septetlabs.in</a> &bull;
                <a href="mailto:contact@septetlabs.in" style="color:#175bf2;text-decoration:none;margin:0 8px;font-weight:500;">contact@septetlabs.in</a> &bull;
                <a href="https://www.linkedin.com/company/septetlabs" style="color:#175bf2;text-decoration:none;margin:0 8px;font-weight:500;">LinkedIn</a>
              </p>
              <p style="color:#94a3b8;font-size:11px;margin:0;line-height:1.5;">
                &copy; 2026 Septet Labs. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildOfferEmailText(offer: OfferLetterRecord): string {
  return `Dear ${offer.candidateName},

Greetings from Septet Labs!

We are pleased to inform you that you have been selected for the position of ${offer.position} in the ${offer.department} department at Septet Labs.

Offer Summary:
- Position: ${offer.position}
- Department: ${offer.department}
- Work Mode: ${[offer.workMode, offer.schedule].filter(Boolean).join(" - ")}
- Duration: ${offer.duration || "2-3 Months"}
- Date of Offer: ${offer.offerDate}
- Ref Number: ${offer.refDisplay}
- Verification URL: ${buildVerifyUrl(offer.verifyToken)}

Please find your official offer letter attached to this email. Kindly review the document, sign the Candidate Acceptance section, and reply to this email with the signed copy to confirm your acceptance.

Best Regards,
HR & Recruitment Team
Septet Labs
https://septetlabs.in | contact@septetlabs.in | Noida, India`;
}

export async function getNextSequentialRef(): Promise<{ refCode: string; refDisplay: string }> {
  const existing = await db.select({ refCode: offerLetters.refCode }).from(offerLetters).orderBy(desc(offerLetters.createdAt));
  let maxNum = 44; // Historical baseline before OL-045
  for (const row of existing) {
    const m = row.refCode.match(/OL-(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const nextStr = String(maxNum + 1).padStart(3, "0");
  return {
    refCode: `SL-2026-OL-${nextStr}`,
    refDisplay: `SL / 2026 / OL-${nextStr}`,
  };
}

export async function ensureOfferLettersTableAndSeed(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS offer_letters (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      verify_token varchar(64),
      ref_code varchar(64) NOT NULL UNIQUE,
      ref_display varchar(64) NOT NULL,
      candidate_name varchar(255) NOT NULL,
      candidate_email varchar(255) NOT NULL,
      candidate_phone varchar(64),
      candidate_location varchar(255),
      position varchar(255) NOT NULL,
      department varchar(255) NOT NULL,
      work_mode varchar(120) NOT NULL DEFAULT 'Part-Time & Remote',
      schedule varchar(255),
      duration varchar(120),
      stipend varchar(255),
      offer_date varchar(64) NOT NULL,
      offer_date_short varchar(32) NOT NULL,
      effective_date varchar(64),
      intro_paragraph text,
      exposure_paragraph text,
      arrangement_paragraph text,
      responsibilities jsonb NOT NULL DEFAULT '[]'::jsonb,
      terms_text text,
      status varchar(32) NOT NULL DEFAULT 'draft',
      sent_at timestamp,
      sent_by varchar(255),
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
    ALTER TABLE offer_letters ADD COLUMN IF NOT EXISTS verify_token varchar(64);
    CREATE INDEX IF NOT EXISTS offer_letters_ref_code_idx ON offer_letters (ref_code);
    CREATE INDEX IF NOT EXISTS offer_letters_email_idx ON offer_letters (candidate_email);
  `);

  const missingTokens = await db.select({ id: offerLetters.id }).from(offerLetters).where(isNull(offerLetters.verifyToken));
  for (const row of missingTokens) {
    await db
      .update(offerLetters)
      .set({ verifyToken: generateVerifyToken() })
      .where(eq(offerLetters.id, row.id));
  }

  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS offer_letters_verify_token_unique ON offer_letters (verify_token);
    ALTER TABLE offer_letters ALTER COLUMN verify_token SET NOT NULL;
  `);

  const seeds = [
    {
      verifyToken: generateVerifyToken(),
      refCode: "SL-2026-OL-042",
      refDisplay: "SL / 2026 / OL-042",
      candidateName: "Mannat Shree",
      candidateEmail: "s34.mannat@gmail.com",
      candidatePhone: "+91 89871 86498",
      candidateLocation: "Greater Noida, India",
      position: "AI/ML Intern",
      department: "AI/ML Research & Development",
      workMode: "Part-Time & Remote",
      schedule: "Flexible",
      duration: "2-3 Months",
      offerDate: "21 November 2026",
      offerDateShort: "21 / 11 / 2026",
      responsibilities: [
        "Assist in preparing, cleaning, and analysing datasets for AI/ML tasks.",
        "Support development, testing, and evaluation of machine-learning models.",
        "Document experiments, results, observations, and technical findings.",
        "Collaborate with team members and follow project timelines and guidance.",
      ],
      status: "sent",
      sentAt: new Date("2026-11-21T04:12:34Z"),
      sentBy: "hello@septetlabs.in",
    },
    {
      verifyToken: generateVerifyToken(),
      refCode: "SL-2026-OL-043",
      refDisplay: "SL / 2026 / OL-043",
      candidateName: "Himanshu Mishra",
      candidateEmail: "himanshu040907@gmail.com",
      position: "AI/ML Intern",
      department: "AI/ML Research & Development",
      workMode: "Part-Time & Remote",
      duration: "2-3 Months",
      offerDate: "21 November 2026",
      offerDateShort: "21 / 11 / 2026",
      responsibilities: [
        "Assist in preparing, cleaning, and analysing datasets for AI/ML tasks.",
        "Support development, testing, and evaluation of machine-learning models.",
        "Document experiments, results, observations, and technical findings.",
        "Collaborate with team members and follow project timelines and guidance.",
      ],
      status: "sent",
      sentAt: new Date("2026-11-21T04:15:52Z"),
      sentBy: "hello@septetlabs.in",
    },
    {
      verifyToken: generateVerifyToken(),
      refCode: "SL-2026-OL-044",
      refDisplay: "SL / 2026 / OL-044",
      candidateName: "Jeet Das",
      candidateEmail: "ad4794017@gmail.com",
      position: "Freelance Video Editor",
      department: "Creative & Media",
      workMode: "Freelance & Remote",
      stipend: "Rs. 4,500 per month (or per agreed cycle)",
      offerDate: "1 December 2026",
      offerDateShort: "01 / 12 / 2026",
      effectiveDate: "2 December 2026",
      responsibilities: [
        "Edit and assemble video footage according to the approved brief and creative direction.",
        "Add suitable transitions, text, captions, graphics, music, and sound design as required.",
        "Apply basic colour correction, audio balancing, and final quality checks before delivery.",
        "Submit final files in the agreed formats and incorporate mutually agreed revisions.",
      ],
      status: "sent",
      sentAt: new Date("2026-12-01T16:23:14Z"),
      sentBy: "hello@septetlabs.in",
    },
    {
      verifyToken: generateVerifyToken(),
      refCode: "SL-2026-OL-045",
      refDisplay: "SL / 2026 / OL-045",
      candidateName: "R Sreedhana",
      candidateEmail: "rsreedhana05@gmail.com",
      candidatePhone: "+91 82818 25420",
      candidateLocation: "Bangalore, India",
      position: "AI/ML Intern",
      department: "AI/ML Research & Development",
      workMode: "Part-Time & Remote",
      schedule: "15-20 hours/week (Exam-Flexible)",
      duration: "2-3 Months",
      offerDate: "4 December 2026",
      offerDateShort: "04 / 12 / 2026",
      introParagraph:
        "Congratulations! Following your recent interview and review of your applied AI/ML work, you are selected for the position of AI/ML Intern at Septet Labs. We are pleased to offer you this internship and welcome you to contribute to our Artificial Intelligence and Machine Learning research and development initiatives.",
      exposureParagraph:
        "During your internship, you will gain practical exposure to production AI/ML workflows, including LLM integration and RAG pipelines, NLP/OCR data extraction, backend API development (Python / FastAPI), model testing and evaluation, containerised prototyping, and technical documentation with our research and engineering teams.",
      responsibilities: [
        "Assist in preparing, cleaning, and structuring datasets for NLP, OCR, and AI/ML model workflows.",
        "Support development, prompting, evaluation, and iteration of LLM/RAG pipelines and ML models.",
        "Collaborate on Python/FastAPI backend integrations and Dockerised proof-of-concept deployments.",
        "Document experiments, evaluation metrics, architecture notes, and technical findings clearly.",
        "Coordinate actively with team members and follow assigned sprint milestones and engineering guidance.",
      ],
      status: "draft",
    },
  ];

  for (const seed of seeds) {
    await db
      .insert(offerLetters)
      .values(seed)
      .onConflictDoNothing({ target: offerLetters.refCode });
  }
}
