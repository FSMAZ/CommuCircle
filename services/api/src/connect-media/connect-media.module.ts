import { Module } from "@nestjs/common";
import { ConnectMediaController } from "./connect-media.controller";
import { ConnectMediaService } from "./connect-media.service";

@Module({
  controllers: [ConnectMediaController],
  providers: [ConnectMediaService],
  exports: [ConnectMediaService],
})
export class ConnectMediaModule {}
