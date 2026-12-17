import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import {
  ForgotPasswordDto,
  GoogleDto,
  LoginDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
} from "./auth.dto";
import { AuthGuard } from "../common/auth.guard";
import { CurrentUser, Public, type AuthUser } from "../common/auth.decorators";
import { clientIp } from "../common/client-ip";
import { enforceRateLimit } from "../common/simple-rate-limit";

@Controller("v1/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("register")
  @HttpCode(201)
  async register(
    @Body() body: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, authKey(req, "register"), 8, 15 * 60_000);
    const result = await this.auth.register({
      ...body,
      ip: clientIp(req),
      userAgent: req.headers["user-agent"],
    });
    this.auth.setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      rememberMe: result.rememberMe,
    });
    const { rememberMe: _r, ...payload } = result;
    return payload;
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(
      res,
      authKey(req, "login", body.email),
      20,
      15 * 60_000,
    );
    // Same account from many IPs (password spraying) and one IP trying many
    // accounts (credential stuffing) are both capped.
    enforceRateLimit(res, accountKey("login", body.email), 40, 15 * 60_000);
    enforceRateLimit(res, authKey(req, "login-any"), 60, 15 * 60_000);
    const result = await this.auth.login({
      ...body,
      ip: clientIp(req),
      userAgent: req.headers["user-agent"],
    });
    this.auth.setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      rememberMe: result.rememberMe,
    });
    const { rememberMe: _r, ...payload } = result;
    return payload;
  }

  @Public()
  @Post("google")
  @HttpCode(200)
  async google(
    @Body() body: GoogleDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, authKey(req, "google"), 20, 15 * 60_000);
    const result = await this.auth.googleSignIn({
      ...body,
      ip: clientIp(req),
      userAgent: req.headers["user-agent"],
    });
    this.auth.setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      rememberMe: result.rememberMe,
    });
    const { rememberMe: _r, ...payload } = result;
    return payload;
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  async refresh(
    @Body() body: RefreshDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, authKey(req, "refresh"), 60, 15 * 60_000);
    const refreshToken =
      body.refreshToken ?? (req.cookies?.cc_refresh as string | undefined);
    if (!refreshToken) {
      throw new UnauthorizedException({
        code: "SESSION_EXPIRED",
        message: "Session expired. Sign in again.",
      });
    }
    const result = await this.auth.refresh(
      refreshToken,
      clientIp(req),
      req.headers["user-agent"],
    );
    this.auth.setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      rememberMe: true,
    });
    return result;
  }

  @UseGuards(AuthGuard)
  @Post("logout")
  @HttpCode(204)
  async logout(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(user.sessionId);
    this.auth.clearAuthCookies(res);
  }

  @Public()
  @Post("password/forgot")
  @HttpCode(202)
  forgot(
    @Body() body: ForgotPasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, authKey(req, "forgot", body.email), 5, 15 * 60_000);
    enforceRateLimit(res, accountKey("forgot", body.email), 10, 60 * 60_000);
    return this.auth.forgotPassword(body.email);
  }

  @Public()
  @Post("password/reset")
  @HttpCode(204)
  async reset(
    @Body() body: ResetPasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    enforceRateLimit(res, authKey(req, "reset", body.email), 8, 15 * 60_000);
    enforceRateLimit(res, accountKey("reset", body.email), 20, 60 * 60_000);
    await this.auth.resetPassword(body);
  }
}

function authKey(req: Request, action: string, email?: string): string {
  const ip = clientIp(req);
  const who = email?.trim().toLowerCase();
  return who ? `auth:${action}:${ip}:${who}` : `auth:${action}:${ip}`;
}

/** Rate-limit key for one account, whatever IP the request comes from. */
function accountKey(action: string, email: string): string {
  return `auth:${action}:acct:${String(email ?? "").trim().toLowerCase()}`;
}
