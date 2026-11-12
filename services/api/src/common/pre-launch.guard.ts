import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { getLaunchStateForAccount } from "./launch-context";

/**
 * Blocks product endpoints while the app is in pre-launch mode for the caller.
 * Authorized admin/test preview does not affect other users.
 */
@Injectable()
export class PreLaunchGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{
      user?: { accountId: string };
    }>();

    let launch = getLaunchStateForAccount(null);
    const accountId = req.user?.accountId;
    if (accountId) {
      const account = await this.prisma.account.findUnique({
        where: { id: accountId },
        select: { id: true, role: true, email: true },
      });
      launch = getLaunchStateForAccount(account);
    }

    if (launch.launched) return true;

    throw new ForbiddenException({
      code: "PRE_LAUNCH",
      message:
        "This feature unlocks when CommuCircle launches. Complete pre-launch signup and check back on launch day.",
      launch,
    });
  }
}
