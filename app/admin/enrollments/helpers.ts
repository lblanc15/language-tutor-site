export function getFacebookHref(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed);
  const looksLikeFacebookUrl =
    hasScheme
    || /^www\./i.test(trimmed)
    || /^(?:[a-z0-9-]+\.)*(?:facebook\.com|fb\.com|fb\.me)(?:[/:?#]|$)/i.test(trimmed);

  if (!looksLikeFacebookUrl) return null;

  try {
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    const hostname = url.hostname.toLowerCase();
    const isFacebookHost =
      hostname === "facebook.com"
      || hostname.endsWith(".facebook.com")
      || hostname === "fb.com"
      || hostname.endsWith(".fb.com")
      || hostname === "fb.me";

    return url.protocol === "https:" && isFacebookHost ? url.toString() : null;
  } catch {
    return null;
  }
}

export function getNameInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
