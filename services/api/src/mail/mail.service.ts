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

  private webAppUrl(): string {
    return (
      process.env.WEB_APP_URL?.trim().replace(/\/$/, "") ||
      "https://commucircle.com"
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
        : "Enter this code on CommuCircle to confirm your account. It expires in 10 minutes.";
    const verifyUrl =
      purpose === "password_reset"
        ? `${this.webAppUrl()}/reset-password`
        : `${this.webAppUrl()}/onboarding/verify-email`;
    const ctaLabel =
      purpose === "password_reset" ? "Open reset page" : "Confirm my email";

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
                <p style="margin:8px 0 28px;text-align:center;color:#8a8278;font-size:13px;line-height:1.45;">Type this 6-digit code on the verification page.</p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 8px;">
                  <tr>
                    <td align="center" bgcolor="#025833" style="border-radius:999px;">
                      <a href="${verifyUrl}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-family:system-ui,sans-serif;font-size:15px;font-weight:600;">${ctaLabel}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:16px 0 0;color:#8a8278;font-size:12px;line-height:1.45;text-align:center;">Or open: <a href="${verifyUrl}" style="color:#025833;">${verifyUrl}</a></p>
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
    const verifyUrl =
      resolved === "password_reset"
        ? `${this.webAppUrl()}/reset-password`
        : `${this.webAppUrl()}/onboarding/verify-email`;
    const text = `Your CommuCircle code is ${otp}. It expires in 10 minutes.\n\nOpen ${verifyUrl} and enter the code to continue.`;

    if (!this.isLive()) {
      this.logger.log(`[otp:${resolved}] to=${to} code=${otp} url=${verifyUrl}`);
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

  /** Marketing contact form → hello@ inbox (or console in non-SMTP envs). */
  async sendContactInquiry(input: {
    name: string;
    email: string;
    organization: string | null;
    message: string;
  }) {
    const to =
      process.env.CONTACT_INBOX?.trim() ||
      process.env.SMTP_USER?.trim() ||
      "hello@commucircle.com";
    const subject = input.organization
      ? `CommuCircle inquiry — ${input.organization}`
      : `CommuCircle inquiry — ${input.name}`;
    const text = [
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      `Organization: ${input.organization || "—"}`,
      ``,
      input.message,
    ].join("\n");
    const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#141210;line-height:1.5">
      <p style="color:#025833;letter-spacing:0.12em;text-transform:uppercase;font-size:12px">CommuCircle Contact</p>
      <h1 style="font-size:22px">New inquiry</h1>
      <p><strong>Name:</strong> ${escapeHtml(input.name)}<br/>
      <strong>Email:</strong> ${escapeHtml(input.email)}<br/>
      <strong>Organization:</strong> ${escapeHtml(input.organization || "—")}</p>
      <p>${escapeHtml(input.message).replace(/\n/g, "<br/>")}</p>
    </body></html>`;

    if (!this.isLive()) {
      this.logger.log(`[contact] console mode to=${to}`);
      this.logger.log(text);
      return;
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.warn(`[contact] SMTP unavailable; logged inquiry from ${input.email}`);
      this.logger.log(text);
      return;
    }

    await transporter.sendMail({
      from: this.fromAddress(),
      to,
      replyTo: input.email,
      subject,
      text,
      html,
    });
  }

  /**
   * HR notification for a careers application.
   * Returns delivery outcome so callers can persist emailStatus without claiming success falsely.
   */
  async sendCareerApplicationHrEmail(input: {
    to: string;
    referenceNumber: string;
    jobTitle: string;
    company: string;
    fullName: string;
    email: string;
    phone: string;
    portfolioUrl: string | null;
    linkedinUrl: string | null;
    experience: string | null;
    coverLetter: string | null;
    submittedAt: Date;
    cvPath: string | null;
    cvOriginalName: string;
  }): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
    const subject = `[Careers] ${input.jobTitle} — ${input.fullName} (${input.referenceNumber})`;
    const lines = [
      `New job application received`,
      ``,
      `Reference: ${input.referenceNumber}`,
      `Position: ${input.jobTitle}`,
      `Company: ${input.company}`,
      `Submitted: ${input.submittedAt.toISOString()}`,
      ``,
      `Candidate: ${input.fullName}`,
      `Email: ${input.email}`,
      `Phone: ${input.phone}`,
      `Portfolio: ${input.portfolioUrl || "—"}`,
      `LinkedIn: ${input.linkedinUrl || "—"}`,
      ``,
      `Experience:`,
      input.experience || "—",
      ``,
      `Cover letter:`,
      input.coverLetter || "—",
    ];
    const text = lines.join("\n");
    const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#141210;line-height:1.5">
      <p style="color:#025833;letter-spacing:0.12em;text-transform:uppercase;font-size:12px">CommuCircle Careers</p>
      <h1 style="font-size:22px">New application — ${escapeHtml(input.jobTitle)}</h1>
      <p><strong>Reference:</strong> ${escapeHtml(input.referenceNumber)}<br/>
      <strong>Company:</strong> ${escapeHtml(input.company)}<br/>
      <strong>Submitted:</strong> ${escapeHtml(input.submittedAt.toISOString())}</p>
      <p><strong>Candidate:</strong> ${escapeHtml(input.fullName)}<br/>
      <strong>Email:</strong> ${escapeHtml(input.email)}<br/>
      <strong>Phone:</strong> ${escapeHtml(input.phone)}<br/>
      <strong>Portfolio:</strong> ${escapeHtml(input.portfolioUrl || "—")}<br/>
      <strong>LinkedIn:</strong> ${escapeHtml(input.linkedinUrl || "—")}</p>
      <p><strong>Experience</strong><br/>${escapeHtml(input.experience || "—").replace(/\n/g, "<br/>")}</p>
      <p><strong>Cover letter</strong><br/>${escapeHtml(input.coverLetter || "—").replace(/\n/g, "<br/>")}</p>
      <p style="color:#8a8278;font-size:13px">CV attached when available. Do not forward outside HR.</p>
    </body></html>`;

    if (!this.isLive()) {
      this.logger.log(
        `[careers-hr] console mode ref=${input.referenceNumber} to=${input.to}`,
      );
      this.logger.log(text);
      return { ok: true, skipped: true };
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      return { ok: false, error: "SMTP transporter unavailable" };
    }

    try {
      const attachments = input.cvPath
        ? [
            {
              filename: input.cvOriginalName || "cv.pdf",
              path: input.cvPath,
            },
          ]
        : [];
      const info = await transporter.sendMail({
        from: this.fromAddress(),
        to: input.to,
        subject,
        text,
        html,
        attachments,
      });
      this.logger.log(
        `Careers HR email sent ref=${input.referenceNumber} id=${info.messageId}`,
      );
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Careers HR email failed ref=${input.referenceNumber}: ${message}`,
      );
      return { ok: false, error: message };
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
