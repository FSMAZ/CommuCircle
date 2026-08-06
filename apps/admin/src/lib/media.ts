const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

/** Resolve upload paths for admin UI (same-origin proxy or absolute API). */
export function mediaUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("data:")) return path;
  return `${API}${path}`;
}
