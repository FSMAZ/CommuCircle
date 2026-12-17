import {
  BadRequestException,
  Controller,
  HttpException,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { existsSync, mkdirSync, readFileSync, unlinkSync } from "fs";
import { randomUUID } from "crypto";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { assertRateLimit } from "../common/simple-rate-limit";
import { detectImageExt } from "../common/upload-file";

const UPLOAD_ROOT = join(process.cwd(), "uploads");
const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function ensureUploadDir() {
  if (!existsSync(UPLOAD_ROOT)) mkdirSync(UPLOAD_ROOT, { recursive: true });
}

@Controller("v1/me/uploads")
export class UploadsController {
  @Post()
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          ensureUploadDir();
          cb(null, UPLOAD_ROOT);
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname).toLowerCase();
          const safeExt = ALLOWED_EXT.has(ext) ? ext : ".jpg";
          cb(null, `${randomUUID()}${safeExt === ".jpeg" ? ".jpg" : safeExt}`);
        },
      }),
      limits: { fileSize: 2 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        if (!ALLOWED_MIME.has(file.mimetype) || (ext && !ALLOWED_EXT.has(ext))) {
          cb(
            new BadRequestException({
              code: "INVALID_FILE",
              message: "Only JPG, PNG, WEBP, or GIF images are allowed.",
            }) as unknown as Error,
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const limit = assertRateLimit(`upload:${user.accountId}`, 20, 60_000);
    if (!limit.ok) {
      throw new HttpException(
        {
          code: "RATE_LIMITED",
          message: `Too many uploads. Try again in ${limit.retryAfterSec}s.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!file) {
      throw new BadRequestException({
        code: "FILE_REQUIRED",
        message: "Choose an image to upload.",
      });
    }
    const kind = detectImageExt(readFileSync(file.path).subarray(0, 16));
    if (!kind) {
      unlinkSync(file.path);
      throw new BadRequestException({
        code: "INVALID_FILE",
        message: "That file is not a valid image.",
      });
    }
    const url = `/uploads/${file.filename}`;
    return { url, filename: file.filename, size: file.size };
  }
}
