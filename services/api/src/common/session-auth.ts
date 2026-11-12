import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { PrismaService } from "../prisma/prisma.service";

export type SessionUser = {
  accountId: string;
  sessionId: string;
};

/**
 * Validates a bearer/access JWT against live sessions.
 * Shared by HTTP AuthGuard and WebSocket gateway — keep behavior aligned.
 */
export async function validateAccessToken(
  jwt: JwtService,
  prisma: Pick<PrismaService, "session">,
  token: string,
  options?: { touchSession?: boolean },
): Promise<SessionUser> {
  if (!token?.trim()) {
    throw new UnauthorizedException({
      code: "UNAUTHORIZED",
      message: "Sign in to continue.",
    });
  }

  try {
    const payload = await jwt.verifyAsync<{ sub: string; sid: string }>(token, {
      secret: process.env.JWT_SECRET,
    });

    const session = await prisma.session.findFirst({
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

    if (options?.touchSession) {
      await prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: new Date() },
      });
    }

    return { accountId: payload.sub, sessionId: payload.sid };
  } catch (err) {
    if (err instanceof UnauthorizedException) throw err;
    throw new UnauthorizedException({
      code: "SESSION_EXPIRED",
      message: "Session expired. Sign in again.",
    });
  }
}

export function extractBearerToken(
  authorization: string | undefined,
): string | null {
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice(7);
}
