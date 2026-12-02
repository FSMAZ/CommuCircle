import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import type { Request, Response } from "express";

import { Public } from "../common/auth.decorators";
import { enforceRateLimit } from "../common/simple-rate-limit";
import { MailService } from "../mail/mail.service";

class ContactDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  organization?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  message!: string;

  /** Honeypot — bots fill this; humans leave empty. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

@Controller("v1/contact")
export class ContactController {
  constructor(private readonly mail: MailService) {}

  @Public()
  @Post()
  @HttpCode(200)
  async submit(
    @Body() body: ContactDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ip =
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
        : null) ||
      req.ip ||
      "unknown";
    enforceRateLimit(res, `contact:${ip}`, 5, 60 * 60 * 1000);

    // Silent success for honeypot traps — do not tip off bots.
    if (body.website?.trim()) {
      return { ok: true };
    }

    await this.mail.sendContactInquiry({
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      organization: body.organization?.trim() || null,
      message: body.message.trim(),
    });

    return {
      ok: true,
      message: "Thanks — we received your message and will reply soon.",
    };
  }
}
