const API_BASE = import.meta.env.VITE_API_URL || "/api";

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  // If VITE_API_URL is an absolute URL (e.g., https://api.example.com/api),
  // resolve local /uploads/... paths against that backend origin.
  if (API_BASE.startsWith("http")) {
    const origin = API_BASE.replace(/\/api\/?$/, "");
    return `${origin}${url.startsWith("/") ? url : `/${url}`}`;
  }

  return url;
}
