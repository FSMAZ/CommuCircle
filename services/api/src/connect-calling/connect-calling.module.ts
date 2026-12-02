import { Module } from "@nestjs/common";
import { ConnectCallingController } from "./connect-calling.controller";
import { ConnectCallingService } from "./connect-calling.service";

@Module({
  controllers: [ConnectCallingController],
  providers: [ConnectCallingService],
  exports: [ConnectCallingService],
})
export class ConnectCallingModule {}
