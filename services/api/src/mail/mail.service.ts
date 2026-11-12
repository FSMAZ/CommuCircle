import { Injectable, Logger } from "@nestjs/common";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

type OtpPurpose = "email_verify" | "password_reset" | "phone_verify";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null | undefined;

  private adapter(): "smtp" | "console" {
    const explicit = (process.env.MAIL_ADAPTER ?? "").trim().toLowerCase();
    if (explicit === "smtp") return "smtp";
    if (explicit === "console") {
      return process.env.SMTP_HOST ? "smtp" : "console";
    }
    return process.env.SMTP_HOST ? "smtp" : "console";
  }

  isLive(): boolean {
    return this.adapter() === "smtp";
  }

  private getTransporter(): Transporter | null {
    if (this.transporter !== undefined) return this.transporter;
    if (!this.isLive()) {
      this.transporter = null;
      return null;
    }

    const host = process.env.SMTP_HOST?.trim();
    if (!host) {
      this.logger.error("MAIL_ADAPTER=smtp but SMTP_HOST is empty.");
      this.transporter = null;
      return null;
    }

    const port = Number(process.env.SMTP_PORT ?? 587);
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.replace(/\s+/g, "") ?? "";

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: user && pass ? { user, pass } : undefined,
    });
    return this.transporter;
  }

  private fromAddress() {
    return (
      process.env.SMTP_FROM?.trim() ||
      "CommuCircle <noreply@commucircle.com>"
    );
  }

  private htmlForOtp(otp: string, purpose: OtpPurpose) {
    const heading =
      purpose === "password_reset"
        ? "Reset your password"
        : "Verify your email";
    const copy =
      purpose === "password_reset"
        ? "Use this code to choose a new password. It expires in 10 minutes."
        : "Use this code to confirm your CommuCircle account. It expires in 10 minutes.";

    return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f6f3ee;font-family:Georgia,serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ee;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:24px;padding:36px 32px;border:1px solid #eadfd0;">
            <tr>
              <td>
                <p style="margin:0 0 8px;color:#025833;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;font-family:system-ui,sans-serif;">CommuCircle</p>
                <h1 style="margin:0 0 12px;color:#141210;font-size:28px;line-height:1.15;">${heading}</h1>
                <p style="margin:0 0 24px;color:#5c564e;font-size:16px;line-height:1.5;">${copy}</p>
                <p style="margin:0 0 8px;text-align:center;font-family:ui-monospace,monospace;font-size:32px;letter-spacing:0.28em;color:#025833;font-weight:700;">${otp}</p>
                <p style="margin:24px 0 0;color:#8a8278;font-size:13px;line-height:1.45;">If you didn’t ask for this, you can ignore the email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  }

  async sendOtpEmail(to: string, otp: string, purpose: OtpPurpose | string) {
    const resolved: OtpPurpose =
      purpose === "password_reset" || purpose === "phone_verify"
        ? purpose
        : "email_verify";
    const subject =
      resolved === "password_reset"
        ? "Reset your CommuCircle password"
        : resolved === "phone_verify"
          ? "Verify your CommuCircle phone"
          : "Your CommuCircle verification code";
    const text = `Your code is ${otp}. It expires in 10 minutes.`;

    if (!this.isLive()) {
      this.logger.log(`[otp:${resolved}] to=${to} code=${otp}`);
      return;
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.warn(`SMTP unavailable; logging OTP for ${to}: ${otp}`);
      this.logger.log(`[otp:${resolved}] to=${to} code=${otp}`);
      return;
    }

    try {
      const info = await transporter.sendMail({
        from: this.fromAddress(),
        to,
        subject,
        text,
        html: this.htmlForOtp(otp, resolved),
      });
      this.logger.log(`OTP email sent to ${to} (${resolved}) id=${info.messageId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send OTP email to ${to}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async sendPasswordResetEmail(to: string, otp: string) {
    await this.sendOtpEmail(to, otp, "password_reset");
  }
}
