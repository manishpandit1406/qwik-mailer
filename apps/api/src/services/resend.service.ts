const RESEND_API_BASE = "https://api.resend.com";

export interface ResendDnsRecord {
  record: string;
  name: string;
  type: string;
  ttl?: string;
  status?: string;
  value: string;
  priority?: number;
}

interface ResendDomain {
  id: string;
  name: string;
  status: string;
  region?: string;
  records?: ResendDnsRecord[];
}

function getResendApiKey(): string {
  if (process.env.RESEND_API_KEY) return process.env.RESEND_API_KEY;
  if (process.env.SMTP_HOST === "smtp.resend.com" && process.env.SMTP_PASS) {
    return process.env.SMTP_PASS;
  }
  return "";
}

function getResendHeaders(): Record<string, string> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}

async function resendRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${RESEND_API_BASE}${path}`, {
    ...init,
    headers: {
      ...getResendHeaders(),
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    const err: any = new Error(json?.message || `Resend API error (${res.status})`);
    err.status = res.status;
    err.body = json;
    throw err;
  }

  return json as T;
}

async function findResendDomainByName(domain: string): Promise<ResendDomain | null> {
  const list = await resendRequest<{ data?: ResendDomain[] }>("/domains");
  const match = (list.data || []).find(
    (d) => d.name.toLowerCase() === domain.toLowerCase()
  );
  if (!match) return null;
  return resendRequest<ResendDomain>(`/domains/${match.id}`);
}

function serializeRecords(records: ResendDnsRecord[] = []): string[] {
  return records.map((r) =>
    JSON.stringify({
      type: r.type,
      host: r.name,
      value: r.value,
      ...(r.priority !== undefined ? { priority: r.priority } : {}),
      purpose: r.record,
    })
  );
}

export async function addDomainToResend(domain: string): Promise<string[]> {
  try {
    const created = await resendRequest<ResendDomain>("/domains", {
      method: "POST",
      body: JSON.stringify({
        name: domain,
        region: process.env.RESEND_REGION || "us-east-1",
      }),
    });
    return serializeRecords(created.records);
  } catch (error: any) {
    const msg = String(error?.message || "").toLowerCase();
    if (error?.status === 409 || msg.includes("already") || msg.includes("exists")) {
      console.log(`[Resend] Domain ${domain} already exists. Fetching existing records...`);
      const existing = await findResendDomainByName(domain);
      if (existing) {
        return serializeRecords(existing.records);
      }
    }
    console.error(`[Resend] Failed to add domain ${domain}:`, error);
    throw error;
  }
}

export async function getDomainResendStatus(
  domain: string
): Promise<{ dkimVerified: boolean; mailFromVerified: boolean }> {
  try {
    const existing = await findResendDomainByName(domain);
    if (!existing) {
      return { dkimVerified: false, mailFromVerified: false };
    }

    await resendRequest(`/domains/${existing.id}/verify`, { method: "POST" }).catch((err) => {
      console.warn(`[Resend] Verify trigger warning for ${domain}:`, err?.message);
    });

    const updated = await resendRequest<ResendDomain>(`/domains/${existing.id}`);
    const records = updated.records || [];

    const dkimRecords = records.filter((r) => r.record?.toUpperCase() === "DKIM");
    const spfRecords = records.filter((r) => r.record?.toUpperCase() === "SPF");

    const dkimVerified =
      updated.status === "verified" ||
      (dkimRecords.length > 0 && dkimRecords.every((r) => r.status === "verified"));
    const mailFromVerified =
      updated.status === "verified" ||
      (spfRecords.length > 0 && spfRecords.every((r) => r.status === "verified"));

    return { dkimVerified, mailFromVerified };
  } catch (error) {
    console.error(`[Resend] Failed to get status for domain ${domain}:`, error);
    return { dkimVerified: false, mailFromVerified: false };
  }
}

export async function removeDomainFromResend(domain: string): Promise<void> {
  try {
    const existing = await findResendDomainByName(domain);
    if (!existing) return;
    await resendRequest(`/domains/${existing.id}`, { method: "DELETE" });
  } catch (error) {
    console.error(`[Resend] Failed to delete domain ${domain}:`, error);
  }
}
