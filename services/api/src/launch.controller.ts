import { Controller, Get } from "@nestjs/common";
import { Public } from "./common/auth.decorators";
import { getPublicLaunchStateForApi } from "./common/launch-context";

@Controller("v1/launch")
export class LaunchController {
  /** Calendar launch state for marketing/countdown — never includes admin preview. */
  @Public()
  @Get()
  state() {
    return getPublicLaunchStateForApi();
  }
}
