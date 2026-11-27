import { extname, join } from "path";
import { existsSync, mkdirSync } from "fs";

/** Private CV root — never mounted as a static public path. */
export function cvStorageRoot(): string {
  return join(process.cwd(), "private", "cvs");
}

export function ensureCvStorageRoot(): void {
  const root = cvStorageRoot();
  if (!existsSync(root)) mkdirSync(root, { recursive: true });
}

const ALLOWED_EXT = new Set([".pdf", ".doc", ".docx"]);
const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const CV_MAX_BYTES = 5 * 1024 * 1024;

export function isAllowedCvExt(ext: string): boolean {
  return ALLOWED_EXT.has(ext.toLowerCase());
}

export function isAllowedCvMime(mime: string): boolean {
  return ALLOWED_MIME.has(mime.toLowerCase());
}

/** Magic-byte / header checks for PDF and OLE/OOXML Word docs. */
export function detectCvKind(buf: Buffer): "pdf" | "doc" | "docx" | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "pdf";
  }
  // ZIP (DOCX / OOXML)
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b) {
    return "docx";
  }
  // Legacy OLE compound (DOC)
  if (
    buf.length >= 8 &&
    buf[0] === 0xd0 &&
    buf[1] === 0xcf &&
    buf[2] === 0x11 &&
    buf[3] === 0xe0
  ) {
    return "doc";
  }
  return null;
}

export function normalizeCvExt(originalName: string, kind: "pdf" | "doc" | "docx"): string {
  const fromName = extname(originalName).toLowerCase();
  if (kind === "pdf") return ".pdf";
  if (kind === "doc") return fromName === ".doc" ? ".doc" : ".doc";
  return ".docx";
}
