import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Patch,
  Post,
} from "@nestjs/common";
import {
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
import { AuthService } from "../auth/auth.service";
import { ConsentsDto, OtpConfirmDto, PatchMeDto } from "../auth/auth.dto";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { sanitizeDisplayName } from "../common/text-sanitize";
import { PrismaService } from "../prisma/prisma.service";

class ReportDto {
  @IsUUID()
  targetAccountId!: string;

  /** Structured feedback category labels (e.g. "Over speeding"). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  categories?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

@Controller("v1/me")
export class MeController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  me(@CurrentUser() user: AuthUser) {
    return this.auth.buildMe(user.accountId);
  }

  @Patch()
  async patch(@CurrentUser() user: AuthUser, @Body() body: PatchMeDto) {
    await this.prisma.profile.update({
      where: { accountId: user.accountId },
      data: { displayName: sanitizeDisplayName(body.displayName) },
    });
    return this.auth.buildMe(user.accountId);
  }

  @Post("email/verification")
  @HttpCode(202)
  async requestEmailVerification(@CurrentUser() user: AuthUser) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
    });
    return this.auth.issueEmailChallenge(account.id, account.email);
  }

  @Post("email/verification/confirm")
  @HttpCode(200)
  confirmEmail(@CurrentUser() user: AuthUser, @Body() body: OtpConfirmDto) {
    return this.auth.confirmEmail(user.accountId, body.otp);
  }

  @Post("consents")
  @HttpCode(200)
  consents(@CurrentUser() user: AuthUser, @Body() body: ConsentsDto) {
    return this.auth.acceptConsents(user.accountId, body.acceptances);
  }

  @Post("sessions/revoke-all")
  @HttpCode(204)
  async revokeAll(@CurrentUser() user: AuthUser) {
    await this.prisma.session.updateMany({
      where: { accountId: user.accountId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.prisma.refreshToken.updateMany({
      where: {
        session: { accountId: user.accountId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  /** Stub safety report — flags the target profile for admin review. */
  @Post("reports")
  @HttpCode(200)
  async report(@CurrentUser() user: AuthUser, @Body() body: ReportDto) {
    const target = await this.prisma.profile.findUnique({
      where: { accountId: body.targetAccountId },
    });
    if (!target) {
      throw new NotFoundException({
        code: "TARGET_NOT_FOUND",
        message: "That member was not found.",
      });
    }
    const categories = (body.categories ?? [])
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 12);
    const detail =
      [
        categories.length ? `Feedback: ${categories.join(", ")}` : "",
        body.note?.trim() || "",
      ]
        .filter(Boolean)
        .join(" — ") || "Reported";
    const note = [
      target.reportNote,
      `[${new Date().toISOString()}] by ${user.accountId}: ${detail}`,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000);
    await this.prisma.profile.update({
      where: { accountId: body.targetAccountId },
      data: {
        reportedAt: new Date(),
        reportNote: note,
      },
    });
    return { ok: true, message: "Report received. An admin can review it." };
  }
}
