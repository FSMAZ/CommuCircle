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
    const result = await this.auth.register({
      ...body,
      ip: req.ip,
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
    const result = await this.auth.login({
      ...body,
      ip: req.ip,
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
    const result = await this.auth.googleSignIn({
      ...body,
      ip: req.ip,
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
      req.ip,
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
  forgot(@Body() body: ForgotPasswordDto) {
    return this.auth.forgotPassword(body.email);
  }

  @Public()
  @Post("password/reset")
  @HttpCode(204)
  async reset(@Body() body: ResetPasswordDto) {
    await this.auth.resetPassword(body);
  }
}
