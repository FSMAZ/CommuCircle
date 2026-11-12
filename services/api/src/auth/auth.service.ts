import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ChallengePurpose, OnboardingState, Prisma } from "@prisma/client";
import { OAuth2Client } from "google-auth-library";
import { randomUUID } from "crypto";
import type { Response } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { MailService } from "../mail/mail.service";
import { FirebaseAdminService } from "../firebase/firebase-admin.service";
import { NotificationService } from "../notifications/notification.service";
import { NotificationEventType } from "../notifications/notification.types";
import {
  generateOpaqueToken,
  generateOtp,
  hashFingerprint,
  hashIp,
  hashPassword,
  hashToken,
  maskEmail,
  maskPhone,
  verifyPassword,
} from "../common/crypto.util";
import { challengeIssuedPayload } from "../common/otp-challenge.util";
import { isValidE164, normalizePhoneE164 } from "../common/phone.util";
import { REQUIRED_CONSENTS, toMeResponse } from "../common/onboarding";
import { sanitizeDisplayName } from "../common/text-sanitize";
import { ReferralsService } from "../referrals/referrals.service";

const ACCESS_COOKIE = "cc_access";
const REFRESH_COOKIE = "cc_refresh";

export type DeviceHint = {
  fingerprint?: string;
  label?: string;
  userAgent?: string;
};

@Injectable()
export class AuthService {
  private googleClient: OAuth2Client | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly referrals: ReferralsService,
    private readonly firebase: FirebaseAdminService,
    private readonly notifications: NotificationService,
  ) {}

  private googleAudiences(): string[] {
    return [process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_ANDROID_CLIENT_ID].filter(
      (value): value is string => Boolean(value),
    );
  }

  private getGoogleClient() {
    const clientId = this.googleAudiences()[0];
    if (!clientId) return null;
    if (!this.googleClient) {
      this.googleClient = new OAuth2Client(clientId);
    }
    return this.googleClient;
  }

  async register(input: {
    email: string;
    password: string;
    displayName: string;
    rememberMe?: boolean;
    device?: DeviceHint;
    ip?: string;
    userAgent?: string;
    referralCode?: string;
    acceptTerms?: boolean;
    acceptPrivacy?: boolean;
  }) {
    if (!input.acceptTerms || !input.acceptPrivacy) {
      throw new BadRequestException({
        code: "CONSENTS_INCOMPLETE",
        message: "Please accept the Terms and Privacy Policy to continue.",
      });
    }

    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.account.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: "EMAIL_IN_USE",
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await hashPassword(input.password);
    const account = await this.prisma.account.create({
      data: {
        email,
        passwordHash,
        onboardingState: OnboardingState.started,
        profile: {
          create: { displayName: sanitizeDisplayName(input.displayName) },
        },
      },
      include: { profile: true },
    });

    await this.referrals.attributeNewAccount(account.id, input.referralCode);
    await this.persistRequiredConsents(account.id);
    await this.issueEmailChallenge(account.id, email);
    return this.issueSession(account.id, {
      rememberMe: Boolean(input.rememberMe),
      device: input.device,
      ip: input.ip,
      userAgent: input.userAgent ?? input.device?.userAgent,
    });
  }

  async login(input: {
    email: string;
    password: string;
    rememberMe?: boolean;
    device?: DeviceHint;
    ip?: string;
    userAgent?: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const account = await this.prisma.account.findUnique({ where: { email } });
    if (!account?.passwordHash) {
      await this.logSecurity(null, "login_failed", { email });
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.",
      });
    }

    const ok = await verifyPassword(account.passwordHash, input.password);
    if (!ok) {
      await this.logSecurity(account.id, "login_failed", { email });
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.",
      });
    }

    return this.issueSession(account.id, {
      rememberMe: Boolean(input.rememberMe),
      device: input.device,
      ip: input.ip,
      userAgent: input.userAgent ?? input.device?.userAgent,
      trustDevice: Boolean(input.rememberMe && input.device?.fingerprint),
    });
  }

  async googleSignIn(input: {
    idToken: string;
    rememberMe?: boolean;
    device?: DeviceHint;
    ip?: string;
    userAgent?: string;
    referralCode?: string;
    acceptTerms?: boolean;
    acceptPrivacy?: boolean;
  }) {
    const client = this.getGoogleClient();
    const audiences = this.googleAudiences();
    if (!client || audiences.length === 0) {
      throw new BadRequestException({
        code: "GOOGLE_NOT_CONFIGURED",
        message: "Google sign-in is not configured yet.",
      });
    }

    let payload: {
      sub?: string;
      email?: string;
      email_verified?: boolean | string;
      name?: string;
      given_name?: string;
    } | undefined;
    try {
      const ticket = await client.verifyIdToken({
        idToken: input.idToken,
        audience: audiences.length === 1 ? audiences[0] : audiences,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_GOOGLE_TOKEN",
        message: "Google token was rejected. Try signing in again.",
      });
    }
    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedException({
        code: "INVALID_GOOGLE_TOKEN",
        message: "Google sign-in failed: missing email on the account.",
      });
    }
    if (payload.email_verified === false || payload.email_verified === "false") {
      throw new UnauthorizedException({
        code: "GOOGLE_EMAIL_UNVERIFIED",
        message: "Verify this Google email, then try again.",
      });
    }

    const email = payload.email.toLowerCase();
    const googleSub = payload.sub;
    const displayName = sanitizeDisplayName(
      payload.name?.trim() ||
        payload.given_name?.trim() ||
        email.split("@")[0] ||
        "Member",
    );

    let account = await this.prisma.account.findFirst({
      where: { OR: [{ googleSub }, { email }] },
      include: { profile: true },
    });

    if (!account) {
      account = await this.prisma.account.create({
        data: {
          email,
          googleSub,
          emailVerifiedAt: new Date(),
          onboardingState: OnboardingState.email_verified,
          profile: { create: { displayName } },
        },
        include: { profile: true },
      });
      await this.referrals.attributeNewAccount(account.id, input.referralCode);
      if (input.acceptTerms && input.acceptPrivacy) {
        await this.persistRequiredConsents(account.id);
      }
    } else {
      account = await this.prisma.account.update({
        where: { id: account.id },
        data: {
          googleSub: account.googleSub ?? googleSub,
          emailVerifiedAt: account.emailVerifiedAt ?? new Date(),
          onboardingState:
            account.onboardingState === OnboardingState.started
              ? OnboardingState.email_verified
              : account.onboardingState,
        },
        include: { profile: true },
      });
      if (input.acceptTerms && input.acceptPrivacy) {
        await this.persistRequiredConsents(account.id);
      }
    }

    return this.issueSession(account.id, {
      rememberMe: Boolean(input.rememberMe),
      device: input.device,
      ip: input.ip,
      userAgent: input.userAgent ?? input.device?.userAgent,
      trustDevice: Boolean(input.rememberMe && input.device?.fingerprint),
    });
  }

  async refresh(refreshToken: string, ip?: string, userAgent?: string) {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { session: true },
    });

    if (!stored) {
      throw new UnauthorizedException({
        code: "SESSION_EXPIRED",
        message: "Session expired. Sign in again.",
      });
    }

    if (stored.rotatedAt || stored.revokedAt) {
      await this.prisma.session.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.logSecurity(stored.session.accountId, "refresh_reuse", {});
      throw new UnauthorizedException({
        code: "SESSION_REVOKED",
        message: "Session expired. Sign in again.",
      });
    }

    if (stored.expiresAt.getTime() < Date.now() || stored.session.revokedAt) {
      throw new UnauthorizedException({
        code: "SESSION_EXPIRED",
        message: "Session expired. Sign in again.",
      });
    }

    const nextRaw = generateOpaqueToken();
    const nextId = randomUUID();
    const ttlMs = stored.session.rememberMe
      ? 30 * 24 * 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { rotatedAt: new Date(), replacedBy: nextId },
      }),
      this.prisma.refreshToken.create({
        data: {
          id: nextId,
          sessionId: stored.sessionId,
          familyId: stored.familyId,
          tokenHash: hashToken(nextRaw),
          expiresAt: new Date(Date.now() + ttlMs),
        },
      }),
      this.prisma.session.update({
        where: { id: stored.sessionId },
        data: {
          lastSeenAt: new Date(),
          userAgent: userAgent ?? undefined,
          ipHash: hashIp(ip) ?? undefined,
        },
      }),
    ]);

    const accessToken = await this.signAccess(
      stored.session.accountId,
      stored.sessionId,
    );
    const me = await this.buildMe(stored.session.accountId);
    return {
      accessToken,
      refreshToken: nextRaw,
      expiresIn: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900),
      tokenType: "Bearer" as const,
      me,
    };
  }

  async logout(sessionId: string) {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
    await this.prisma.refreshToken.updateMany({
      where: { sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const account = await this.prisma.account.findUnique({ where: { email } });
    if (account) {
      await this.issuePasswordResetChallenge(account.id, email);
    }
    return {
      message: "If that email is registered, a reset code is on its way.",
    };
  }

  async resetPassword(input: {
    email: string;
    otp: string;
    newPassword: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const account = await this.prisma.account.findUnique({ where: { email } });
    if (!account) {
      throw new UnauthorizedException({
        code: "INVALID_RESET",
        message: "Reset code is invalid or expired.",
      });
    }

    await this.consumeChallenge(
      account.id,
      ChallengePurpose.password_reset,
      email,
      input.otp,
    );

    const passwordHash = await hashPassword(input.newPassword);
    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { id: account.id },
        data: { passwordHash },
      }),
      this.prisma.session.updateMany({
        where: { accountId: account.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: {
          session: { accountId: account.id },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async issueEmailChallenge(accountId: string, email: string) {
    await this.invalidateOpenChallenges(accountId, ChallengePurpose.email_verify);
    const otp = generateOtp();
    await this.prisma.verificationChallenge.create({
      data: {
        accountId,
        purpose: ChallengePurpose.email_verify,
        destination: email,
        codeHash: hashToken(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    try {
      await this.mail.sendOtpEmail(email, otp, "email_verify");
    } catch {
      // Account still created; user can resend from verify-email.
    }
    return challengeIssuedPayload(maskEmail(email), otp);
  }

  async confirmEmail(accountId: string, otp: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
    });
    await this.consumeChallenge(
      accountId,
      ChallengePurpose.email_verify,
      account.email,
      otp,
    );

    const updated = await this.prisma.account.update({
      where: { id: accountId },
      data: {
        emailVerifiedAt: new Date(),
        onboardingState:
          account.onboardingState === OnboardingState.started
            ? OnboardingState.email_verified
            : account.onboardingState,
      },
    });
    void updated;
    return this.buildMe(accountId);
  }

  async acceptConsents(
    accountId: string,
    acceptances: Array<{ code: string; version: string }>,
  ) {
    const required = REQUIRED_CONSENTS;
    for (const req of required) {
      const found = acceptances.find(
        (a) => a.code === req.code && a.version === req.version,
      );
      if (!found) {
        throw new BadRequestException({
          code: "CONSENTS_INCOMPLETE",
          message: "Please accept the required terms to continue.",
        });
      }
    }

    await this.persistRequiredConsents(accountId);
    await this.prisma.profile.update({
      where: { accountId },
      data: { setupStep: "welcome" },
    });

    return this.buildMe(accountId);
  }

  private async persistRequiredConsents(accountId: string) {
    await this.prisma.$transaction(
      REQUIRED_CONSENTS.map((c) =>
        this.prisma.consentAcknowledgement.upsert({
          where: {
            accountId_consentCode_consentVersion: {
              accountId,
              consentCode: c.code,
              consentVersion: c.version,
            },
          },
          create: {
            accountId,
            consentCode: c.code,
            consentVersion: c.version,
          },
          update: { acceptedAt: new Date() },
        }),
      ),
    );
  }

  async issuePhoneChallenge(accountId: string, phoneE164: string) {
    const normalized = normalizePhoneE164(phoneE164);
    if (!isValidE164(normalized)) {
      throw new BadRequestException({
        code: "INVALID_PHONE",
        message: "Use a valid mobile number, like 03001234567 or +923001234567.",
      });
    }

    const taken = await this.prisma.account.findFirst({
      where: {
        phoneE164: normalized,
        NOT: { id: accountId },
      },
    });
    if (taken) {
      throw new ConflictException({
        code: "PHONE_IN_USE",
        message: "That phone number is already in use.",
      });
    }

    await this.prisma.account.update({
      where: { id: accountId },
      data: { phoneE164: normalized, phoneVerifiedAt: null },
    });

    await this.invalidateOpenChallenges(accountId, ChallengePurpose.phone_verify);
    const otp = generateOtp();
    await this.prisma.verificationChallenge.create({
      data: {
        accountId,
        purpose: ChallengePurpose.phone_verify,
        destination: normalized,
        codeHash: hashToken(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    await this.mail.sendOtpEmail(normalized, otp, "phone_verify");
    return challengeIssuedPayload(maskPhone(normalized), otp);
  }

  async linkFirebasePhone(accountId: string, idToken: string) {
    const decoded = await this.firebase.verifyIdToken(idToken);
    const phone =
      typeof decoded.phone_number === "string" ? decoded.phone_number : "";
    if (!phone || decoded.firebase?.sign_in_provider !== "phone") {
      throw new BadRequestException({
        code: "FIREBASE_PHONE_MISSING",
        message:
          "That verification did not include a confirmed phone number. Request a new code.",
      });
    }

    const normalized = normalizePhoneE164(phone);
    if (!isValidE164(normalized)) {
      throw new BadRequestException({
        code: "INVALID_PHONE",
        message: "Use a valid mobile number, like 03001234567 or +923001234567.",
      });
    }

    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
    });

    if (account.phoneE164 === normalized && account.phoneVerifiedAt) {
      return this.buildMe(accountId);
    }

    const taken = await this.prisma.account.findFirst({
      where: {
        phoneE164: normalized,
        NOT: { id: accountId },
      },
      select: { id: true },
    });
    if (taken) {
      throw new ConflictException({
        code: "PHONE_IN_USE",
        message:
          "That phone number is already linked to another CommuCircle account. Use a different number, or sign in to the account that already has this number.",
      });
    }

    try {
      await this.prisma.account.update({
        where: { id: accountId },
        data: {
          phoneE164: normalized,
          phoneVerifiedAt: new Date(),
          onboardingState:
            account.onboardingState === OnboardingState.email_verified ||
            account.onboardingState === OnboardingState.started
              ? OnboardingState.phone_verified
              : account.onboardingState,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "PHONE_IN_USE",
          message:
            "That phone number is already linked to another CommuCircle account. Use a different number, or sign in to the account that already has this number.",
        });
      }
      throw error;
    }

    await this.notifications.publish({
      accountId,
      type: NotificationEventType.PHONE_VERIFIED,
      idempotencyKey: `PHONE_VERIFIED:${accountId}`,
      referenceType: "account",
      referenceId: accountId,
    });

    return this.buildMe(accountId);
  }

  async confirmPhone(accountId: string, otp: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
    });
    if (!account.phoneE164) {
      throw new BadRequestException({
        code: "PHONE_MISSING",
        message: "Add a phone number first.",
      });
    }

    await this.consumeChallenge(
      accountId,
      ChallengePurpose.phone_verify,
      account.phoneE164,
      otp,
    );

    await this.prisma.account.update({
      where: { id: accountId },
      data: {
        phoneVerifiedAt: new Date(),
        onboardingState:
          account.onboardingState === OnboardingState.email_verified ||
          account.onboardingState === OnboardingState.started
            ? OnboardingState.phone_verified
            : account.onboardingState,
      },
    });

    await this.notifications.publish({
      accountId,
      type: NotificationEventType.PHONE_VERIFIED,
      idempotencyKey: `PHONE_VERIFIED:${accountId}`,
      referenceType: "account",
      referenceId: accountId,
    });

    return this.buildMe(accountId);
  }

  async buildMe(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true, consents: true },
    });
    if (!account.profile) {
      throw new BadRequestException({
        code: "PROFILE_MISSING",
        message: "Profile is incomplete.",
      });
    }
    const keys = new Set(
      account.consents.map((c) => `${c.consentCode}:${c.consentVersion}`),
    );
    return toMeResponse(account, account.profile, keys);
  }

  setAuthCookies(
    res: Response,
    tokens: { accessToken: string; refreshToken: string; rememberMe: boolean },
  ) {
    const secure = process.env.COOKIE_SECURE === "true";
    const domain = process.env.COOKIE_DOMAIN || undefined;
    const accessMaxAge = Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900) * 1000;
    const refreshMaxAge = tokens.rememberMe
      ? 30 * 24 * 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;

    const base = {
      httpOnly: true,
      secure,
      sameSite: "lax" as const,
      path: "/",
      domain,
    };

    res.cookie(ACCESS_COOKIE, tokens.accessToken, {
      ...base,
      maxAge: accessMaxAge,
    });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      ...base,
      maxAge: refreshMaxAge,
    });
  }

  clearAuthCookies(res: Response) {
    const domain = process.env.COOKIE_DOMAIN || undefined;
    res.clearCookie(ACCESS_COOKIE, { path: "/", domain });
    res.clearCookie(REFRESH_COOKIE, { path: "/", domain });
  }

  private async issuePasswordResetChallenge(accountId: string, email: string) {
    await this.invalidateOpenChallenges(
      accountId,
      ChallengePurpose.password_reset,
    );
    const otp = generateOtp();
    await this.prisma.verificationChallenge.create({
      data: {
        accountId,
        purpose: ChallengePurpose.password_reset,
        destination: email,
        codeHash: hashToken(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    try {
      await this.mail.sendPasswordResetEmail(email, otp);
    } catch {
      // Still return a generic success so accounts cannot be enumerated.
    }
  }

  private async invalidateOpenChallenges(
    accountId: string,
    purpose: ChallengePurpose,
  ) {
    await this.prisma.verificationChallenge.updateMany({
      where: { accountId, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });
  }

  private async consumeChallenge(
    accountId: string,
    purpose: ChallengePurpose,
    destination: string,
    otp: string,
  ) {
    const challenge = await this.prisma.verificationChallenge.findFirst({
      where: {
        accountId,
        purpose,
        destination,
        consumedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge || challenge.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException({
        code: "INVALID_OTP",
        message: "That code is invalid or expired.",
      });
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      throw new BadRequestException({
        code: "OTP_LOCKED",
        message: "Too many attempts. Request a new code.",
      });
    }

    if (challenge.codeHash !== hashToken(otp)) {
      await this.prisma.verificationChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException({
        code: "INVALID_OTP",
        message: "That code is invalid or expired.",
      });
    }

    await this.prisma.verificationChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
  }

  private async issueSession(
    accountId: string,
    opts: {
      rememberMe: boolean;
      device?: DeviceHint;
      ip?: string;
      userAgent?: string;
      trustDevice?: boolean;
    },
  ) {
    let deviceId: string | undefined;
    if (opts.device?.fingerprint) {
      const fpHash = hashFingerprint(opts.device.fingerprint);
      const label = (opts.device.label ?? "This device").slice(0, 64);
      const existing = await this.prisma.trustedDevice.findFirst({
        where: {
          accountId,
          deviceFingerprintHash: fpHash,
          revokedAt: null,
        },
      });
      if (existing) {
        deviceId = existing.id;
        await this.prisma.trustedDevice.update({
          where: { id: existing.id },
          data: { lastActiveAt: new Date(), label },
        });
      } else if (opts.trustDevice) {
        const created = await this.prisma.trustedDevice.create({
          data: {
            accountId,
            label,
            deviceFingerprintHash: fpHash,
          },
        });
        deviceId = created.id;
      }
    }

    const familyId = randomUUID();
    const session = await this.prisma.session.create({
      data: {
        accountId,
        familyId,
        rememberMe: opts.rememberMe,
        deviceId,
        userAgent: opts.userAgent?.slice(0, 512) ?? null,
        ipHash: hashIp(opts.ip),
      },
    });

    const refreshRaw = generateOpaqueToken();
    const ttlMs = opts.rememberMe
      ? 30 * 24 * 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;

    await this.prisma.refreshToken.create({
      data: {
        sessionId: session.id,
        familyId,
        tokenHash: hashToken(refreshRaw),
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });

    const accessToken = await this.signAccess(accountId, session.id);
    const me = await this.buildMe(accountId);

    return {
      accessToken,
      refreshToken: refreshRaw,
      expiresIn: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900),
      tokenType: "Bearer" as const,
      me,
      rememberMe: opts.rememberMe,
    };
  }

  private signAccess(accountId: string, sessionId: string) {
    return this.jwt.signAsync(
      { sub: accountId, sid: sessionId },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900),
      },
    );
  }

  private async logSecurity(
    accountId: string | null,
    eventCode: string,
    metadata: Record<string, unknown>,
  ) {
    await this.prisma.securityEvent.create({
      data: {
        accountId: accountId ?? undefined,
        eventCode,
        metadata: metadata as object,
      },
    });
  }
}
