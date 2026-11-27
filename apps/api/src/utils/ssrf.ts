import dns from "dns";
import { promisify } from "util";
import net from "net";

const resolve = promisify(dns.resolve);

/**
 * Checks if an IP address is a private, loopback, or otherwise restricted IP.
 */
function isRestrictedIP(ip: string): boolean {
  if (ip === "0.0.0.0" || ip.startsWith("127.")) return true;
  if (ip === "::1" || ip === "::") return true;

  // Private networks (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)) return true;

  // Link-local / Cloud Metadata (169.254.0.0/16)
  if (ip.startsWith("169.254.")) return true;

  // Carrier-grade NAT (100.64.0.0/10)
  if (ip.startsWith("100.64.")) return true;

  // Multicast / Broadcast
  if (ip.startsWith("224.") || ip.startsWith("239.") || ip === "255.255.255.255") return true;

  // IPv6 Link-local and Unique-local
  const lower = ip.toLowerCase();
  if (lower.startsWith("fe80:") || lower.startsWith("fc00:") || lower.startsWith("fd00:")) return true;

  return false;
}

/**
 * Validates whether a given URL is safe for outbound webhook requests.
 * Rejects private IPs, localhost, and cloud metadata services.
 */
export async function isSafePublicUrl(url: string): Promise<{ safe: boolean; error?: string }> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { safe: false, error: "Only HTTP and HTTPS protocols are allowed for webhooks." };
    }

    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "metadata.google.internal" ||
      hostname === "instance-data"
    ) {
      return { safe: false, error: "Target host is reserved or restricted." };
    }

    // Direct IP check
    if (net.isIP(hostname)) {
      if (isRestrictedIP(hostname)) {
        return { safe: false, error: `Target IP ${hostname} is in a restricted or private range.` };
      }
      return { safe: true };
    }

    // Resolve domain to IP addresses
    let ips: string[];
    try {
      ips = await resolve(hostname);
    } catch {
      return { safe: false, error: `DNS resolution failed for hostname: ${hostname}` };
    }

    if (!ips || ips.length === 0) {
      return { safe: false, error: `No IP addresses found for hostname: ${hostname}` };
    }

    for (const ip of ips) {
      if (isRestrictedIP(ip)) {
        return { safe: false, error: `Hostname resolves to restricted private IP: ${ip}` };
      }
    }

    return { safe: true };
  } catch (err: any) {
    return { safe: false, error: err.message || "Invalid URL" };
  }
}

/**
 * A safe wrapper around fetch that prevents SSRF attacks.
 * It resolves the hostname to an IP address first, checks if it's restricted,
 * and if safe, makes the request directly to the IP using the original hostname in the Host header.
 */
export async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  const parsedUrl = new URL(url);

  // Only allow HTTP/HTTPS
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Invalid protocol. Only HTTP and HTTPS are allowed.");
  }

  const hostname = parsedUrl.hostname;

  // If the hostname is already an IP, check it directly
  if (net.isIP(hostname)) {
    if (isRestrictedIP(hostname)) {
      throw new Error(`SSRF Blocked: Target IP ${hostname} is restricted.`);
    }
    return fetch(url, options);
  }

  // Resolve hostname to IP
  let ips: string[];
  try {
    ips = await resolve(hostname);
  } catch (error) {
    throw new Error(`DNS Resolution failed for ${hostname}`);
  }

  if (!ips || ips.length === 0) {
    throw new Error(`No IP found for ${hostname}`);
  }

  // Check the first resolved IP
  const targetIp = ips[0];
  if (isRestrictedIP(targetIp)) {
    throw new Error(`SSRF Blocked: Resolved IP ${targetIp} for ${hostname} is restricted.`);
  }

  // Construct the new safe URL using the resolved IP
  const safeUrl = new URL(url);
  safeUrl.hostname = targetIp;

  // Preserve the original Host header for virtual hosting to work
  const headers = new Headers(options?.headers);
  if (!headers.has("Host")) {
    headers.set("Host", hostname);
  }

  return fetch(safeUrl.toString(), { ...options, headers });
}
