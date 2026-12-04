import crypto from "crypto";
import fs from "fs";
import path from "path";
import { PDFDocument, rgb, StandardFonts, degrees, type PDFFont } from "pdf-lib";
import QRCode from "qrcode";
import { db, internshipCertificates } from "@qwikmailer/db";
import { desc, sql } from "drizzle-orm";

export type InternshipCertificateRecord = typeof internshipCertificates.$inferSelect;

export function generateCertVerifyToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

export function normalizeCertCode(raw: string): string {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s*\/\s*/g, "-")
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildCertVerifyUrl(verifyToken: string): string {
  return `https://septetlabs.in/verify/cert/${encodeURIComponent(String(verifyToken || "").trim())}`;
}

function sanitizePdfText(text: string): string {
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
  const lines: string[] = [];
  for (const para of clean.split("\n")) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function resolveLogoBytes(): Buffer | null {
  const candidates = [
    path.resolve(__dirname, "..", "..", "assets", "septet-logo.png"),
    path.resolve(__dirname, "..", "..", "..", "web", "public", "septet-logo.png"),
    path.resolve(process.cwd(), "assets", "septet-logo.png"),
    path.resolve(process.cwd(), "apps", "web", "public", "septet-logo.png"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return fs.readFileSync(p);
  }
  return null;
}

export function buildDefaultCertBody(cert: InternshipCertificateRecord): string {
  if (cert.bodyText && cert.bodyText.trim()) return cert.bodyText.trim();
  const pronoun = (cert.pronoun || "they").toLowerCase();
  const contrib =
    cert.contributionsSummary?.trim() ||
    "engineering, system design, implementation, testing, and technical documentation";
  return `for successfully completing the internship program as a ${cert.position} in the ${cert.department} department at Septet Labs from ${cert.startDate} to ${cert.endDate}. During this tenure, ${pronoun} actively contributed to ${contrib} while demonstrating exemplary professional conduct and technical diligence.`;
}

/**
 * Generates a crisp A4 Landscape Septet Labs Internship Certificate PDF matching
 * official stationery, with a private scannable QR URL (/verify/cert/<verifyToken>).
 */
export async function generateCertificatePdf(cert: InternshipCertificateRecord): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([841.89, 595.28]); // A4 Landscape
  const { width, height } = page.getSize();

  const sansReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const serifReg = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const navy = rgb(0.067, 0.094, 0.153); // #111827
  const royal = rgb(0.09, 0.357, 0.949); // #175bf2
  const slate700 = rgb(0.216, 0.255, 0.318);
  const slate500 = rgb(0.42, 0.447, 0.502);
  const borderCol = rgb(0.84, 0.86, 0.89);
  const bgSoft = rgb(0.978, 0.982, 0.99);

  // Outer Frame
  const frameX = 28;
  const frameY = 44;
  const frameW = width - frameX * 2;
  const frameH = height - frameY - 26;

  page.drawRectangle({
    x: frameX,
    y: frameY,
    width: frameW,
    height: frameH,
    color: rgb(1, 1, 1),
    borderColor: navy,
    borderWidth: 2,
  });

  // Top Blue Accent Bar inside frame
  page.drawRectangle({
    x: frameX + 1,
    y: frameY + frameH - 5.5,
    width: frameW - 2,
    height: 4.5,
    color: royal,
  });

  const innerX = frameX + 26;
  const innerRight = frameX + frameW - 26;
  const innerW = innerRight - innerX;

  // Header Logo Box
  const headerTopY = frameY + frameH - 22;
  const logoBoxSize = 54;
  page.drawRectangle({
    x: innerX,
    y: headerTopY - logoBoxSize,
    width: logoBoxSize,
    height: logoBoxSize,
    color: rgb(1, 1, 1),
    borderColor: borderCol,
    borderWidth: 0.8,
  });
  const logoBytes = resolveLogoBytes();
  if (logoBytes) {
    const logoImg = await pdfDoc.embedPng(logoBytes);
    page.drawImage(logoImg, {
      x: innerX + 11,
      y: headerTopY - 39,
      width: 32,
      height: 32,
    });
  }
  const smallMarkW = sansBold.widthOfTextAtSize("Septet Labs", 6.5);
  page.drawText("Septet Labs", {
    x: innerX + (logoBoxSize - smallMarkW) / 2,
    y: headerTopY - 49,
    size: 6.5,
    font: sansBold,
    color: navy,
  });

  // Brand Title next to Logo
  const brandX = innerX + logoBoxSize + 14;
  const septetW = sansBold.widthOfTextAtSize("Septet ", 19);
  page.drawText("Septet", { x: brandX, y: headerTopY - 21, size: 19, font: sansBold, color: navy });
  page.drawText("Labs", { x: brandX + septetW, y: headerTopY - 21, size: 19, font: sansBold, color: royal });
  page.drawText("ARCHITECTING THE UNSEEN", {
    x: brandX,
    y: headerTopY - 34,
    size: 8.5,
    font: sansBold,
    color: royal,
  });
  page.drawText("Deep-Tech R&D & Startup Collective", {
    x: brandX,
    y: headerTopY - 47,
    size: 8.3,
    font: sansReg,
    color: slate500,
  });

  // Top-Right Clean Metadata Chips
  const chips = [
    { val: "Noida, India", lbl: "HQ/BASE" },
    { val: "contact@septetlabs.in", lbl: "OFFICIAL MAIL" },
    { val: "septetlabs.in", lbl: "WEB" },
  ];
  let chipCursorX = innerRight;
  for (const c of chips) {
    const valW = sansReg.widthOfTextAtSize(c.val, 8);
    const lblW = sansBold.widthOfTextAtSize(c.lbl, 7.6);
    const sepW = sansReg.widthOfTextAtSize("  |  ", 8);
    const chipW = valW + sepW + lblW + 16;
    const chipX = chipCursorX - chipW;
    const chipY = headerTopY - 31;
    page.drawRectangle({
      x: chipX,
      y: chipY,
      width: chipW,
      height: 19,
      color: bgSoft,
      borderColor: borderCol,
      borderWidth: 0.7,
    });
    page.drawText(c.val, { x: chipX + 8, y: chipY + 6.5, size: 8, font: sansReg, color: navy });
    page.drawText("  |  ", { x: chipX + 8 + valW, y: chipY + 6.5, size: 8, font: sansReg, color: borderCol });
    page.drawText(c.lbl, { x: chipX + 8 + valW + sepW, y: chipY + 6.5, size: 7.6, font: sansBold, color: royal });
    chipCursorX = chipX - 6;
  }

  // Header Horizontal Rule
  const hdrRuleY = headerTopY - logoBoxSize - 10;
  page.drawLine({
    start: { x: innerX, y: hdrRuleY },
    end: { x: innerRight, y: hdrRuleY },
    thickness: 1.1,
    color: navy,
  });

  // Centered Kicker + Title
  let y = hdrRuleY - 26;
  const kicker = "O F F I C I A L   C R E D E N T I A L   O F   C O M P L E T I O N";
  const kickerW = sansBold.widthOfTextAtSize(kicker, 8.2);
  page.drawText(kicker, { x: (width - kickerW) / 2, y, size: 8.2, font: sansBold, color: royal });

  y -= 26;
  const certTitle = sanitizePdfText(cert.certTitle || "CERTIFICATE OF INTERNSHIP").toUpperCase();
  const spacedTitle = certTitle;
  const titleW = serifBold.widthOfTextAtSize(spacedTitle, 23);
  page.drawText(spacedTitle, { x: (width - titleW) / 2, y, size: 23, font: serifBold, color: navy });

  // Ornate Blue Rule + Center Diamond
  y -= 13;
  const centerX = width / 2;
  page.drawLine({ start: { x: centerX - 68, y }, end: { x: centerX - 10, y }, thickness: 1.3, color: royal });
  page.drawLine({ start: { x: centerX + 10, y }, end: { x: centerX + 68, y }, thickness: 1.3, color: royal });
  page.drawRectangle({
    x: centerX,
    y: y - 3.2,
    width: 4.5,
    height: 4.5,
    color: navy,
    rotate: degrees(45),
  });

  // Presentation Line + Candidate Name
  y -= 28;
  const introLine = "This certificate is proudly presented to";
  const introW = serifItalic.widthOfTextAtSize(introLine, 11.5);
  page.drawText(introLine, { x: (width - introW) / 2, y, size: 11.5, font: serifItalic, color: slate500 });

  y -= 30;
  const candName = sanitizePdfText(cert.candidateName);
  const candW = serifBold.widthOfTextAtSize(candName, 25);
  page.drawText(candName, { x: (width - candW) / 2, y, size: 25, font: serifBold, color: navy });

  y -= 9;
  const nameLineHalf = Math.max(82, Math.min(180, candW / 2 + 18));
  page.drawLine({
    start: { x: centerX - nameLineHalf, y },
    end: { x: centerX + nameLineHalf, y },
    thickness: 1.2,
    color: royal,
  });

  // Centered Body Paragraph
  y -= 24;
  const bodyLines = wrapText(buildDefaultCertBody(cert), serifReg, 10.6, innerW - 70);
  for (const line of bodyLines) {
    const lw = serifReg.widthOfTextAtSize(line, 10.6);
    page.drawText(line, { x: (width - lw) / 2, y, size: 10.6, font: serifReg, color: slate700 });
    y -= 15.5;
  }

  // 5-Column Summary Table Strip
  const stripH = 44;
  const stripY = Math.min(y - 8, 174);
  const cols = [
    { lbl: "POSITION HELD", val: cert.position },
    { lbl: "INTERNSHIP PERIOD", val: cert.periodLabel },
    { lbl: "TOTAL DURATION", val: cert.duration },
    { lbl: "DEPARTMENT", val: cert.department },
    { lbl: "REPORTING MANAGER", val: cert.reportingManager },
  ];
  const colW = innerW / cols.length;

  page.drawRectangle({
    x: innerX,
    y: stripY,
    width: innerW,
    height: stripH,
    color: rgb(1, 1, 1),
    borderColor: borderCol,
    borderWidth: 0.8,
  });
  page.drawRectangle({
    x: innerX,
    y: stripY + stripH - 2.5,
    width: innerW,
    height: 2.5,
    color: royal,
  });

  cols.forEach((col, i) => {
    const cx = innerX + i * colW;
    if (i > 0) {
      page.drawLine({
        start: { x: cx, y: stripY },
        end: { x: cx, y: stripY + stripH - 2.5 },
        thickness: 0.6,
        color: borderCol,
      });
    }
    const lblText = sanitizePdfText(col.lbl);
    const lblW = sansBold.widthOfTextAtSize(lblText, 6.8);
    page.drawText(lblText, {
      x: cx + (colW - lblW) / 2,
      y: stripY + 26,
      size: 6.8,
      font: sansBold,
      color: royal,
    });

    let valText = sanitizePdfText(col.val);
    let valSize = 8.8;
    while (valSize > 6.8 && sansBold.widthOfTextAtSize(valText, valSize) > colW - 10) {
      valSize -= 0.4;
    }
    const valW = sansBold.widthOfTextAtSize(valText, valSize);
    page.drawText(valText, {
      x: cx + (colW - valW) / 2,
      y: stripY + 11,
      size: valSize,
      font: sansBold,
      color: navy,
    });
  });

  // Bottom Left Meta (Certificate ID & Issued On)
  const botBaseY = frameY + 28;
  page.drawLine({
    start: { x: innerX, y: botBaseY + 34 },
    end: { x: innerX, y: botBaseY + 60 },
    thickness: 1.8,
    color: navy,
  });
  page.drawText("CERTIFICATE ID", { x: innerX + 8, y: botBaseY + 51, size: 7.4, font: sansBold, color: slate500 });
  page.drawText(sanitizePdfText(cert.certCode), { x: innerX + 8, y: botBaseY + 37, size: 9, font: sansBold, color: navy });

  page.drawLine({
    start: { x: innerX, y: botBaseY + 2 },
    end: { x: innerX, y: botBaseY + 25 },
    thickness: 1.8,
    color: royal,
  });
  page.drawText("ISSUED ON", { x: innerX + 8, y: botBaseY + 17, size: 7.4, font: sansBold, color: slate500 });
  page.drawText(sanitizePdfText(cert.issuedDate), { x: innerX + 8, y: botBaseY + 4, size: 9, font: sansBold, color: navy });

  // Bottom Right QR + Authorised Signatory (strict private random token URL, zero SCAN TO VERIFY text)
  const verifyUrl = buildCertVerifyUrl(cert.verifyToken);
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#111827", light: "#ffffff" },
  });
  const qrImg = await pdfDoc.embedPng(qrBuffer);
  const qrSize = 54;
  const sigAreaCenter = innerRight - 72;
  const qrX = sigAreaCenter - qrSize / 2;
  const qrY = botBaseY + 29;
  page.drawImage(qrImg, { x: qrX, y: qrY, width: qrSize, height: qrSize });

  page.drawLine({
    start: { x: innerRight - 144, y: botBaseY + 24 },
    end: { x: innerRight, y: botBaseY + 24 },
    thickness: 0.7,
    color: slate500,
  });

  const sigScript = "Authorised Signatory";
  const sigScriptW = serifItalic.widthOfTextAtSize(sigScript, 9.5);
  page.drawText(sigScript, {
    x: sigAreaCenter - sigScriptW / 2,
    y: botBaseY + 12,
    size: 9.5,
    font: serifItalic,
    color: navy,
  });

  const sigCaps = "AUTHORISED SIGNATORY";
  const sigCapsW = sansBold.widthOfTextAtSize(sigCaps, 7.2);
  page.drawText(sigCaps, {
    x: sigAreaCenter - sigCapsW / 2,
    y: botBaseY + 2,
    size: 7.2,
    font: sansBold,
    color: navy,
  });

  // Outer Stationery Footer below frame
  const outFootY = 23;
  const fLeftBold = "Septet Labs";
  const fLeftW = sansBold.widthOfTextAtSize(fLeftBold, 8.2);
  page.drawText(fLeftBold, { x: frameX, y: outFootY, size: 8.2, font: sansBold, color: navy });
  page.drawText("  |  Official Communication & Record Stationery", {
    x: frameX + fLeftW,
    y: outFootY,
    size: 8.2,
    font: sansReg,
    color: slate500,
  });

  const rightLabel = sanitizePdfText(cert.footerNote?.trim() || "Septet Labs");
  const motto = " - Quiet progress, loud results.";
  const r1W = sansBold.widthOfTextAtSize(rightLabel, 8.2);
  const r2W = serifItalic.widthOfTextAtSize(motto, 8.8);
  page.drawText(rightLabel, { x: frameX + frameW - r1W - r2W, y: outFootY, size: 8.2, font: sansBold, color: slate500 });
  page.drawText(motto, { x: frameX + frameW - r2W, y: outFootY, size: 8.8, font: serifItalic, color: slate700 });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

export function buildCertificateEmailHtml(cert: InternshipCertificateRecord): string {
  const safeName = escapeHtml(cert.candidateName);
  const safePos = escapeHtml(cert.position);
  const safeDept = escapeHtml(cert.department);
  const safePeriod = escapeHtml(cert.periodLabel);
  const safeDur = escapeHtml(cert.duration);
  const safeMgr = escapeHtml(cert.reportingManager);
  const safeIssued = escapeHtml(cert.issuedDate);
  const safeCode = escapeHtml(cert.certCode);
  const fileName = escapeHtml(
    `${cert.candidateName.trim().replace(/\s+/g, "_")}_SeptetLabs_Certificate_${cert.certCode}.pdf`
  );
  const verifyUrl = buildCertVerifyUrl(cert.verifyToken);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
  <title>Septet Labs — Certificate of Internship</title>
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
  <span style="display:none;font-size:1px;color:#f8fafc;max-height:0;max-width:0;opacity:0;overflow:hidden;">Congratulations ${safeName}! Official Internship Certificate from Septet Labs (${safeCode}).</span>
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
                Congratulations on successfully completing your internship tenure with <strong>Septet Labs</strong>!
              </p>

              <p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 14px 0;">
                We sincerely appreciate your contributions as <strong>${safePos}</strong> in the <strong>${safeDept}</strong> department during <strong>${safePeriod}</strong>. Please find your official completion certificate attached to this email.
              </p>

              <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;margin:18px 0;">
                <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;width:38%;">Position Held</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safePos}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Department</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeDept}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Tenure</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safePeriod} (${safeDur})</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Reporting Manager</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeMgr}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Certificate ID</td>
                    <td style="padding:4px 0;font-size:13px;color:#175bf2;font-family:monospace;font-weight:600;">${safeCode}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Issued On</td>
                    <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:700;">${safeIssued}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Verification</td>
                    <td style="padding:4px 0;font-size:12px;"><a href="${verifyUrl}" style="color:#175bf2;text-decoration:underline;">${verifyUrl}</a></td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#475569;font-weight:600;">Attachment</td>
                    <td style="padding:4px 0;font-size:12px;color:#0f172a;font-family:monospace;">${fileName}</td>
                  </tr>
                </table>
              </div>

              <p style="color:#334155;font-size:14px;line-height:1.65;margin:0 0 18px 0;">
                We wish you the very best in all your future endeavours and look forward to staying in touch!
              </p>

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

export function buildCertificateEmailText(cert: InternshipCertificateRecord): string {
  return `Dear ${cert.candidateName},

Congratulations on successfully completing your internship tenure with Septet Labs!

Certificate Summary:
- Position Held: ${cert.position}
- Department: ${cert.department}
- Tenure: ${cert.periodLabel} (${cert.duration})
- Reporting Manager: ${cert.reportingManager}
- Certificate ID: ${cert.certCode}
- Issued On: ${cert.issuedDate}
- Verification URL: ${buildCertVerifyUrl(cert.verifyToken)}

Please find your official Certificate of Internship PDF attached to this email.

Best Regards,
HR & Recruitment Team
Septet Labs
https://septetlabs.in | contact@septetlabs.in | Noida, India`;
}

export async function getNextSequentialCertCode(): Promise<string> {
  const existing = await db
    .select({ certCode: internshipCertificates.certCode })
    .from(internshipCertificates)
    .orderBy(desc(internshipCertificates.createdAt));

  let maxNum = 31; // Baseline after SL-2026-IC-031
  for (const row of existing) {
    const m = row.certCode.match(/IC-(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `SL-2026-IC-${String(maxNum + 1).padStart(3, "0")}`;
}

export async function ensureInternshipCertificatesTableAndSeed(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS internship_certificates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      verify_token varchar(64) NOT NULL UNIQUE,
      cert_code varchar(64) NOT NULL UNIQUE,
      cert_title varchar(255) NOT NULL DEFAULT 'CERTIFICATE OF INTERNSHIP',
      candidate_name varchar(255) NOT NULL,
      candidate_email varchar(255) NOT NULL,
      position varchar(255) NOT NULL,
      department varchar(255) NOT NULL,
      start_date varchar(64) NOT NULL,
      end_date varchar(64) NOT NULL,
      period_label varchar(120) NOT NULL,
      duration varchar(120) NOT NULL,
      reporting_manager varchar(255) NOT NULL DEFAULT 'Sankalp Singh',
      issued_date varchar(64) NOT NULL,
      pronoun varchar(16) NOT NULL DEFAULT 'he',
      contributions_summary text,
      body_text text,
      footer_note varchar(255),
      status varchar(32) NOT NULL DEFAULT 'draft',
      sent_at timestamp,
      sent_by varchar(255),
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS internship_certs_verify_token_idx ON internship_certificates (verify_token);
    CREATE INDEX IF NOT EXISTS internship_certs_code_idx ON internship_certificates (cert_code);
  `);

  await db
    .insert(internshipCertificates)
    .values({
      verifyToken: generateCertVerifyToken(),
      certCode: "SL-2026-IC-031",
      certTitle: "CERTIFICATE OF INTERNSHIP",
      candidateName: "Ashish Pandit",
      candidateEmail: "work.manishpandit1406@gmail.com",
      position: "Backend Developer Intern",
      department: "Software Engineering",
      startDate: "1 August 2026",
      endDate: "30 September 2026",
      periodLabel: "01 Aug 2026 - 30 Sep 2026",
      duration: "2 Months (Full Tenure)",
      reportingManager: "Sankalp Singh",
      issuedDate: "03/10/2026",
      pronoun: "he",
      contributionsSummary:
        "backend development, API integration, database operations, server-side logic, debugging, and testing",
      status: "issued",
      sentAt: new Date("2026-10-03T10:00:00Z"),
      sentBy: "hello@septetlabs.in",
    })
    .onConflictDoNothing({ target: internshipCertificates.certCode });
}
