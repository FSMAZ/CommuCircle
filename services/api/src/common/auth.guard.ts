import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { IS_PUBLIC_KEY, type AuthUser } from "./auth.decorators";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = extractAccessToken(request);
    if (!token) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Sign in to continue.",
      });
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; sid: string }>(
        token,
        { secret: process.env.JWT_SECRET },
      );

      const session = await this.prisma.session.findFirst({
        where: {
          id: payload.sid,
          accountId: payload.sub,
          revokedAt: null,
        },
      });
      if (!session) {
        throw new UnauthorizedException({
          code: "SESSION_EXPIRED",
          message: "Session expired. Sign in again.",
        });
      }

      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: new Date() },
      });

      (request as Request & { user: AuthUser }).user = {
        accountId: payload.sub,
        sessionId: payload.sid,
      };
      return true;
    } catch {
      throw new UnauthorizedException({
        code: "SESSION_EXPIRED",
        message: "Session expired. Sign in again.",
      });
    }
  }
}

function extractAccessToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice(7);
  }
  const cookie = req.cookies?.cc_access as string | undefined;
  return cookie ?? null;
}
