import { Module } from "@nestjs/common";
import { ConnectSchedulingController } from "./connect-scheduling.controller";
import { ConnectSchedulingService } from "./connect-scheduling.service";

@Module({
  controllers: [ConnectSchedulingController],
  providers: [ConnectSchedulingService],
  exports: [ConnectSchedulingService],
})
export class ConnectSchedulingModule {}
