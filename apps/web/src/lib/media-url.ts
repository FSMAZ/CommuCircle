import { getPublicEnv } from "@/lib/env";

export function mediaUrl(path: string | null | undefined) {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("data:")) return path;
  return `${getPublicEnv().NEXT_PUBLIC_API_BASE_URL}${path}`;
}
