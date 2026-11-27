import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { randomUUID } from "crypto";
import type { Response } from "express";
import { AccountRole } from "@prisma/client";
import {
  CurrentUser,
  Public,
  type AuthUser,
} from "../common/auth.decorators";
import { enforceRateLimit } from "../common/simple-rate-limit";
import { PrismaService } from "../prisma/prisma.service";
import { ApplyJobDto } from "./careers.dto";
import { CareersService } from "./careers.service";
import {
  CV_MAX_BYTES,
  cvStorageRoot,
  ensureCvStorageRoot,
  isAllowedCvExt,
  isAllowedCvMime,
} from "./cv-file";

function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

@Controller("v1/careers")
export class CareersController {
  constructor(
    private readonly careers: CareersService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get("jobs")
  listJobs() {
    return this.careers.listOpenJobs();
  }

  @Public()
  @Get("jobs/:slug")
  getJob(@Param("slug") slug: string) {
    return this.careers.getJobBySlug(slug);
  }

  /** HR contact is authenticated-only — never returned on public job payloads. */
  @Get("hr-contact")
  hrContact() {
    return this.careers.hrContact();
  }

  @Get("jobs/:slug/my-application")
  myApplication(@CurrentUser() user: AuthUser, @Param("slug") slug: string) {
    return this.careers.getMyApplication(user.accountId, slug);
  }

  @Post("jobs/:slug/apply")
  @UseInterceptors(
    FileInterceptor("cv", {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          ensureCvStorageRoot();
          cb(null, cvStorageRoot());
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname).toLowerCase();
          const safe = isAllowedCvExt(ext) ? ext : ".pdf";
          cb(null, `${randomUUID()}${safe}`);
        },
      }),
      limits: { fileSize: CV_MAX_BYTES },
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        if (!isAllowedCvMime(file.mimetype) || (ext && !isAllowedCvExt(ext))) {
          cb(
            new BadRequestException({
              code: "INVALID_CV",
              message: "Only PDF, DOC, or DOCX resumes are allowed (max 5MB).",
            }) as unknown as Error,
            false,
          );
          return;
        }
        cb(null, true);
      },
    }),
  )
  async apply(
    @CurrentUser() user: AuthUser,
    @Param("slug") slug: string,
    @Body() body: ApplyJobDto,
    @UploadedFile() file: Express.Multer.File,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, `careers-apply:${user.accountId}`, 5, 15 * 60_000);

    // Multipart fields can arrive oddly typed; normalize before service use.
    const dto: ApplyJobDto = {
      fullName: String(body.fullName ?? "").trim(),
      email: String(body.email ?? "").trim(),
      phone: String(body.phone ?? "").trim(),
      portfolioUrl: emptyToUndefined(
        body.portfolioUrl == null ? undefined : String(body.portfolioUrl),
      ),
      linkedinUrl: emptyToUndefined(
        body.linkedinUrl == null ? undefined : String(body.linkedinUrl),
      ),
      experience: emptyToUndefined(
        body.experience == null ? undefined : String(body.experience),
      ),
      coverLetter: emptyToUndefined(
        body.coverLetter == null ? undefined : String(body.coverLetter),
      ),
    };

    return this.careers.apply(user.accountId, slug, dto, file);
  }

  @Get("applications/:id/cv")
  @Header("Cache-Control", "private, no-store")
  async downloadCv(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<StreamableFile> {
    const account = await this.prisma.account.findUnique({
      where: { id: user.accountId },
      select: { role: true },
    });
    const isAdmin = account?.role === AccountRole.admin;
    const cv = await this.careers.getCvForOwnerOrAdmin(
      user.accountId,
      id,
      Boolean(isAdmin),
    );
    return new StreamableFile(cv.stream, {
      disposition: `attachment; filename="${cv.filename.replace(/"/g, "")}"`,
      type: "application/octet-stream",
    });
  }
}
