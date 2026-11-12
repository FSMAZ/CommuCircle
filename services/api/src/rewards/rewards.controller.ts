import { Controller, Get, Query } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { RewardsService } from "./rewards.service";

@Controller("v1")
export class RewardsController {
  constructor(private readonly rewards: RewardsService) {}

  @Get("me/rewards")
  me(@CurrentUser() user: AuthUser) {
    return this.rewards.getAccount(user.accountId);
  }

  @Get("me/rewards/ledger")
  ledger(@CurrentUser() user: AuthUser) {
    return this.rewards.ledger(user.accountId);
  }

  @Get("leaderboard")
  leaderboard(@Query("take") take?: string) {
    const n = Math.min(50, Math.max(1, Number(take) || 20));
    return this.rewards.leaderboard(n);
  }
}
