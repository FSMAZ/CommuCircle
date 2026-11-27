import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  ApplicationEmailStatus,
  ApplicationStatus,
  JobStatus,
  type JobPosting,
  type Prisma,
} from "@prisma/client";
import { createReadStream, existsSync, unlinkSync } from "fs";
import { basename, join } from "path";
import { randomInt } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { MailService } from "../mail/mail.service";
import { cvStorageRoot, detectCvKind, normalizeCvExt } from "./cv-file";
import type { ApplyJobDto } from "./careers.dto";

const stringList = (value: Prisma.JsonValue): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

function toPublicJob(job: JobPosting) {
  return {
    id: job.id,
    slug: job.slug,
    title: job.title,
    company: job.company,
    department: job.department,
    jobType: job.jobType,
    workMode: job.workMode,
    location: job.location,
    experienceLevel: job.experienceLevel,
    status: job.status,
    summary: job.summary,
    responsibilities: stringList(job.responsibilities),
    requirements: stringList(job.requirements),
    benefits: stringList(job.benefits),
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

@Injectable()
export class CareersService {
  private readonly logger = new Logger(CareersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async listOpenJobs() {
    const jobs = await this.prisma.jobPosting.findMany({
      where: { status: JobStatus.open },
      orderBy: { createdAt: "desc" },
    });
    return { jobs: jobs.map(toPublicJob) };
  }

  async getJobBySlug(slug: string) {
    const job = await this.prisma.jobPosting.findUnique({ where: { slug } });
    if (!job) {
      throw new NotFoundException({
        code: "JOB_NOT_FOUND",
        message: "That job listing was not found.",
      });
    }
    return { job: toPublicJob(job) };
  }

  hrContact() {
    return {
      email: "hr@commucircle.com",
      phone: "+923112876090",
      phoneDisplay: "+92 311 2876090",
    };
  }

  async getMyApplication(accountId: string, slug: string) {
    const job = await this.prisma.jobPosting.findUnique({ where: { slug } });
    if (!job) {
      throw new NotFoundException({
        code: "JOB_NOT_FOUND",
        message: "That job listing was not found.",
      });
    }
    const application = await this.prisma.jobApplication.findUnique({
      where: {
        jobId_accountId: { jobId: job.id, accountId },
      },
    });
    if (!application) return { application: null };
    return {
      application: {
        id: application.id,
        referenceNumber: application.referenceNumber,
        status: application.status,
        createdAt: application.createdAt.toISOString(),
        jobTitle: job.title,
        jobSlug: job.slug,
      },
    };
  }

  async apply(
    accountId: string,
    slug: string,
    dto: ApplyJobDto,
    file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: "CV_REQUIRED",
        message: "Upload your CV / resume (PDF or DOC/DOCX).",
      });
    }

    const job = await this.prisma.jobPosting.findUnique({ where: { slug } });
    if (!job || job.status !== JobStatus.open) {
      this.safeUnlink(file.path);
      throw new NotFoundException({
        code: "JOB_NOT_OPEN",
        message: "This position is not open for applications.",
      });
    }

    const existing = await this.prisma.jobApplication.findUnique({
      where: { jobId_accountId: { jobId: job.id, accountId } },
    });
    if (existing) {
      this.safeUnlink(file.path);
      throw new ConflictException({
        code: "ALREADY_APPLIED",
        message: "You already applied for this role.",
        details: {
          referenceNumber: existing.referenceNumber,
          status: existing.status,
        },
      });
    }

    const { open, rename } = await import("fs/promises");
    const head = Buffer.alloc(16);
    const handle = await open(file.path, "r");
    try {
      await handle.read(head, 0, 16, 0);
    } finally {
      await handle.close();
    }
    const kind = detectCvKind(head);
    if (!kind) {
      this.safeUnlink(file.path);
      throw new BadRequestException({
        code: "INVALID_CV",
        message: "CV must be a valid PDF or Word document.",
      });
    }

    const safeExt = normalizeCvExt(file.originalname, kind);
    const finalName = `${basename(file.path, extnameSafe(file.path))}${safeExt}`;
    const finalPath = join(cvStorageRoot(), finalName);
    if (file.path !== finalPath) {
      await rename(file.path, finalPath);
    }

    const referenceNumber = await this.nextReferenceNumber();
    const application = await this.prisma.jobApplication.create({
      data: {
        jobId: job.id,
        accountId,
        referenceNumber,
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone.trim(),
        cvPath: finalName,
        cvOriginalName: sanitizeOriginalName(file.originalname, safeExt),
        portfolioUrl: dto.portfolioUrl?.trim() || null,
        linkedinUrl: dto.linkedinUrl?.trim() || null,
        experience: dto.experience?.trim() || null,
        coverLetter: dto.coverLetter?.trim() || null,
        status: ApplicationStatus.submitted,
        emailStatus: ApplicationEmailStatus.pending,
      },
    });

    void this.notifyHr(application.id).catch((err) => {
      this.logger.error(
        `HR notify failed for ${application.referenceNumber}`,
        err instanceof Error ? err.stack : String(err),
      );
    });

    return {
      application: {
        id: application.id,
        referenceNumber: application.referenceNumber,
        status: application.status,
        createdAt: application.createdAt.toISOString(),
        jobTitle: job.title,
        jobSlug: job.slug,
        emailStatus: application.emailStatus,
      },
      message:
        "Your application has been successfully submitted! Our HR team will review it and contact you if your profile matches our requirements.",
    };
  }

  async getCvForOwnerOrAdmin(accountId: string, applicationId: string, isAdmin: boolean) {
    const application = await this.prisma.jobApplication.findUnique({
      where: { id: applicationId },
    });
    if (!application) {
      throw new NotFoundException({
        code: "APPLICATION_NOT_FOUND",
        message: "Application not found.",
      });
    }
    if (!isAdmin && application.accountId !== accountId) {
      throw new NotFoundException({
        code: "APPLICATION_NOT_FOUND",
        message: "Application not found.",
      });
    }
    const abs = join(cvStorageRoot(), basename(application.cvPath));
    if (!existsSync(abs) || abs.includes("..")) {
      throw new NotFoundException({
        code: "CV_MISSING",
        message: "CV file is not available.",
      });
    }
    return {
      stream: createReadStream(abs),
      filename: application.cvOriginalName,
      absolutePath: abs,
    };
  }

  async adminListApplications(params: {
    status?: ApplicationStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
    const where: Prisma.JobApplicationWhereInput = {};
    if (params.status) where.status = params.status;
    const search = params.search?.trim();
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { referenceNumber: { contains: search, mode: "insensitive" } },
        { job: { title: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [total, rows] = await Promise.all([
      this.prisma.jobApplication.count({ where }),
      this.prisma.jobApplication.findMany({
        where,
        include: {
          job: {
            select: {
              id: true,
              slug: true,
              title: true,
              company: true,
              department: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      total,
      page,
      pageSize,
      applications: rows.map((row) => ({
        id: row.id,
        referenceNumber: row.referenceNumber,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        portfolioUrl: row.portfolioUrl,
        linkedinUrl: row.linkedinUrl,
        experience: row.experience,
        coverLetter: row.coverLetter,
        status: row.status,
        emailStatus: row.emailStatus,
        emailAttempts: row.emailAttempts,
        emailError: row.emailError,
        cvOriginalName: row.cvOriginalName,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        job: row.job,
      })),
    };
  }

  async adminGetApplication(id: string) {
    const row = await this.prisma.jobApplication.findUnique({
      where: { id },
      include: {
        job: {
          select: {
            id: true,
            slug: true,
            title: true,
            company: true,
            department: true,
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException({
        code: "APPLICATION_NOT_FOUND",
        message: "Application not found.",
      });
    }
    return {
      application: {
        id: row.id,
        referenceNumber: row.referenceNumber,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        portfolioUrl: row.portfolioUrl,
        linkedinUrl: row.linkedinUrl,
        experience: row.experience,
        coverLetter: row.coverLetter,
        status: row.status,
        emailStatus: row.emailStatus,
        emailAttempts: row.emailAttempts,
        emailError: row.emailError,
        cvOriginalName: row.cvOriginalName,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        job: row.job,
      },
    };
  }

  async adminUpdateApplicationStatus(id: string, status: ApplicationStatus) {
    const existing = await this.prisma.jobApplication.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "APPLICATION_NOT_FOUND",
        message: "Application not found.",
      });
    }
    const row = await this.prisma.jobApplication.update({
      where: { id },
      data: { status },
      include: {
        job: {
          select: {
            id: true,
            slug: true,
            title: true,
            company: true,
            department: true,
          },
        },
      },
    });
    return {
      application: {
        id: row.id,
        referenceNumber: row.referenceNumber,
        status: row.status,
        updatedAt: row.updatedAt.toISOString(),
        job: row.job,
      },
    };
  }

  async adminRetryHrEmail(id: string) {
    const existing = await this.prisma.jobApplication.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "APPLICATION_NOT_FOUND",
        message: "Application not found.",
      });
    }
    await this.notifyHr(id);
    return this.adminGetApplication(id);
  }

  async notifyHr(applicationId: string): Promise<void> {
    const application = await this.prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: { job: true },
    });
    if (!application) return;

    const abs = join(cvStorageRoot(), basename(application.cvPath));
    const result = await this.mail.sendCareerApplicationHrEmail({
      to: "hr@commucircle.com",
      referenceNumber: application.referenceNumber,
      jobTitle: application.job.title,
      company: application.job.company,
      fullName: application.fullName,
      email: application.email,
      phone: application.phone,
      portfolioUrl: application.portfolioUrl,
      linkedinUrl: application.linkedinUrl,
      experience: application.experience,
      coverLetter: application.coverLetter,
      submittedAt: application.createdAt,
      cvPath: existsSync(abs) ? abs : null,
      cvOriginalName: application.cvOriginalName,
    });

    await this.prisma.jobApplication.update({
      where: { id: application.id },
      data: {
        emailStatus: result.ok
          ? ApplicationEmailStatus.sent
          : result.skipped
            ? ApplicationEmailStatus.skipped
            : ApplicationEmailStatus.failed,
        emailAttempts: { increment: 1 },
        emailError: result.ok ? null : result.error ?? "Email delivery failed",
      },
    });
  }

  private async nextReferenceNumber(): Promise<string> {
    const day = new Date();
    const stamp = [
      day.getUTCFullYear(),
      String(day.getUTCMonth() + 1).padStart(2, "0"),
      String(day.getUTCDate()).padStart(2, "0"),
    ].join("");
    for (let i = 0; i < 8; i += 1) {
      const suffix = String(randomInt(1000, 9999));
      const candidate = `CC-${stamp}-${suffix}`;
      const clash = await this.prisma.jobApplication.findUnique({
        where: { referenceNumber: candidate },
        select: { id: true },
      });
      if (!clash) return candidate;
    }
    return `CC-${stamp}-${Date.now().toString(36).toUpperCase()}`;
  }

  private safeUnlink(path: string) {
    try {
      unlinkSync(path);
    } catch {
      /* ignore */
    }
  }
}

function sanitizeOriginalName(name: string, ext: string): string {
  const base = name.replace(/[^\w.\- ()[\]]+/g, "_").slice(0, 120);
  if (base.toLowerCase().endsWith(ext)) return base;
  return `${base}${ext}`;
}

function extnameSafe(path: string): string {
  const idx = path.lastIndexOf(".");
  return idx >= 0 ? path.slice(idx) : "";
}
