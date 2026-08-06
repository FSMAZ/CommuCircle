import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AccountRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      user?: { accountId: string };
    }>();
    const accountId = req.user?.accountId;
    if (!accountId) {
      throw new UnauthorizedException({
        code: "UNAUTHENTICATED",
        message: "Sign in required.",
      });
    }
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { role: true },
    });
    if (!account || account.role !== AccountRole.admin) {
      throw new ForbiddenException({
        code: "NOT_ADMIN",
        message: "Admin access only.",
      });
    }
    return true;
  }
}
