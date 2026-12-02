import type { NextFunction, Request, Response } from "express";
import { JwtService } from "@nestjs/jwt";
import type { PrismaService } from "../prisma/prisma.service";
import { validateAccessToken } from "./session-auth";

const SAFE_UPLOAD_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|webp|gif)$/i;
const SAFE_CONNECT_MEDIA =
  /^connect-media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/i;

export type ImageExt = "jpg" | "png" | "gif" | "webp";

/** Accept only a generated image filename. Rejects traversal and odd extensions. */
export function uploadBasename(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const base = decoded.replace(/^\/+/, "");
  if (!base || base.includes("\\") || base.includes("\0") || base.includes("..")) {
    return null;
  }
  if (SAFE_UPLOAD_NAME.test(base)) {
    return base;
  }
  if (SAFE_CONNECT_MEDIA.test(base)) {
    return base;
  }
  return null;
}

/** Magic-byte check so a renamed script cannot be stored as an image. */
export function detectImageExt(buf: Buffer): ImageExt | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  if (buf.length >= 6) {
    const head = buf.toString("ascii", 0, 6);
    if (head === "GIF87a" || head === "GIF89a") return "gif";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/**
 * ID photos and avatars are not public. A logged-in session (cookie or bearer)
 * is required. The filename itself must be a generated image name.
 */
export function createUploadGuard(jwt: JwtService, prisma: PrismaService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!uploadBasename(req.path)) {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "File not found." },
      });
      return;
    }

    const header = req.headers.authorization;
    const bearer = header?.startsWith("Bearer ") ? header.slice(7) : null;
    const cookie = req.cookies?.cc_access as string | undefined;
    const token = bearer || cookie;
    if (!token) {
      res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Sign in to continue." },
      });
      return;
    }

    try {
      await validateAccessToken(jwt, prisma, token, { touchSession: false });
      next();
    } catch {
      res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Sign in to continue." },
      });
    }
  };
}
