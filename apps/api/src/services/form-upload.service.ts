import fs from "fs";
import path from "path";
import { uploadBufferToS3 } from "./s3.service.js";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.qwikmailer.in";

const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "bat",
  "cmd",
  "sh",
  "php",
  "pl",
  "cgi",
  "vbs",
  "msi",
  "com",
  "scr",
]);

export interface UploadedFormFileValue {
  name: string;
  size: string;
  type: string;
  url: string;
  key: string;
}

export class FormUploadValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function formatFileSizeLabel(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatLimitBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024 * 1024 && bytes % (1024 * 1024 * 1024) === 0) {
    return `${bytes / (1024 * 1024 * 1024)} GB`;
  }
  if (bytes >= 1024 * 1024 && bytes % (1024 * 1024) === 0) {
    return `${bytes / (1024 * 1024)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function validateFormUploadFile(params: {
  filename: string;
  contentType: string;
  sizeBytes: number;
  minSizeBytes?: number;
  maxSizeBytes?: number;
  maxSizeMb?: number;
  accept?: string;
}): void {
  const { filename, contentType, sizeBytes, minSizeBytes, maxSizeBytes, maxSizeMb, accept } = params;

  const effectiveMinBytes = Math.max(0, Number(minSizeBytes) || 0);
  const limitMb = Math.min(Math.max(Number(maxSizeMb) || 50, 1), 10240);
  const effectiveMaxBytes = Number(maxSizeBytes) || limitMb * 1024 * 1024;

  if (effectiveMinBytes > 0 && sizeBytes < effectiveMinBytes) {
    throw new FormUploadValidationError(
      `File size is too small. Minimum required size is ${formatLimitBytes(effectiveMinBytes)}.`,
      400
    );
  }

  if (sizeBytes > effectiveMaxBytes) {
    throw new FormUploadValidationError(
      `File size exceeds maximum allowed limit of ${formatLimitBytes(effectiveMaxBytes)}.`,
      413
    );
  }

  const ext = (filename || "").split(".").pop()?.toLowerCase() || "";
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new FormUploadValidationError(
      "Executable files (.exe, .bat, etc.) are not allowed.",
      400
    );
  }

  if (accept && accept !== "*" && accept.trim() !== "") {
    const allowedParts = accept.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);
    const lowerName = (filename || "").toLowerCase();
    const lowerType = (contentType || "").toLowerCase();
    const isAllowed = allowedParts.some((part) => {
      if (part === "*") return true;
      if (part.startsWith(".")) return lowerName.endsWith(part);
      if (part.endsWith("/*")) {
        const prefix = part.slice(0, -2);
        return lowerType.startsWith(prefix + "/");
      }
      return lowerType === part;
    });

    if (!isAllowed) {
      throw new FormUploadValidationError(
        `File type not allowed. Please upload a format matching: ${accept}`,
        400
      );
    }
  }
}

export async function uploadFormSubmissionFile(params: {
  formId: string;
  filename: string;
  contentType: string;
  buffer: Buffer;
  fieldConfig?: {
    minSizeBytes?: number;
    maxSizeBytes?: number;
    maxSizeMb?: number;
    accept?: string;
  };
}): Promise<UploadedFormFileValue> {
  const originalName = (params.filename || "file").trim() || "file";
  const contentType = (params.contentType || "application/octet-stream").trim();

  validateFormUploadFile({
    filename: originalName,
    contentType,
    sizeBytes: params.buffer.length,
    minSizeBytes: params.fieldConfig?.minSizeBytes,
    maxSizeBytes: params.fieldConfig?.maxSizeBytes,
    maxSizeMb: params.fieldConfig?.maxSizeMb,
    accept: params.fieldConfig?.accept,
  });

  const safeName = originalName
    .replace(/[^a-z0-9._-]/gi, "-")
    .toLowerCase()
    .slice(0, 60) || "file";

  const key = `forms/submissions/${params.formId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;

  const hasAwsCreds = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
  let permanentUrl: string;

  if (hasAwsCreds) {
    await uploadBufferToS3({ key, buffer: params.buffer, contentType });
    permanentUrl = `${API_URL}/v1/uploads/file?key=${encodeURIComponent(key)}`;
  } else {
    // Local dev fallback when S3 credentials are absent
    const uploadsRoot = path.resolve(__dirname, "..", "..", "uploads", "forms", "submissions", params.formId);
    fs.mkdirSync(uploadsRoot, { recursive: true });
    const fileBasename = path.basename(key);
    fs.writeFileSync(path.join(uploadsRoot, fileBasename), params.buffer);
    permanentUrl = `${API_URL}/uploads/forms/submissions/${params.formId}/${encodeURIComponent(fileBasename)}`;
  }

  return {
    name: originalName,
    size: formatFileSizeLabel(params.buffer.length),
    type: contentType,
    url: permanentUrl,
    key,
  };
}

/**
 * Normalizes a hosted upload URL string (e.g. returned from POST /v1/forms/:id/upload)
 * into the structured file object expected by the QwikMailer submissions dashboard.
 */
export function normalizeFileFieldUrlValue(rawValue: string): UploadedFormFileValue | string {
  const trimmed = rawValue.trim();
  if (!/^https?:\/\//i.test(trimmed)) return rawValue;

  try {
    const parsed = new URL(trimmed);
    const keyParam = parsed.searchParams.get("key") || "";
    const rawName = keyParam
      ? path.basename(keyParam).replace(/^\d+-(?:[a-z0-9]{5}-)?/i, "")
      : path.basename(parsed.pathname);
    const name = decodeURIComponent(rawName || "uploaded-file");
    return {
      name,
      size: "Uploaded file",
      type: "application/octet-stream",
      url: trimmed,
      key: keyParam || parsed.pathname.replace(/^\/+/, ""),
    };
  } catch {
    return rawValue;
  }
}
