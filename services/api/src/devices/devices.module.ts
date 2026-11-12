import { Module } from "@nestjs/common";
import { DevicesController } from "./devices.controller";
import { PushTokensController } from "./push-tokens.controller";

@Module({
  controllers: [DevicesController, PushTokensController],
})
export class DevicesModule {}
