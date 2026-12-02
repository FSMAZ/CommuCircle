import { Module } from "@nestjs/common";
import { ConnectCollabController } from "./connect-collab.controller";
import { ConnectCollabService } from "./connect-collab.service";

@Module({
  controllers: [ConnectCollabController],
  providers: [ConnectCollabService],
  exports: [ConnectCollabService],
})
export class ConnectCollabModule {}
