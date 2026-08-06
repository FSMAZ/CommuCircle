import { Controller, Get, Req } from "@nestjs/common";
import type { Request } from "express";
import { Public } from "./common/auth.decorators";

@Controller("v1/health")
export class HealthController {
  @Public()
  @Get()
  health(@Req() req: Request) {
    return {
      status: "ok",
      service: "api",
      timestamp: new Date().toISOString(),
      requestId: (req as Request & { requestId?: string }).requestId,
    };
  }
}
