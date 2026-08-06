import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendOtpEmail(to: string, otp: string, purpose: string) {
    const subject =
      purpose === "password_reset"
        ? "Reset your CommuCircle password"
        : purpose === "phone_verify"
          ? "Verify your CommuCircle phone"
          : "Verify your CommuCircle email";
    const body = `Your code is ${otp}. It expires in 10 minutes.`;

    // Local/default: no real SMS/email provider wired yet: log only.
    if ((process.env.MAIL_ADAPTER ?? "console") === "console") {
      this.logger.log(`[otp:${purpose}] to=${to} code=${otp}`);
      return;
    }

    this.logger.warn(`SMTP/SMS not configured; logging OTP for ${to}: ${otp}`);
    this.logger.log(`${subject}: ${body}`);
  }

  async sendPasswordResetEmail(to: string, otp: string) {
    await this.sendOtpEmail(to, otp, "password_reset");
  }
}
