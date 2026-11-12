import { Controller, Get } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { ReferralsService } from "./referrals.service";

@Controller("v1/me/referrals")
export class ReferralsController {
  constructor(private readonly referrals: ReferralsService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.referrals.mine(user.accountId);
  }
}
