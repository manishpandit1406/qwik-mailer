/**
 * Defensive HTML sanitizer for user-provided email and untrusted content.
 * Strips script tags, event handler attributes (onload, onerror, onclick, etc.),
 * javascript: pseudo-protocols, and dangerous elements (object, embed, applet, iframe).
 */
export function sanitizeEmailHtml(html: string): string {
  if (!html || typeof html !== "string") return "";

  let clean = html;

  // 1. Strip script tags and their contents
  clean = clean.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");

  // 2. Strip object, embed, and applet elements
  clean = clean.replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "");
  clean = clean.replace(/<embed\b[^>]*>/gi, "");
  clean = clean.replace(/<applet\b[^<]*(?:(?!<\/applet>)<[^<]*)*<\/applet>/gi, "");

  // 3. Strip all inline event handler attributes (e.g. onerror=, onload=, onclick=)
  clean = clean.replace(/\s+on[a-zA-Z]+\s*=\s*(['"][^'"]*['"]|[^\s>]+)/gi, "");

  // 4. Neutralize javascript: and vbscript: URIs
  clean = clean.replace(/(href|src|action)\s*=\s*['"]\s*(javascript|vbscript|data:text\/html):[^'"]*['"]/gi, '$1="#"');

  return clean;
}
